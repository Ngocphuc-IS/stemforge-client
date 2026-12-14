export const NAVIGATION = [
  { id: 'home', label: 'Home', href: '#/', icon: 'home', group: 'discover' },
  { id: 'explore', label: 'Explore', href: '#/explore', icon: 'disc', group: 'discover' },
  { id: 'catalog', label: 'All tracks', href: '#/catalog', icon: 'list', group: 'discover' },
  { id: 'charts', label: 'Charts', href: '#/charts', icon: 'charts', group: 'discover' },
  { id: 'upload', label: 'Upload', href: '#/upload', icon: 'upload', group: 'library' },
  { id: 'my-tracks', label: 'My tracks', href: '#/my-tracks', icon: 'library', group: 'library' },
  { id: 'my-collection', label: 'My collection', href: '#/my-collection', icon: 'heart', group: 'library' },
  { id: 'my-mixes', label: 'My mixes', href: '#/my-mixes', icon: 'sliders', group: 'library', signedIn: true },
  { id: 'dashboard', label: 'Dashboard', href: '#/dashboard', icon: 'activity', group: 'library', signedIn: true },
];
export function activeNavigation(route, home) {
  if (home) return 'home';
  if (route === 'list') return 'catalog';
  if (['studio-explore', 'detail', 'mixer'].includes(route)) return 'explore';
  return NAVIGATION.some(item => item.id === route) ? route : null;
}
export function readSidebarPreference(storage) {
  try { const value = (storage??window.localStorage).getItem('stemforge.sidebar'); return value === 'rail' ? true : value === 'expanded' ? false : null; }
  catch { return null; }
}
export function readCatalogView(storage) {
  try { return (storage??window.localStorage).getItem('stemforge.catalogView') === 'grid' ? 'grid' : 'list'; }
  catch { return 'list'; }
}
