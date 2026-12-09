const drawings = {
  dark: <><path d="M19.4 15.1A8.6 8.6 0 0 1 9 4.2a8.5 8.5 0 1 0 10.4 10.9Z" /><path d="M17.5 3.5v5m-2.5-2.5h5" /></>,
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M5 19l2-2" /></>,
  seasonal: <><path d="M10 20a2.2 2.2 0 0 0 4 0m-9-2c2-2 2-3 2-7a5 5 0 1 1 10 0c0 4 0 5 2 7H5Zm7-13V3m7 1 2 2M5 4 3 6" /><path d="M9 14h6" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  drums: <><ellipse cx="12" cy="12" rx="8" ry="3" /><path d="M4 12v5c0 4 16 4 16 0v-5M8 4l7 5m1-5-7 5m0 7v3m6-3v3" /></>,
  bass: <path d="M3 9v6m4-9v12m5-15v18m5-15v12m4-9v6" />,
  keys: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M9 5v14m6-14v14M6 5v7m6-7v7m6-7v7" /></>,
  note: <path d="M10 17V6l10-2v11m-10 2c0 4-6 5-6 2s6-5 6-2Zm10-2c0 4-6 5-6 2s6-5 6-2Z" />,
};

export default function StudioIcon({ name, className = "" }) {
  return (
    <svg className={'studio-icon ' + className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {drawings[name]}
    </svg>
  );
}
