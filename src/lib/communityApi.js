import { apiFetch } from "./api";
export const REACTIONS = ['heart', 'fire', 'clap', 'surprise'];
export function communityRequest(path, options = {}) {
  const normalized = /^users\/[a-f0-9]{24}$/i.test(path) ? path+'/social' : path;
  return apiFetch('/api/'+normalized, { auth:'required', ...options });
}
