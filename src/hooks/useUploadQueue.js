import { useCallback, useEffect, useRef, useState } from "react";
import { UPLOAD_LIMITS, readDuration, uploadStem } from "../lib/uploadApi";

// Queue of stem files. Each item: { id, file, name, status, error, result, duration }
//   status: "queued" -> "uploading" -> "done" | "error"   (retry: error -> queued)
// At most UPLOAD_LIMITS.concurrency uploads run at once. A finished upload is kept when another file fails,
// and Retry only runs the failed file again. The order of the array is the order of the stems in the mixer.
let nextId = 1;
const DEFAULT_COOLDOWN_SECONDS = 60; // used when the server does not say how long to wait
const baseName = (fileName) => fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, UPLOAD_LIMITS.stemNameMax);

function checkFile(file) {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!UPLOAD_LIMITS.extensions.includes(ext)) return `${file.name}: use ${UPLOAD_LIMITS.extensions.join(", ")} files.`;
  if (file.size === 0) return `${file.name}: the file is empty.`;
  if (file.size > UPLOAD_LIMITS.maxFileBytes) return `${file.name}: larger than ${Math.round(UPLOAD_LIMITS.maxFileBytes / 1024 / 1024)} MiB.`;
  return null;
}

export function useUploadQueue() {
  const [items, setItems] = useState([]);
  const ref = useRef([]); // always the latest list, so scheduling never reads a stale render
  const ctrls = useRef(new Map()); // id -> AbortController of the running upload
  const alive = useRef(true);
  const pumpRef = useRef(null); // pump calls itself when a slot frees up
  // After a 429 ("too many requests") nothing is sent until the cooldown is over, and Retry stays locked.
  const cooldownUntil = useRef(0);
  const ticker = useRef(null);
  const [cooldown, setCooldown] = useState(0); // seconds left, 0 = free

  const commit = useCallback((next) => {
    ref.current = next;
    if (alive.current) setItems(next);
  }, []);
  const patch = useCallback((id, p) => commit(ref.current.map((it) => (it.id === id ? { ...it, ...p } : it))), [commit]);

  const startCooldown = useCallback((seconds) => {
    cooldownUntil.current = Math.max(cooldownUntil.current, Date.now() + seconds * 1000);
    const left = () => Math.ceil((cooldownUntil.current - Date.now()) / 1000);
    if (alive.current) setCooldown(left());
    if (ticker.current) return;
    ticker.current = setInterval(() => {
      const n = left();
      if (alive.current) setCooldown(Math.max(0, n));
      if (n <= 0) {
        clearInterval(ticker.current);
        ticker.current = null;
        if (alive.current) pumpRef.current?.(); // files that were still waiting now go
      }
    }, 1000);
  }, []);

  const pump = useCallback(() => {
    if (Date.now() < cooldownUntil.current) return;
    const running = ref.current.filter((it) => it.status === "uploading").length;
    const free = UPLOAD_LIMITS.concurrency - running;
    ref.current.filter((it) => it.status === "queued").slice(0, Math.max(0, free)).forEach((it) => {
      const ctrl = new AbortController();
      ctrls.current.set(it.id, ctrl);
      patch(it.id, { status: "uploading", error: "" });
      uploadStem(it.file, ctrl.signal)
        .then((result) => {
          if (ctrl.signal.aborted) return;
          patch(it.id, { status: "done", result, duration: result.duration ?? ref.current.find((x) => x.id === it.id)?.duration ?? null });
        })
        .catch((err) => {
          if (err.name === "AbortError" || ctrl.signal.aborted) return;
          if (err.status === 429) startCooldown(err.retryAfter > 0 ? err.retryAfter : DEFAULT_COOLDOWN_SECONDS);
          patch(it.id, { status: "error", error: err.message || "Upload failed." });
        })
        .finally(() => {
          ctrls.current.delete(it.id);
          if (alive.current) pumpRef.current?.();
        });
    });
  }, [patch, startCooldown]);

  useEffect(() => {
    pumpRef.current = pump;
  }, [pump]);

  useEffect(() => {
    alive.current = true;
    const running = ctrls.current;
    return () => {
      alive.current = false;
      clearInterval(ticker.current);
      ticker.current = null;
      running.forEach((c) => c.abort());
    };
  }, []);

  // Returns the list of messages for files that were not added.
  const addFiles = useCallback(
    (fileList) => {
      const rejected = [];
      const accepted = [];
      for (const file of Array.from(fileList)) {
        const problem = checkFile(file);
        if (problem) rejected.push(problem);
        else if (ref.current.length + accepted.length >= UPLOAD_LIMITS.maxFiles)
          rejected.push(`${file.name}: a track can have at most ${UPLOAD_LIMITS.maxFiles} stems.`);
        else accepted.push({ id: nextId++, file, name: baseName(file.name), status: "queued", error: "", result: null, duration: null });
      }
      if (accepted.length) {
        commit([...ref.current, ...accepted]);
        pump();
        accepted.forEach((it) => readDuration(it.file).then((d) => d != null && alive.current && patch(it.id, { duration: d })));
      }
      return rejected;
    },
    [commit, pump, patch],
  );

  const rename = useCallback((id, name) => patch(id, { name }), [patch]);

  const move = useCallback(
    (id, dir) => {
      const list = [...ref.current];
      const i = list.findIndex((it) => it.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      commit(list);
    },
    [commit],
  );

  const remove = useCallback(
    (id) => {
      ctrls.current.get(id)?.abort();
      ctrls.current.delete(id);
      commit(ref.current.filter((it) => it.id !== id));
      pump(); // a slot may have freed up
    },
    [commit, pump],
  );

  const retry = useCallback(
    (id) => {
      if (ref.current.find((it) => it.id === id)?.status !== "error" || Date.now() < cooldownUntil.current) return;
      patch(id, { status: "queued", error: "" });
      pump();
    },
    [patch, pump],
  );

  return { items, addFiles, rename, move, remove, retry, cooldown };
}
