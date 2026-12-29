/* Synchronos — application installable (PWA). */
(() => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* le jeu marche sans */ });
  const btn = document.getElementById('btnInstall');
  let prompt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; btn.hidden = false; });
  addEventListener('appinstalled', () => { prompt = null; btn.hidden = true; });
  btn.addEventListener('click', async () => {
    if (!prompt) return;
    const p = prompt; prompt = null; btn.hidden = true;
    p.prompt(); await p.userChoice;
  });
})();
