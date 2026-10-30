// A tiny independent escape route: Enter works before React/Three.js finishes
// downloading, and still works if that download fails on a mobile connection.
(() => {
  const host = document.getElementById('prism-intro-root');
  if (!host) return;
  const dismiss = () => {
    if (host.dataset.live === 'true') return;
    document.documentElement.dataset.prismIntroDismissed = 'true';
    delete document.documentElement.dataset.prismIntroActive;
    host.remove();
    const app = document.getElementById('root');
    if (app) app.inert = false;
    document.body.style.overflow = '';
    const url = new URL(location.href);
    url.searchParams.delete('prismIntro');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    window.dispatchEvent(new CustomEvent('prism-intro-dismissed'));
  };
  host.addEventListener('click', event => {
    if (event.target.closest('.prism-intro__enter')) dismiss();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  if (new URLSearchParams(location.search).get('prismIntro') === '0') dismiss();
})();
