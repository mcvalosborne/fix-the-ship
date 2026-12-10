/**
 * Turn on offline play. Only in the built site: the dev server changes files
 * all the time. `swUrl` is relative to the page, so it works at any path.
 */
export function registerOffline(swUrl: string) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Offline play is a bonus. The game still works online without it.
    });
  });
}
