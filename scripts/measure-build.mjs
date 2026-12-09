import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

// Run after `npm run build -- --manifest`. This measures bytes, not user timings.
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(dist, ".vite/manifest.json"), "utf8"));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry && manifest[key].src === "index.html");
if (!entry) throw new Error("Build manifest has no index.html entry");
const seen = new Set(), initial = new Set();
function visit(key) {
  if (seen.has(key)) return;
  seen.add(key);
  const item = manifest[key];
  if (!item) throw new Error("Missing static import in build manifest");
  initial.add(item.file);
  for (const css of item.css ?? []) initial.add(css);
  for (const dependency of item.imports ?? []) visit(dependency);
}
visit(entry);
const summarize = files => files.map(file => {
  const resolved = path.resolve(dist, file);
  if (!resolved.startsWith(dist)) throw new Error("Build asset is outside dist");
  const bytes = fs.readFileSync(resolved);
  return { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length };
});
const assets = summarize([...initial].sort());
const sum = (items, field) => items.reduce((total, item) => total + item[field], 0);
const js = assets.filter(asset => asset.file.endsWith(".js"));
const allJs = summarize([...new Set(Object.values(manifest).map(item => item.file).filter(file => file.endsWith(".js")))]);
const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attributes]) => {
    const type = attributes.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const value = (type?.[1] ?? type?.[2] ?? type?.[3] ?? "").toLowerCase();
    return !/\bsrc\s*=/i.test(attributes) && ["", "module", "text/javascript", "application/javascript"].includes(value);
  })
  .map(([, , body]) => { const bytes = Buffer.from(body); return { bytes: bytes.length, gzipBytes: gzipSync(bytes).length }; });
console.log(JSON.stringify({
  method: "Vite manifest static imports plus inline executable scripts; gzip is locally calculated per file/script, not measured network transfer",
  initialAssets: assets,
  inlineScripts: inline,
  initialJavaScript: { bytes: sum(js, "bytes") + sum(inline, "bytes"), gzipBytes: sum(js, "gzipBytes") + sum(inline, "gzipBytes"), files: js.length, inlineScripts: inline.length },
  allJavaScript: { bytes: sum(allJs, "bytes") + sum(inline, "bytes"), gzipBytes: sum(allJs, "gzipBytes") + sum(inline, "gzipBytes"), files: allJs.length, inlineScripts: inline.length },
  dynamicEntries: Object.values(manifest).filter(item => item.isDynamicEntry).map(item => item.src).sort(),
}, null, 2));
