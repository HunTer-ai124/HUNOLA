// Makes Hunola installable like an app. Android shows an Install button, iPhone shows the Add to Home Screen steps.
(function () {
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (standalone) return;
  let deferred = null;
  const box = () => document.getElementById('socialfoot') || document.querySelector('footer');
  function add(el) { const f = box(); if (f) f.append(el); }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferred = e;
    const b = document.createElement('button');
    b.className = 'btn small amber'; b.textContent = 'Install the Hun\u1ECDl\u00E1 app'; b.style.margin = '8px';
    b.onclick = async () => { b.disabled = true; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; b.remove(); };
    add(b);
  });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios) {
    const p = document.createElement('p');
    p.className = 'mute'; p.style.textAlign = 'center';
    p.textContent = 'To install the app on iPhone, tap the Share button, then Add to Home Screen.';
    add(p);
  }
})();
