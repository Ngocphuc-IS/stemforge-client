// Lucian UX/UI Prompt #256 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#256
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import StemLoadProgress from './StemLoadProgress';
import { stemPreparation } from '../lib/stemPreparation';
import './mixer-preparation.css';

const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = listener => {
  reducedQuery.addEventListener('change', listener);
  return () => reducedQuery.removeEventListener('change', listener);
};

function Count({ target, complete }) {
  const [display, setDisplay] = useState(target);
  const value = useRef(target);
  useEffect(() => {
    let frame = 0;
    const from = Math.min(value.current, target), start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 240);
      value.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
      setDisplay(value.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return complete ? 100 : Math.min(target, display);
}

export default function MixerPreparation({ state, engine, children }) {
  const status = stemPreparation(state);
  const reduced = useSyncExternalStore(subscribe, () => reducedQuery.matches, () => true);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // Cover the first loading frame; ready controls never wait for the exit animation.
    if (status.loading && !visible) {
      const timer = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(timer);
    }
    if (!status.loading && visible) {
      const timer = setTimeout(() => setVisible(false), status.complete ? 950 : 0);
      return () => clearTimeout(timer);
    }
  }, [status.loading, status.complete, visible]);

  const mask = !reduced && status.total > 0 && (status.loading || (visible && status.complete));
  const inline = (status.loading && !mask) || state.retrying?.length > 0 ||
    (state.status === 'ready' && state.duration === 0 && status.total > 0);
  const signature = (state.loadingStems ?? []).map(row => row.id).join('|');

  return (
    <div className="u256" data-stage={status.loading ? 'loading' : status.complete ? 'opening' : 'settled'}
      aria-busy={status.loading || Boolean(state.retrying?.length)}>
      {status.loading && mask && <div className="u256-staging" aria-hidden="true"
        style={{ minHeight: Math.max(280, 200 + status.total * 36) }} />}
      {inline && <StemLoadProgress state={state} engine={engine} />}
      {children}
      {mask && (
        <div className="u256-ld" aria-hidden={!status.loading}>
          <div className="u256-hf u256-a" aria-hidden="true" />
          <div className="u256-hf u256-b" aria-hidden="true" />
          <div className="u256-bn">StemForge <span>Preparing your mix</span></div>
          <div className="u256-ct">
            <div className="u256-number" role="progressbar" aria-label="Stems ready"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={status.percent}
              aria-valuetext={`${status.ready} of ${status.total} stems ready`}>
              <span aria-hidden="true">
                <Count key={signature} target={status.percent} complete={status.complete} /><i>%</i>
              </span>
            </div>
            <p className="u256-ready-count">{status.ready}/{status.total} stems ready</p>
            <div className="u256-br" aria-hidden="true"><i style={{ width: status.percent + '%' }} /></div>
            <StemLoadProgress state={state} engine={engine} showHeading={false} showBars={false} />
          </div>
        </div>
      )}
    </div>
  );
}
