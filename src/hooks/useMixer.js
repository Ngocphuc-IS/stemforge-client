import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MixerEngine } from "../audio/MixerEngine";

export function useMixer() {
  const ref = useRef(null);
  if (!ref.current) ref.current = new MixerEngine();
  const engine = ref.current;

  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  // Close the AudioContext when leaving the page.
  useEffect(() => () => engine.destroy(), [engine]);

  return { engine, state };
}

// Current playback time, refreshed every animation frame while playing.
export function usePlaybackTime(engine, state) {
  const playing = state.playing;
  const [time, setTime] = useState(engine.currentTime);
  useEffect(() => {
    if (!playing) {
      setTime(engine.currentTime);
      return;
    }
    let raf;
    const loop = () => {
      engine.tick();
      setTime(engine.currentTime);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine, playing, state]); // `state` changes on every engine update (e.g. seek while paused)
  return time;
}
