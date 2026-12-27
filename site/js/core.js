/* Hunola core. Shared helpers, database client, state. Plain JavaScript, no build step. */
(function () {
  const H = (window.H = {});
  const cfg = window.HUNOLA || {};
  // keep only the web address (https://xxxx.supabase.co), cut any extra path someone pasted by mistake
  try { cfg.SUPABASE_URL = new URL(String(cfg.SUPABASE_URL || '').trim()).origin; } catch (e) { /* needSetup handles it */ }
  H.cfg = cfg;
  H.needSetup = !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('PASTE') || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes('PASTE');
  H.sb = H.needSetup ? null : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

  // raw data. Saves each page opened so we can study visits every month. Never blocks the site.
  H.track = function (name, detail) {
    try {
      if (!H.sb) return;
      let sid = null; try { sid = localStorage.getItem('hun_sid'); if (!sid) { sid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('hun_sid', sid); } } catch (e) { sid = 'none'; }
      H.sb.from('events').insert({ user_id: H.state && H.state.user ? H.state.user.id : null, session: sid, name: name, detail: String(detail || '').slice(0, 200) }).then(() => {}, () => {});
    } catch (e) { /* ignore */ }
  };

  H.state = { user: null, profile: null, settings: { commission_pct: '10', transport_fee: '10000' }, catalog: [], mine: null };
  H.WAT = 'Africa/Lagos';
  H.DOORS = ['Fitness', 'Stylist'];
  H.KIND_LABEL = { stylist: 'Barber and stylist', home: 'Home service', online: 'Online training', online_class: 'Online classes', physical_class: 'Physical class', mealplan: 'Meal plan' };

  /* ---- tiny safe DOM builder. Text is always set as text, never as HTML. ---- */
  H.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (k === 'disabled') el.disabled = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.append(c.nodeType ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return el;
  };
  H.$ = (s, r) => (r || document).querySelector(s);
  H.money = (n) => (n === null || n === undefined ? 'Price coming soon' : '\u20A6' + Number(n).toLocaleString('en-NG'));
  H.safeUrl = (u) => (typeof u === 'string' && (/^images\//.test(u) || /^https:\/\//.test(u)) ? u : '');
  H.stars = (n) => '\u2605'.repeat(Math.round(n || 0)) + '\u2606'.repeat(5 - Math.round(n || 0));
  // the time zone a client sees times in. Providers always see Lagos time (WAT).
  H.clientTz = () => {
    let z = '';
    try { z = localStorage.getItem('hunola_tz') || ''; } catch (e) { z = ''; }
    if (!z) { try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { z = ''; } }
    return z || H.WAT;
  };
  H.setClientTz = (z) => { try { localStorage.setItem('hunola_tz', z); } catch (e) { /* ignore */ } };
  H.viewTz = () => (H.role() === 'artisan' || H.state.mine ? H.WAT : H.clientTz());   // trainers and stylists, and the owner, always see Lagos time
  // short label like GMT+1 for a time zone
  H.gmt = (z, when) => {
    try {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: z, timeZoneName: 'longOffset' }).formatToParts(when || new Date()).find((x) => x.type === 'timeZoneName');
      return p ? p.value.replace('GMT', 'GMT') : 'GMT';
    } catch (e) { return 'GMT'; }
  };
  H.fmtSlot = (iso) => {
    const z = H.viewTz(), d = new Date(iso);
    return d.toLocaleString('en-GB', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + ' ' + H.gmt(z, d);
  };
  H.fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { timeZone: H.WAT, day: 'numeric', month: 'short', year: 'numeric' });
  H.errText = (e) => String((e && e.message) || e || 'Something went wrong');

  H.note = (kind, text) => H.h('div', { class: 'note ' + kind }, text);
  H.toast = (text) => {
    const t = H.h('div', { class: 'toast' }, text);
    document.body.append(t);
    setTimeout(() => t.remove(), 4200);
  };
  H.go = (hash) => { if (location.hash === hash) H.route(); else location.hash = hash; };

  /* ---- who is logged in ---- */
  H.loadMe = async function () {
    if (!H.sb) return;
    const { data } = await H.sb.auth.getSession();
    H.state.user = data.session ? data.session.user : null;
    H.state.profile = null; H.state.mine = null;
    if (H.state.user) {
      const p = await H.sb.from('profiles').select('*').eq('id', H.state.user.id).maybeSingle();
      H.state.profile = p.data || { role: 'member', full_name: '', phone: '' };
      const m = await H.sb.from('artisans').select('*').eq('user_id', H.state.user.id).maybeSingle();
      H.state.mine = m.data || null;
    }
  };
  H.role = () => (H.state.profile ? H.state.profile.role : 'guest');

  H.loadBasics = async function () {
    const [s, c] = await Promise.all([H.sb.from('settings').select('*'), H.sb.from('catalog').select('*').eq('active', true).order('sort')]);
    if (s.data) s.data.forEach((r) => (H.state.settings[r.key] = r.value));
    H.state.catalog = c.data || [];
  };
  H.transportFee = () => parseInt(H.state.settings.transport_fee, 10) || 10000;
  H.commission = () => parseFloat(H.state.settings.commission_pct) || 10;

  /* ---- providers with ratings ---- */
  H.loadProviders = async function (door) {
    let q = H.sb.from('artisans').select('*, services(catalog_id)').eq('status', 'approved').order('created_at');
    if (door) q = q.eq('door', door);
    const { data, error } = await q;
    if (error) throw error;
    const ids = (data || []).map((a) => a.id);
    const rate = {};
    if (ids.length) {
      const r = await H.sb.from('public_reviews').select('artisan_id, rating').in('artisan_id', ids);
      (r.data || []).forEach((x) => { (rate[x.artisan_id] = rate[x.artisan_id] || []).push(x.rating); });
    }
    return (data || []).map((a) => {
      const rs = rate[a.id] || [];
      return { ...a, rating_n: rs.length, rating: rs.length ? rs.reduce((x, y) => x + y, 0) / rs.length : 0 };
    });
  };

  /* ---- Paystack payment ---- */
  H.payGroup = function (groupId, total, done) {
    if (!cfg.PAYSTACK_PUBLIC_KEY || cfg.PAYSTACK_PUBLIC_KEY.includes('PASTE')) {
      H.toast('Payments are not switched on yet. Your booking is saved, you can pay from My account.');
      return done && done(false);
    }
    if (!window.PaystackPop) { H.toast('The payment window did not load. Check your internet and try again.'); return done && done(false); }
    const ref = 'HUN-' + groupId + '-' + Date.now().toString(36);
    const handler = window.PaystackPop.setup({
      key: cfg.PAYSTACK_PUBLIC_KEY,
      email: H.state.user.email,
      amount: Math.round(total * 100),
      currency: 'NGN',
      ref,
      metadata: { group_id: groupId },
      callback: function (resp) { H.verifyPayment(resp.reference, done); },
      onClose: function () { /* window closed without paying, booking stays unpaid for 30 minutes */ if (done) done(false, true); },
    });
    handler.openIframe();
  };
  H.verifyPayment = async function (reference, done) {
    H.toast('Confirming your payment, please wait...');
    let lastErr = null;
    // the server can be slow to wake up, so we try up to 5 times
    for (let i = 0; i < 5; i++) {
      try {
        const { data } = await H.sb.auth.getSession();
        const res = await fetch(cfg.SUPABASE_URL + '/functions/v1/quick-task', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token, apikey: cfg.SUPABASE_ANON_KEY },
          body: JSON.stringify({ reference }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.error || 'We could not confirm the payment yet.');
        H.toast('Payment received. Thank you.');
        return done && done(true);
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
    H.toast('We could not confirm your payment yet. If money left your account, please wait a few minutes and refresh My account, or message Hunola.');
    done && done(false);
  };

  /* ---- photo upload, shrinks big phone pictures first ---- */
  H.uploadPhoto = async function (file) {
    const blob = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const max = 1000, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read that picture'))), 'image/jpeg', 0.85);
      };
      img.onerror = () => reject(new Error('That file is not a picture'));
      img.src = URL.createObjectURL(file);
    });
    const path = H.state.user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
    const r = await H.sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
    if (r.error) throw r.error;
    return H.sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  };

  H.whatsappLink = (num, text) => {
    const d = String(num || '').replace(/\D/g, '').replace(/^0/, '234');
    return d ? 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '') : '';
  };
})();
