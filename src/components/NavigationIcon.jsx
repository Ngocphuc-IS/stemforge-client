const paths = {
  home: <><path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/></>,
  disc: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M5.5 9a7 7 0 0 1 4-3.5M18.5 15a7 7 0 0 1-4 3.5"/></>,
  list: <><path d="M9 5h12M9 12h12M9 19h12"/><circle cx="3" cy="5" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="19" r="1"/></>,
  charts: <><path d="M4 20V10h4v10m3 0V4h4v16m3 0v-6h4v6"/></>,
  upload: <><path d="m7 8 5-5 5 5M12 3v13M4 15v6h16v-6"/></>,
  library: <><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M7 1v6m5 3v7m0-6 5-1v6m-5 0c-4-1-4 4 0 3m5-4c-4-1-4 4 0 3"/></>,
  heart: <path d="m12 21-8-8A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 8 8Z"/>,
  sliders: <><path d="M5 3v18M12 3v18M19 3v18"/><path d="M2 8h6m1 8h6m1-9h6"/></>,
  activity: <path d="M2 12h4l3-8 6 16 3-8h4"/>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  chevron: <path d="m14 5-7 7 7 7"/>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
};
export default function NavigationIcon({ name, className = '' }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}
