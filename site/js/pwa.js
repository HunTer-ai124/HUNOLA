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

// Phone alerts. A trainer taps one button and gets a notification for every new booking request, even with the app closed.
(function () {
  const b64 = (str) => { const pad = '='.repeat((4 - str.length % 4) % 4); const raw = atob((str + pad).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  // a short two note ding, used when the app is open
  function ding() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; const ctx = new A();
      [[880, 0], [1175, 0.18]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.4); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.45); });
    } catch (e) { /* no sound allowed, ignore */ }
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'ding') ding(); });
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  async function turnOn() {
    const H = window.H, key = H.cfg.VAPID_PUBLIC_KEY;
    if (!key || key.includes('PASTE')) throw new Error('Alerts are not set up yet. Ask the Hun\u1ECDl\u00E1 team.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Alerts were blocked. Open your phone settings for this app and allow notifications.');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    const j = sub.toJSON();
    const r = await H.sb.from('push_subs').upsert({ user_id: H.state.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
    if (r.error) throw r.error;
  }
  // a card for My account
  window.addEventListener('load', () => {
    const H = window.H; if (!H) return;
    H.alertsCard = function () {
      const h = H.h; const out = h('div');
      const card = h('div', { class: 'glass card' }, h('h3', {}, 'Phone alerts'));
      if (!supported()) { card.append(h('p', { class: 'mute' }, /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'On iPhone, first tap Share, then Add to Home Screen, and open Hun\u1ECDl\u00E1 from the new icon. Then come back here.' : 'This phone or browser cannot show alerts. Try Chrome.')); return card; }
      const say = (kind, t) => out.replaceChildren(H.note(kind, t));
      const row = h('div', { class: 'row' });
      const mine = async () => { const reg = await navigator.serviceWorker.ready; return { reg, sub: await reg.pushManager.getSubscription() }; };
      // the test goes through the server, the same road a real booking alert takes
      async function serverTest() {
        try {
          const sess = await H.sb.auth.getSession();
          const res = await fetch(new URL(H.cfg.SUPABASE_URL).origin + '/functions/v1/quick-task', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.data.session.access_token, apikey: H.cfg.SUPABASE_ANON_KEY }, body: JSON.stringify({ kind: 'push_test' }) });
          const txt = await res.text(); let j = {}; try { j = JSON.parse(txt); } catch (e) { /* not json */ }
          if (j.ok) return say('ok', 'Sent from the server. A notification should pop up in a few seconds.');
          say('err', 'The server said ' + res.status + '. ' + (j.error || txt.slice(0, 160) || 'No answer. The function may not be deployed.'));
        } catch (e) { say('err', 'Could not reach the server. ' + (e.message || e)); }
      }
      async function draw() {
        row.replaceChildren();
        let on = false; try { on = !!(await mine()).sub && Notification.permission === 'granted'; } catch (e) { /* ignore */ }
        if (on) {
          row.append(
            h('button', { class: 'btn ghost', onclick: async () => { try { const { sub } = await mine(); if (sub) { await H.sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } say('ok', 'Alerts are off.'); } catch (e) { say('err', String(e.message || e)); } draw(); } }, 'Turn off alerts'),
            h('button', { class: 'btn', onclick: async () => {
              // a plain notification made by the phone itself, then one sent from the server
              try { const { reg } = await mine(); await reg.showNotification('New booking request', { body: 'Ada wants Personal Training, Monday 5.00pm. Tap to accept or decline.', icon: '/images/icon-192.png', vibrate: [200, 100, 200], data: { url: '/#/me' } }); ding(); } catch (e) { say('err', 'This phone would not show it. ' + (e.message || e)); return; }
              await serverTest();
            } }, 'Send me a test alert'));
        } else {
          row.append(h('button', { class: 'btn', onclick: async (ev) => {
            ev.target.disabled = true;
            try { await turnOn(); say('ok', 'Alerts are on. You will be told about every new booking, even when the app is closed.'); ding(); }
            catch (e) { say('err', (H.errText ? H.errText(e) : String(e.message || e))); }
            draw();
          } }, 'Turn on job alerts'));
        }
      }
      card.append(h('p', { class: 'mute' }, 'Get a pop up and a sound on this phone when a client sends you a booking, even when the app is closed.'), row, out);
      draw();
      return card;
    };
  });
})();
