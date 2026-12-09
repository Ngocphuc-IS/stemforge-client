import { useEffect, useRef, useState } from "react";
import { useAppearance } from "../hooks/useChristmasSeason";
import "../studio-home.css";

const labels = ["Find a track", "Isolate a stem", "Make a mix", "Share it"];
const keys = Array.from({ length: 37 }, (_, index) => index);

function Ribbon() {
  const ribbon = useRef(null);
  const first = useRef(null);
  const [copies, setCopies] = useState(4);
  useEffect(() => {
    const observe = () => {
      const gap = Number.parseFloat(getComputedStyle(ribbon.current).columnGap) || 0;
      const step = first.current.getBoundingClientRect().width + gap;
      if (step < 1) return;
      ribbon.current.style.setProperty("--ticker-step", step + "px");
      setCopies(Math.ceil(window.innerWidth / step) + 2);
    };
    const observer = new ResizeObserver(observe);
    observer.observe(first.current);
    window.addEventListener("resize", observe);
    observe();
    return () => { observer.disconnect(); window.removeEventListener("resize", observe); };
  }, []);
  return <div className="ribbon" aria-hidden="true"><div className="ribbon-inner" ref={ribbon}>
    {Array.from({ length: copies }, (_, index) => (
      <div className="ribbon-group" ref={index === 0 ? first : null} key={index}>{labels.map(label => (
        <span key={label}>{label}<svg className="ico" viewBox="0 0 24 24"><path d="M12 3c0 5 4 9 9 9-5 0-9 4-9 9 0-5-4-9-9-9 5 0 9-4 9-9Z" /></svg></span>
      ))}</div>
    ))}
  </div></div>;
}

export default function StudioHome() {
  const seasonal = useAppearance() === "christmas";
  const opening = useRef(null);
  const bridge = useRef(null);

  useEffect(() => {
    const hero = opening.current;
    const band = bridge.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0, pointerX = 0, pointerY = 0;
    function paint() {
      frame = 0;
      const rect = hero.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      hero.dataset.outside = String(rect.bottom <= 0);
      if (reduced.matches || rect.bottom < -band.offsetHeight) return;
      for (const [key, value] of Object.entries({
        "--pan-x": pointerX * 24 + "px", "--pan-y": (pointerY * 13 - progress * 12) + "px",
        "--shift": progress * 36 + "px", "--lift": progress * -18 + "px",
        "--deck-tilt": (pointerX * 5 - progress * 11) + "deg", "--zoom": 1 + progress * .04,
      })) hero.style.setProperty(key, value);
      band.style.setProperty("--bridge-y", (18 - progress * 29) + "px");
      const tune = Math.max(0, Math.min(1, 1 - band.getBoundingClientRect().top / innerHeight));
      band.style.setProperty("--tuner", (13 + tune * 74) + "%");
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
    function point(event) {
      if (!fine.matches || reduced.matches) return;
      const rect = hero.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1));
      pointerY = Math.max(-1, Math.min(1, 2 * (event.clientY - rect.top) / rect.height - 1));
      schedule();
    }
    function resetPointer() { pointerX = 0; pointerY = 0; schedule(); }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    hero.addEventListener("pointermove", point);
    hero.addEventListener("pointerleave", resetPointer);
    reduced.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      hero.removeEventListener("pointermove", point);
      hero.removeEventListener("pointerleave", resetPointer);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div className="studio-home">
      <section className="opening" ref={opening} aria-label="StemForge home">
        <div className="opening-inner wrap">
          <div className="hero-copy">
            <p className="smallcaps hero-label">{seasonal ? "Christmas on the turntable" : "A studio for every listener"}</p>
            <h1 className="headline">{seasonal ? <>Deck the <em>decks.</em></> : <>Hear every layer. <em>Make it yours.</em></>}</h1>
            <p className="description">Pick a track, isolate its stems, and build a mix of your own.</p>
            <div className="actions">
              <a className="action primary" href="#/explore">
                Explore tracks <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
              </a>
            </div>
          </div>
          <div className="deck-scene" aria-hidden="true">
            <div className="orbit-line" /><div className="orbit-line" />
            <span className="scene-star">✦</span><span className="scene-star">✧</span>
            <div className="sleeve"><b>STEM<br />FORGE</b></div>
            <div className="deck"><div className="vinyl" /><div className="needle" /></div>
            <div className="levels">{keys.slice(0, 17).map(index => (
              <i key={index} style={{ "--level": (9 + index * 17 % 32) + "px", "--tempo": (280 + index * 83 % 430) + "ms", "--lag": -index * 62 + "ms" }} />
            ))}</div>
            <svg className="stage-signal" viewBox="0 0 370 80">
              <path d="M0 51C36 51 43 14 85 15S126 67 171 66 209 27 249 28 284 56 317 53 351 17 370 15" />
              <path d="M0 60C44 60 47 25 85 25S131 76 170 76 214 32 249 36 289 64 318 63 353 31 370 29" />
            </svg>
            {seasonal && <><div className="holiday ornament" /><div className="holiday ornament red" /><div className="holiday gift" /><div className="holiday gift small" /></>}
          </div>
        </div>
      </section>
      <Ribbon />
      <div className="transition-band" ref={bridge} aria-hidden="true">
        <svg viewBox="0 0 1440 190" className="bridge-lines" preserveAspectRatio="none">
          <path className="bridge-line" d="M-50 112Q95 24 250 102T550 102T850 102T1150 102T1490 102" />
          <path d="M-50 96Q95 10 250 86T550 86T850 86T1150 86T1490 86" />
          <path d="M-50 126Q95 42 250 119T550 119T850 119T1150 119T1490 119" />
        </svg>
        <div className="tuning-rail" />
      </div>
    </div>
  );
}
