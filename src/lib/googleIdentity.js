let library;
export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (library) return library;
  library = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    const timer = setTimeout(() => {
      script.remove();
      library = null;
      reject(new Error("Google sign-in took too long to load. Use your username and password or try again."));
    }, 15000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else { library = null; reject(new Error("Google sign-in is unavailable. Use your username and password or try again.")); }
    };
    script.onerror = () => {
      clearTimeout(timer); script.remove(); library = null;
      reject(new Error("Google sign-in could not load. Use your username and password or try again."));
    };
    document.head.append(script);
  });
  return library;
}
