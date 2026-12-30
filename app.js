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

/* Ouverture : fondu, logo du studio 1 s, fondu, puis le jeu. La musique démarre en même temps ;
   si le navigateur l'interdit sans toucher, on demande d'abord ce toucher. */
(async () => {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const img = splash.querySelector('img'), hint = splash.querySelector('p');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    await Promise.race([img.decode().catch(() => {}), wait(2000)]);
    if (!(await Bgm.start())) {
      hint.hidden = false;
      await new Promise((done) => splash.addEventListener('click', () => { Bgm.start(); done(); }, { once: true }));
      hint.hidden = true;
    }
    img.classList.add('on'); await wait(800 + 1000);       // fondu d'entrée puis 1 s de logo
    img.classList.remove('on'); await wait(800);
    splash.classList.add('off'); await wait(500);
  } finally { splash.remove(); }
})();
