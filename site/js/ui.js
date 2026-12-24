/* Hunola shared pieces. Slides, menu, provider card, booking box, provider editor. */
(function () {
  const H = window.H, h = H.h;

  // append and replaceChildren would print the word "null" for empty slots, so skip them
  ['append', 'replaceChildren'].forEach((m) => {
    const orig = Element.prototype[m];
    Element.prototype[m] = function (...kids) { return orig.apply(this, kids.filter((k) => k !== null && k !== undefined && k !== false)); };
  });

  /* ---------- payment processing fee, paid by the client on top of the price ---------- */
  // Paystack takes about 1.5 percent plus 100 naira (the 100 is skipped under 2,500, and the fee stops at 2,000).
  // We add a fee so that the full price still arrives after Paystack takes its cut.
  // ---------- two markets. Nigeria and countries on the same time (WAT) pay in naira. Everyone else pays in US dollars. ----------
  H.WAT_COUNTRIES = ['Nigeria', 'Benin', 'Niger', 'Chad', 'Cameroon', 'Central African Republic', 'Equatorial Guinea', 'Gabon', 'Congo (Republic)', 'DR Congo', 'Angola', 'Algeria', 'Tunisia'];
  const WAT_ZONES = ['Africa/Lagos', 'Africa/Douala', 'Africa/Libreville', 'Africa/Brazzaville', 'Africa/Kinshasa', 'Africa/Luanda', 'Africa/Malabo', 'Africa/Bangui', 'Africa/Ndjamena', 'Africa/Niamey', 'Africa/Porto-Novo', 'Africa/Algiers', 'Africa/Tunis'];
  H.COUNTRIES = ['Nigeria', 'Benin', 'Niger', 'Chad', 'Cameroon', 'Central African Republic', 'Equatorial Guinea', 'Gabon', 'Congo (Republic)', 'DR Congo', 'Angola', 'Algeria', 'Tunisia',
    'Afghanistan', 'Albania', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belgium', 'Belize', 'Bolivia', 'Botswana', 'Brazil', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cambodia', 'Canada', 'Cape Verde', 'Chile', 'China', 'Colombia', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Guatemala', 'Guinea', 'Guyana', 'Haiti', 'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Ivory Coast', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kuwait', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Mali', 'Malta', 'Mauritius', 'Mexico', 'Morocco', 'Mozambique', 'Namibia', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Norway', 'Oman', 'Pakistan', 'Panama', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saudi Arabia', 'Senegal', 'Serbia', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Sweden', 'Switzerland', 'Taiwan', 'Tanzania', 'Thailand', 'Togo', 'Trinidad and Tobago', 'Turkey', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Venezuela', 'Vietnam', 'Zambia', 'Zimbabwe', 'Other'];
  // a client is in the dollar market when their account says so. A visitor who is not logged in is guessed from the time zone of their device.
  H.isDiaspora = function () {
    const p = H.state.profile;
    if (p) {
      if (p.role !== 'member') return false;
      if (p.market) return p.market === 'diaspora';
      // the account has no market saved, so go by the country chosen at signup
      const c = H.state.user && H.state.user.user_metadata ? H.state.user.user_metadata.country : '';
      return !!c && c !== 'Other' && !H.WAT_COUNTRIES.includes(c);
    }
    try { return !WAT_ZONES.includes(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { return false; }
  };
  H.usdRate = () => parseFloat(H.state.settings.usd_rate) || 1500;
  H.usdPrice = () => parseFloat(H.state.settings.diaspora_usd) || 10;
  // the price of a catalog service for this client. Online personal training is the dollar price for clients abroad.
  H.priceOf = function (c) {
    if (!c || c.price === null || c.price === undefined) return c ? c.price : null;
    return c.kind === 'online' && H.isDiaspora() ? Math.round(H.usdPrice() * H.usdRate()) : c.price;
  };
  // group class seats. Clients abroad pay the dollar class price (default 4 dollars), everyone else pays the class price in naira.
  H.classUsd = () => parseFloat(H.state.settings.diaspora_class_usd) || 4;
  H.classPrice = (naira) => (H.isDiaspora() ? Math.round(H.classUsd() * H.usdRate()) : naira);
  const moneyNaira = H.money;
  // each country's own money, with a rough rate per 1 US dollar. These are estimates only, Paystack takes the real amount.
  const CUR = { 'United States': ['$', 1], 'Canada': ['CA$', 1.38], 'United Kingdom': ['\u00A3', 0.79], 'Ireland': ['\u20AC', 0.92], 'Germany': ['\u20AC', 0.92], 'France': ['\u20AC', 0.92], 'Italy': ['\u20AC', 0.92], 'Spain': ['\u20AC', 0.92], 'Netherlands': ['\u20AC', 0.92], 'Portugal': ['\u20AC', 0.92], 'Belgium': ['\u20AC', 0.92], 'Austria': ['\u20AC', 0.92], 'Finland': ['\u20AC', 0.92], 'Greece': ['\u20AC', 0.92],
    'Australia': ['A$', 1.5], 'New Zealand': ['NZ$', 1.65], 'Ghana': ['GH\u20B5', 15], 'Kenya': ['KSh ', 129], 'South Africa': ['R', 18.5], 'Uganda': ['USh ', 3700], 'Tanzania': ['TSh ', 2600], 'Rwanda': ['RF ', 1400], 'Egypt': ['E\u00A3', 48], 'Morocco': ['MAD ', 10], 'Senegal': ['CFA ', 600], 'Ivory Coast': ['CFA ', 600], 'Togo': ['CFA ', 600], 'Mali': ['CFA ', 600], 'Burkina Faso': ['CFA ', 600],
    'Benin': ['CFA ', 600], 'Niger': ['CFA ', 600], 'Cameroon': ['CFA ', 600], 'Chad': ['CFA ', 600], 'Gabon': ['CFA ', 600], 'Central African Republic': ['CFA ', 600], 'Equatorial Guinea': ['CFA ', 600], 'Congo (Republic)': ['CFA ', 600], 'DR Congo': ['FC ', 2800], 'Angola': ['Kz ', 900], 'Algeria': ['DA ', 135], 'Tunisia': ['DT ', 3.1],
    'India': ['\u20B9', 84], 'Pakistan': ['Rs ', 280], 'Bangladesh': ['\u09F3', 120], 'China': ['\u00A5', 7.2], 'Japan': ['\u00A5', 150], 'South Korea': ['\u20A9', 1380], 'Singapore': ['S$', 1.34], 'Malaysia': ['RM', 4.4], 'Philippines': ['\u20B1', 57], 'United Arab Emirates': ['AED ', 3.67], 'Saudi Arabia': ['SAR ', 3.75], 'Qatar': ['QAR ', 3.64], 'Turkey': ['TRY ', 34], 'Brazil': ['R$', 5.5], 'Mexico': ['MX$', 18.5], 'Jamaica': ['J$', 157], 'Switzerland': ['CHF ', 0.88], 'Sweden': ['SEK ', 10.5], 'Norway': ['NOK ', 10.8], 'Denmark': ['DKK ', 6.9], 'Poland': ['PLN ', 4] };
  H.userCountry = () => { const u = H.state.user; return u && u.user_metadata ? u.user_metadata.country || '' : ''; };
  // a rough local amount from naira, for example " (about \u00A37.90)". Empty when the country is not listed or is already shown in naira or dollars.
  const localNote = (naira) => {
    const c = CUR[H.userCountry()];
    if (!c || c[0] === '$' || H.userCountry() === 'Nigeria') return '';
    const v = (Number(naira) / H.usdRate()) * c[1];
    const txt = v >= 100 ? Math.round(v / 10) * 10 : v >= 10 ? String(Math.round(v)) : v.toFixed(2);
    return ' (about ' + c[0] + Number(txt).toLocaleString('en-US') + ')';
  };
  H.money = function (n) {
    if (n === null || n === undefined) return moneyNaira(n);
    if (!H.isDiaspora()) return moneyNaira(n) + localNote(n);   // Nigeria side, and countries on Nigeria time get a local estimate too
    const d = Number(n) / H.usdRate();
    return '$' + (Math.abs(d - Math.round(d)) < 0.005 ? String(Math.round(d)) : d.toFixed(2)) + localNote(n);
  };

  H.payFee = function (total) {
    if (!total || total <= 0) return 0;
    let fee;
    if (total < 2500) fee = Math.ceil(total / 0.985 - total);      // small payment, no 100 naira
    else fee = Math.ceil((total + 100) / 0.985 - total);           // normal payment
    return Math.min(fee, 2000);                                   // Paystack never charges more than 2,000
  };
  // Hunola service fee, a small percent on top of the price. It pays for marketing the brand. Admin can change it in Settings.
  H.serviceFee = function (total) {
    if (!total || total <= 0) return 0;
    const raw = H.state.settings.service_fee_pct;
    const pct = raw === undefined || raw === '' || isNaN(parseFloat(raw)) ? 3.5 : parseFloat(raw);
    return Math.ceil(total * pct / 100);
  };
  // everything the client pays, price plus our service fee plus the payment processing fee
  H.payTotal = function (total) {
    if (H.isDiaspora()) return total;      // clients abroad pay the dollar price, fees are already inside it
    const base = total + H.serviceFee(total);
    const all = base + H.payFee(base);
    return Math.ceil(all / 50) * 50;      // round up to the next 50 naira, so the client sees one clean price
  };
  // the one price a client sees for a service, it already holds our service fee and the payment fee
  // the words clients see for a service, they promote the brand and the price follows
  H.promo = function (name) { return name === 'Online training, 1 hour' ? 'Hun\u1ECDl\u00E1 Live, one to one coaching with a certified trainer' : name; };
  H.shown = function (price) { return price === null || price === undefined ? price : H.payTotal(price); };
  // wrap the payment window so it always charges the full amount
  const payWithoutFee = H.payGroup;
  H.payExact = payWithoutFee;   // group classes cost exactly the class price, no extra
  H.payGroup = function (groupId, total, done) {
    return payWithoutFee(groupId, H.payTotal(total), done);
  };

  H.COMMUNITIES = ['Aerobics', 'Yoga', 'Pilates', 'HIIT', 'AB Blast', 'Dance', 'Butt and Glutes', 'Running', 'Spinning', 'Football'];

  /* ---------- pictures and videos ---------- */
  const VID_EXT = 'mp4|mov|webm|m4v|3gp|3g2|avi|mkv|mpg|mpeg|ogv|ogg|flv|wmv|mts|m2ts|hevc';
  H.isVideo = (u) => new RegExp('\\.(' + VID_EXT + ')(\\?|#|$)', 'i').test(String(u || ''));
  const VIDEO_MAX_MB = 50;   // the free Supabase plan stops files bigger than this
  H.uploadMedia = async function (file) {
    const isVid = (file.type || '').startsWith('video/') || new RegExp('\\.(' + VID_EXT + ')$', 'i').test(file.name || '');
    if (!isVid) return H.uploadPhoto(file);
    if (file.size > VIDEO_MAX_MB * 1024 * 1024) throw new Error('That video is bigger than ' + VIDEO_MAX_MB + ' MB. Trim it or compress it, then try again.');
    const ext = ((file.name || '').split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = H.state.user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const r = await H.sb.storage.from('photos').upload(path, file, { contentType: file.type || 'video/mp4' });
    if (r.error) throw r.error;
    return H.sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  };
  // one piece of media, picture or video
  H.mediaEl = function (u, alt) {
    const url = H.safeUrl(u); if (!url) return null;
    if (H.isVideo(url)) return h('video', { src: url, controls: true, preload: 'metadata', playsinline: true, class: 'vid' });
    return h('img', { src: url, alt: alt || '', loading: 'lazy' });
  };
  // a full screen viewer. Tap a picture or video and it opens big. Arrows or swipe move to the next one.
  H.openViewer = function (urls, start) {
    const list = urls.filter((u) => H.safeUrl(u));
    if (!list.length) return;
    let i = Math.max(0, Math.min(start || 0, list.length - 1));
    const stage = h('div', { class: 'vstage' });
    const count = h('div', { class: 'vcount' });
    const close = () => { document.removeEventListener('keydown', key); box.remove(); document.body.classList.remove('noscroll'); };
    const draw = () => {
      stage.replaceChildren();
      const u = H.safeUrl(list[i]);
      if (H.isVideo(u)) {
        const v = h('video', { src: u, controls: true, autoplay: true, playsinline: true, class: 'vbig' });
        v.addEventListener('error', () => stage.append(h('p', { class: 'vfail' }, 'This video type may not play in your browser. '), h('a', { class: 'btn small', href: u, target: '_blank', rel: 'noopener' }, 'Open or download the video')));
        stage.append(v);
      } else stage.append(h('img', { src: u, alt: '', class: 'vbig' }));
      count.textContent = (i + 1) + ' of ' + list.length;
    };
    const go = (d) => { if (list.length < 2) return; i = (i + d + list.length) % list.length; draw(); };
    const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    const box = h('div', { class: 'viewer', role: 'dialog', 'aria-label': 'Picture and video viewer', onclick: (e) => { if (e.target === box || e.target === stage) close(); } },
      h('button', { type: 'button', class: 'vclose', title: 'Close', onclick: close }, '\u00D7'),
      list.length > 1 ? h('button', { type: 'button', class: 'vnav prev', title: 'Previous', onclick: () => go(-1) }, '\u2039') : null,
      stage,
      list.length > 1 ? h('button', { type: 'button', class: 'vnav next', title: 'Next', onclick: () => go(1) }, '\u203A') : null,
      count);
    let sx = null;
    box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
    document.addEventListener('keydown', key);
    document.body.classList.add('noscroll');
    document.body.append(box);
    draw();
  };
  // a small tile for a gallery. Each one opens in the viewer on its own.
  H.mediaTile = function (u, list, idx, alt) {
    const url = H.safeUrl(u); if (!url) return null;
    const vid = H.isVideo(url);
    const inner = vid ? h('video', { src: url + '#t=0.5', muted: true, preload: 'metadata', playsinline: true }) : h('img', { src: url, alt: alt || '', loading: 'lazy' });
    return h('button', { type: 'button', class: 'mtile' + (vid ? ' isvid' : ''), title: vid ? 'Play video' : 'Open picture', onclick: () => H.openViewer(list, idx) }, inner, vid ? h('span', { class: 'play' }, '\u25B6') : null);
  };

  // a person who has not had a welcome email gets one now (the function only sends it once)
  const loadMeFirst = H.loadMe;
  H.loadMe = async function () {
    await loadMeFirst();
    const p = H.state.profile;
    if (H.state.user && p && p.welcomed === false && !H.welcomeAsked) { H.welcomeAsked = true; H.callFn({ kind: 'welcome' }); }
  };

  // call the Hunola function (same one that confirms payments) for emails
  const FN = 'quick-task';   // the name your Supabase function has
  H.callFn = async function (body) {
    try {
      const sess = await H.sb.auth.getSession();
      const base = new URL(window.HUNOLA.SUPABASE_URL).origin;
      const res = await fetch(base + '/functions/v1/' + FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.data.session.access_token, apikey: window.HUNOLA.SUPABASE_ANON_KEY }, body: JSON.stringify(body) });
      return await res.json().catch(() => ({}));
    } catch (e) { return { ok: false }; }
  };
  // sends a client to the health form first if they have not filled it in. Returns true when they are ready.
  H.healthReady = async function (out) {
    const hf = await H.sb.from('health_forms').select('member_id').eq('member_id', H.state.user.id).maybeSingle();
    if (hf.data) return true;
    out.replaceChildren(H.note('err', 'Please fill in your quick health form first. It takes two minutes and keeps you safe. When you save it, you come straight back here.'), h('a', { class: 'btn small', href: '#/health', onclick: () => { try { sessionStorage.setItem('hunola_back', location.hash); } catch (x) { /* ignore */ } } }, 'Open the health form'));
    return false;
  };


  /* ---------- background slides, sharp photo over a blurred copy ---------- */
  H.startSlides = function () {
    const bg = H.$('#bg'), total = 12, found = [];
    let loaded = 0;
    const finish = () => {
      const urls = found.filter(Boolean);
      if (!urls.length) bg.append(h('div', { class: 'slide on', style: 'background:linear-gradient(135deg,#1F3864,#2f5aa3)' }));
      urls.forEach((u, i) => bg.append(h('div', { class: 'slide' + (i === 0 ? ' on' : '') },
        h('div', { class: 'blur', style: 'background-image:url("' + u + '")' }), h('img', { class: 'fg', src: u, alt: '' }))));
      const slides = [...bg.querySelectorAll('.slide')];
      let i = 0;
      if (slides.length > 1) setInterval(() => { slides[i].classList.remove('on'); i = (i + 1) % slides.length; slides[i].classList.add('on'); }, 6000);
    };
    for (let n = 1; n <= total; n++) {
      const u = 'images/slides/slide' + n + '.jpg', im = new Image();
      im.onload = () => { found[n - 1] = u; if (++loaded === total) finish(); };
      im.onerror = () => { if (++loaded === total) finish(); };
      im.src = u;
    }
  };

  /* ---------- top menu ---------- */
  H.drawNav = function () {
    const nav = H.$('#nav'); nav.replaceChildren();
    const role = H.role();
    nav.append(
      h('a', { href: '#/door/Fitness' }, 'Fitness'), h('a', { href: '#/door/Stylist' }, 'Stylist'),
      null);
    if (role === 'guest') nav.append(h('a', { href: '#/login' }, 'Log in'), h('a', { class: 'btn small', href: '#/signup' }, 'Create account'));
    else {
      if (H.state.mine) nav.append(H.bell());
      nav.append(h('a', { href: '#/me' }, 'My account'));
      if (role === 'admin') nav.append(h('a', { href: '#/admin' }, 'Admin'));
      nav.append(h('a', { href: '#/', onclick: async (e) => { e.preventDefault(); await H.sb.auth.signOut(); await H.loadMe(); H.drawNav(); H.go('#/'); } }, 'Log out'));
    }
  };

  /* ---------- notification bell for trainers and stylists ---------- */
  // The bell shows a number. Pressing it opens the Notifications page, where every message is easy to read.
  // It lists new requests, payments, and sessions that start in the next 30 minutes. It refreshes every minute while the site is open.
  const seenKey = () => 'hn_seen_' + (H.state.user ? H.state.user.id : '');
  H.bellSeen = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) { return []; } };
  H.bellMarkSeen = (ids) => { try { localStorage.setItem(seenKey(), JSON.stringify(Array.from(new Set(H.bellSeen().concat(ids))).slice(-200))); } catch (e) { /* storage blocked, ignore */ } };
  H.bellItems = [];
  H.bellLoad = async function () {
    const a = H.state.mine; if (!a || !H.sb) return H.bellItems;
    try {
      const r = await H.sb.from('bookings').select('*').eq('artisan_id', a.id).in('status', ['requested', 'paid', 'done_pending']);
      const now = Date.now(), recent = now - 3 * 86400000, out = [], groups = {};
      (r.data || []).forEach((b) => {
        const key = b.group_id + b.status;
        (groups[key] = groups[key] || []).push(b);
        const mins = Math.round((new Date(b.slot_start).getTime() - now) / 60000);
        if (b.status === 'paid' && mins <= 30 && mins >= -5) out.push({ id: 's' + b.id, at: now, title: 'Session starting soon', text: 'Your session with ' + b.customer_name + ' ' + (mins > 0 ? 'starts in ' + mins + ' minutes.' : 'is starting now.'), when: H.fmtSlot(b.slot_start) });
      });
      Object.values(groups).forEach((g) => {
        const b = g[0], n = g.length, word = n > 1 ? n + ' sessions' : 'a session';
        const days = g.map((x) => H.fmtSlot(x.slot_start)).join('  and  ');
        if (b.status === 'requested' && new Date(b.created_at).getTime() > recent) out.push({ id: 'r' + b.group_id, at: new Date(b.created_at).getTime(), title: 'New booking request', text: b.customer_name + ' would like to book ' + word + '. Open My account to accept or decline.', when: days });
        if (b.status !== 'requested' && b.paid_at && new Date(b.paid_at).getTime() > recent) out.push({ id: 'p' + b.group_id, at: new Date(b.paid_at).getTime(), title: 'Payment received', text: b.customer_name + ' paid for ' + word + '. Get ready to train.', when: days });
      });
      // group classes. Someone joined, and the class starts soon
      const cl = await H.sb.from('classes').select('id,title,start_at').eq('artisan_id', a.id).eq('status', 'scheduled');
      const classes = cl.data || [];
      if (classes.length) {
        const cb = await H.sb.from('class_bookings').select('*').in('class_id', classes.map((c) => c.id)).eq('status', 'paid');
        const byId = {}; classes.forEach((c) => { byId[c.id] = c; });
        const joined = {};
        (cb.data || []).forEach((x) => {
          joined[x.class_id] = (joined[x.class_id] || 0) + 1;
          if (x.paid_at && new Date(x.paid_at).getTime() > recent) out.push({ id: 'j' + x.id, at: new Date(x.paid_at).getTime(), title: 'Someone joined your class', text: (x.customer_name || 'A client') + ' joined ' + byId[x.class_id].title + '.', when: H.fmtSlot(byId[x.class_id].start_at) });
        });
        classes.forEach((c) => {
          const mins = Math.round((new Date(c.start_at).getTime() - now) / 60000);
          if (mins <= 30 && mins >= -5 && joined[c.id]) out.push({ id: 'c' + c.id, at: now, title: 'Class starting soon', text: c.title + ' ' + (mins > 0 ? 'starts in ' + mins + ' minutes' : 'is starting now') + ', with ' + joined[c.id] + ' ' + (joined[c.id] > 1 ? 'people' : 'person') + ' joined.', when: H.fmtSlot(c.start_at) });
        });
      }
      // people who joined this trainer's group classes
      const cj = await H.sb.from('class_bookings').select('id,customer_name,paid_at,status,classes!inner(title,start_at,artisan_id)').eq('classes.artisan_id', a.id).eq('status', 'paid');
      (cj.data || []).forEach((x) => {
        if (x.paid_at && new Date(x.paid_at).getTime() > recent) out.push({ id: 'c' + x.id, at: new Date(x.paid_at).getTime(), title: 'Someone joined your class', text: (x.customer_name || 'A client') + ' joined ' + x.classes.title + '.', when: H.fmtSlot(x.classes.start_at) });
      });
      H.bellItems = out.sort((x, y) => y.at - x.at).slice(0, 30);
    } catch (e) { /* the bell stays quiet if the check fails */ }
    return H.bellItems;
  };
  H.bell = function () {
    if (H.bellTimer) clearInterval(H.bellTimer);
    const count = h('span', { class: 'bellcount', style: 'display:none' });
    const btn = h('a', { class: 'bellbtn', href: '#/notifications', title: 'Notifications', 'aria-label': 'Notifications' }, '\uD83D\uDD14', count);
    const draw = () => {
      const seen = H.bellSeen();
      const fresh = H.bellItems.filter((x) => !seen.includes(x.id)).length;
      count.textContent = String(fresh); count.style.display = fresh ? '' : 'none';
    };
    H.bellDraw = draw;
    H.bellLoad().then(draw);
    H.bellTimer = setInterval(() => H.bellLoad().then(draw), 60000);
    return h('span', { class: 'bellbox' }, btn);
  };

  /* ---------- small widgets ---------- */
  H.field = (label, input, hint) => h('div', { class: 'field' }, h('label', {}, label), input, hint ? h('small', { class: 'mute' }, hint) : null);
  H.avatar = (a) => (H.safeUrl(a.photo_url) ? h('img', { class: 'avatar', src: H.safeUrl(a.photo_url), alt: a.display_name }) : h('div', { class: 'avatar ph' }, (a.display_name || '?').trim().charAt(0).toUpperCase()));

  H.providerCard = function (a) {
    const minPrice = null;
    return h('a', { class: 'glass card pro', href: '#/pro/' + a.id },
      H.avatar(a),
      h('div', {},
        h('h3', {}, a.display_name, a.verified ? h('span', { class: 'tick', title: 'Verified by Hun\u1ECDl\u00E1' }, ' \u2713 Verified') : null),
        h('p', { class: 'mute' }, a.tagline || (a.door === 'Fitness' ? 'Fitness trainer' : 'Barber and stylist')),
        a.rating_n ? h('p', { class: 'star' }, H.stars(a.rating), ' ', h('span', { class: 'mute' }, a.rating.toFixed(1) + ' (' + a.rating_n + ')')) : h('p', { class: 'mute' }, 'New on Hun\u1ECDl\u00E1'),
        a.areas ? h('p', { class: 'mute' }, a.areas) : null,
        minPrice));
  };

  /* ---------- password box (works for everyone, no email needed) ---------- */
  H.passwordCard = function (title, onDone) {
    const p1 = h('input', { type: 'password', autocomplete: 'new-password' }), p2 = h('input', { type: 'password', autocomplete: 'new-password' });
    const out = h('div');
    const btn = h('button', { class: 'btn', style: 'margin-top:12px', onclick: async () => {
      out.replaceChildren();
      if (p1.value.length < 8) return out.append(H.note('err', 'Your password needs at least 8 characters.'));
      if (p1.value !== p2.value) return out.append(H.note('err', 'The two passwords do not match.'));
      btn.disabled = true;
      const r = await H.sb.auth.updateUser({ password: p1.value });
      btn.disabled = false;
      if (r.error) return out.append(H.note('err', H.authMsg(r.error)));
      p1.value = ''; p2.value = '';
      out.append(H.note('ok', 'Your password is changed.'));
      if (onDone) setTimeout(onDone, 900);
    } }, 'Save new password');
    return h('div', { class: 'glass card', style: 'margin-top:22px;max-width:440px' }, h('h3', {}, title), H.field('New password', p1), H.field('Type it again', p2), btn, out);
  };
  H.authMsg = function (e) {
    const m = String((e && e.message) || '').toLowerCase();
    if (m.includes('invalid login')) return 'Wrong email or password. If you have not made an account yet, press Create account.';
    if (m.includes('not confirmed')) return 'Please confirm your email first. Check your inbox and your spam folder.';
    if (m.includes('already')) return 'This email already has an account. Press Log in, or use Forgot password.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries or emails for now. Please wait a while and try again.';
    if (m.includes('invalid api key') || m.includes('apikey')) return 'The site key is not set up right. Please tell the Hun\u1ECDl\u00E1 team.';
    if (m.includes('password')) return 'That password is not accepted. Use at least 8 characters.';
    return 'Something went wrong. ' + ((e && e.message) || '');
  };

  /* ---------- map pin ---------- */
  H.pinMap = function (holder, onPick, start) {
    const box = h('div', { class: 'map' });
    holder.append(box);
    if (!window.L) { box.textContent = 'The map could not load. Check your internet.'; return { get: () => null }; }
    const map = window.L.map(box).setView([6.5244, 3.3792], 11);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '\u00A9 OpenStreetMap', maxZoom: 19 }).addTo(map);
    let marker = null, pos = null;
    const set = (lat, lng) => {
      pos = { lat, lng };
      if (marker) marker.setLatLng([lat, lng]); else marker = window.L.marker([lat, lng]).addTo(map);
      onPick && onPick(pos);
    };
    map.on('click', (e) => set(e.latlng.lat, e.latlng.lng));
    if (start && start.lat != null) { map.setView([start.lat, start.lng], 14); set(start.lat, start.lng); }
    setTimeout(() => map.invalidateSize(), 250); setTimeout(() => map.invalidateSize(), 1200);
    return {
      get: () => pos,
      locate: () => navigator.geolocation && navigator.geolocation.getCurrentPosition((p) => { map.setView([p.coords.latitude, p.coords.longitude], 15); set(p.coords.latitude, p.coords.longitude); }, () => H.toast('Could not get your location. Tap the map instead.')),
    };
  };

  // a map anyone can look at, showing where a provider is based
  H.viewMap = function (holder, lat, lng, label) {
    const box = h('div', { class: 'map' });
    holder.append(box);
    if (!window.L) { box.textContent = 'The map could not load.'; return; }
    const map = window.L.map(box, { scrollWheelZoom: false }).setView([lat, lng], 13);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '\u00A9 OpenStreetMap', maxZoom: 19 }).addTo(map);
    window.L.marker([lat, lng]).addTo(map).bindPopup(label || 'Based here');
    window.L.circle([lat, lng], { radius: 4000, color: '#1F3864', weight: 1, fillOpacity: 0.08 }).addTo(map);
    setTimeout(() => map.invalidateSize(), 250); setTimeout(() => map.invalidateSize(), 1200);
  };

  // a public map with one pin for every provider who has set a base area
  H.areaMap = function (holder, points) {
    const box = h('div', { class: 'map big' });
    holder.append(box);
    if (!window.L) { box.textContent = 'The map could not load.'; return; }
    const map = window.L.map(box, { scrollWheelZoom: false }).setView([points[0].lat, points[0].lng], 11);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '\u00A9 OpenStreetMap', maxZoom: 19 }).addTo(map);
    const bounds = [];
    points.forEach((p) => {
      const m = window.L.marker([p.lat, p.lng]).addTo(map);
      const pop = document.createElement('div');
      const a = document.createElement('a'); a.href = '#/pro/' + p.id; a.textContent = p.name; pop.append(a);
      m.bindPopup(pop);
      window.L.circle([p.lat, p.lng], { radius: 4000, color: '#1F3864', weight: 1, fillOpacity: 0.08 }).addTo(map);
      bounds.push([p.lat, p.lng]);
    });
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40] });
    setTimeout(() => map.invalidateSize(), 250); setTimeout(() => map.invalidateSize(), 1200);
  };

  /* ---------- social media links ---------- */
  H.SOCIALS = [['instagram', 'Instagram', 'https://instagram.com/'], ['x', 'X', 'https://x.com/'], ['linkedin', 'LinkedIn', 'https://linkedin.com/in/'], ['facebook', 'Facebook', 'https://facebook.com/'], ['tiktok', 'TikTok', 'https://tiktok.com/@']];
  // if a link was typed in the wrong box (for example a TikTok link in the X box), move it to the right one
  H.fixSocials = function (obj) {
    const sites = { instagram: ['instagram.com'], x: ['x.com', 'twitter.com'], linkedin: ['linkedin.com'], facebook: ['facebook.com', 'fb.com'], tiktok: ['tiktok.com'] };
    const out = {};
    Object.entries(obj || {}).forEach(([k, v]) => {
      v = String(v || '').trim(); if (!v) return;
      const home = Object.keys(sites).find((n) => sites[n].some((d) => v.toLowerCase().includes(d)));
      out[home || k] = v;
    });
    return out;
  };
  // accepts a full https link or just a handle, returns a safe https link or ''
  H.socialUrl = function (kind, val) {
    const v = String(val || '').trim();
    if (!v) return '';
    if (/^https:\/\//i.test(v)) return v;
    if (/^http:\/\//i.test(v)) return 'https://' + v.slice(7);
    const base = (H.SOCIALS.find((x) => x[0] === kind) || [])[2];
    return base ? base + v.replace(/^@/, '').replace(/[^\w.\-]/g, '') : '';
  };
  H.socialLinks = function (map, cls) {
    const row = h('div', { class: cls || 'socials' });
    H.SOCIALS.forEach(([k, name]) => {
      const u = H.socialUrl(k, (map || {})[k]);
      if (u) row.append(h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', class: 'soc' }, name));
    });
    return row.childNodes.length ? row : null;
  };

  /* ---------- the booking box ---------- */
  H.bookingBox = async function (a, items, preselect) {
    const wrap = h('div', { class: 'glass card clear book' });
    const st = H.state;
    wrap.append(h('h3', {}, 'Book ' + a.display_name));
    if (!st.user) {
      wrap.append(h('p', { class: 'mute' }, 'Create a free member account first, then you can pick a time and pay.'),
        h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/signup' }, 'Create account'), h('a', { class: 'btn ghost', href: '#/login' }, 'Log in')));
      return wrap;
    }
    const isAdmin = H.role() === 'admin';
    if (st.mine && st.mine.id === a.id && !isAdmin) { wrap.append(h('p', { class: 'mute' }, 'This is your own page.')); return wrap; }
    if (st.mine && st.mine.id === a.id && isAdmin) wrap.append(H.note('info', 'Admin booking. This is your own page, so you can book it like a client to test or to book for someone. Then accept it from My account.'));
    const bookable = items.filter((c) => c.price !== null).map((c) => ({ ...c, price: H.priceOf(c) }));
    if (!bookable.length) {
      wrap.append(H.note('info', 'Prices for this door are coming soon. Booking opens as soon as they are set.'));
      return wrap;
    }
    const multi = a.door === 'Stylist';
    const picked = new Set();
    // when only one service can be booked, it is already chosen
    if (!preselect && !multi && bookable.length === 1) preselect = bookable[0].id;
    const repeatSel = h('select', {}, h('option', { value: '1' }, 'One session'), h('option', { value: '4' }, 'Weekly for 4 weeks'), h('option', { value: '12' }, 'Weekly for 3 months'));
    const nameIn = h('input', { value: (st.profile && st.profile.full_name) || '' });
    const phoneIn = h('input', { value: (st.profile && st.profile.phone) || '', inputmode: 'tel' });
    const AREAS = ['Yaba', 'Onipanu', 'Surulere', 'Ikeja', 'Maryland', 'Ojota', 'Gbagada', 'Magodo', 'Ogba', 'Agege', 'Oshodi', 'Mushin', 'Festac', 'Apapa', 'Ikorodu', 'Lekki', 'Ajah', 'Victoria Island', 'Ikoyi', 'Other area in Lagos'];
    const areaSel = h('select', {}, h('option', { value: '' }, 'Choose your area'), ...AREAS.map((x) => h('option', { value: x }, x)));
    const streetIn = h('input', { placeholder: 'Street, house number or landmark' });
    const areaIn = { get value() { return (areaSel.value ? areaSel.value + ', ' : '') + streetIn.value.trim(); } };
    const notesIn = h('textarea', { rows: '2', placeholder: 'Anything the provider should know (optional)' });
    // Fitness clients choose the part of the body they want to train, for each training day
    const PROGS = ['Upper body training', 'Lower body training', 'Abs training', 'Full body training'];
    const out = h('div'), sum = h('div', { class: 'sum' });
    const homeBox = h('div');
    let pin = null, mapCtl = null;

    // services
    const svcBox = h('div', { class: 'svc' });
    const groups = {};
    bookable.forEach((c) => (groups[c.group_name] = groups[c.group_name] || []).push(c));
    Object.entries(groups).forEach(([g, list]) => {
      svcBox.append(h('h4', {}, g));
      list.forEach((c) => {
        const id = 'c' + c.id;
        const inp = h('input', { type: multi ? 'checkbox' : 'radio', name: 'svc', id, checked: c.id === preselect, onchange: () => {
          if (!multi) picked.clear();
          if (inp.checked) picked.add(c.id); else picked.delete(c.id);
          drawPickers(); refresh();
        } });
        svcBox.append(h('label', { class: 'tickrow', for: id }, inp, h('span', {}, H.promo(c.name)), h('b', {}, H.money(H.shown(H.priceOf(c))))));
      });
    });
    if (preselect && bookable.some((c) => c.id === preselect)) picked.add(preselect);
    const unpriced = items.filter((c) => c.price === null);
    if (unpriced.length) svcBox.append(h('p', { class: 'mute' }, unpriced.length + ' more service' + (unpriced.length > 1 ? 's are' : ' is') + ' coming soon.'));

    // dates, next 21 days (Lagos)
    const todayLagos = () => new Date(new Date().toLocaleString('en-US', { timeZone: H.WAT }));
    const dayStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const base = todayLagos();

    const av = {};
    (a.availability || []).forEach((r) => (av[r.weekday] = r));
    const hasAv = (a.availability || []).length > 0;

    // time zone choice. Times are saved as exact moments, so a client anywhere books in their own time.
    const ZONES = ['Pacific/Honolulu', 'America/Anchorage', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Toronto', 'America/Sao_Paulo', 'Atlantic/Reykjavik', 'Europe/London', 'Africa/Lagos', 'Africa/Accra', 'Europe/Paris', 'Europe/Berlin', 'Africa/Johannesburg', 'Africa/Cairo', 'Africa/Nairobi', 'Europe/Istanbul', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Hong_Kong', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland'];
    const myTz = H.clientTz();
    if (!ZONES.includes(myTz)) ZONES.push(myTz);
    const offMin = (z) => { try { const m = /GMT([+-])(\d\d):(\d\d)/.exec(H.gmt(z)); return m ? (m[1] === '-' ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3], 10)) : 0; } catch (e) { return 0; } };
    ZONES.sort((x, y) => offMin(x) - offMin(y));
    const tzSel = h('select', {}, ...ZONES.map((z) => h('option', { value: z }, H.gmt(z) + '  ' + z.split('/').pop().replace(/_/g, ' '))));
    tzSel.value = myTz;
    const tzField = H.field('Your time zone', tzSel, 'Times below are shown in your time zone. ' + a.display_name + ' works on Lagos time (GMT+01:00).');
    const pickers = [];
    tzSel.addEventListener('change', () => { H.setClientTz(tzSel.value); pickers.forEach((p) => p.draw()); });
    const timeText = (when) => when.toLocaleTimeString('en-GB', { timeZone: tzSel.value, hour: 'numeric', minute: '2-digit', hour12: true }) + '  \u00B7  ' + when.toLocaleDateString('en-GB', { timeZone: tzSel.value, weekday: 'short', day: 'numeric', month: 'short' });

    // one day and time picker. Online personal training uses one for each training day.
    function dayPicker(startIndex) {
      const dSel = h('select');
      const tSel = h('select', {}, h('option', { value: '' }, 'Loading times...'));
      const titleEl = h('h4', {});
      const progSel = h('select', {}, h('option', { value: '' }, 'Choose a programme type'), ...PROGS.map((x) => h('option', { value: x }, x)));
      let chosen = null;
      for (let i = 0; i < 21; i++) {
        const d = new Date(base); d.setDate(base.getDate() + i);
        dSel.append(h('option', { value: dayStr(d) }, d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) + (i === 0 ? ' (today)' : '')));
      }
      dSel.selectedIndex = Math.min(startIndex, 20);
      async function draw() {
        const prev = chosen ? chosen.toISOString() : '';
        chosen = null; tSel.replaceChildren(h('option', { value: '' }, 'Loading times...'));
        const day = dSel.value;
        const wd = new Date(day + 'T12:00:00+01:00').getUTCDay();
        const win = hasAv ? av[wd] : { start_hour: 8, end_hour: 20 };
        const from = new Date(day + 'T00:00:00+01:00'), to = new Date(from.getTime() + 24 * 3600 * 1000);
        const t = await H.sb.rpc('taken_slots', { p_artisan: a.id, p_from: from.toISOString(), p_to: to.toISOString() });
        const taken = new Set((t.data || []).map((r) => new Date(r.slot_start).getTime()));
        tSel.replaceChildren();
        if (!win) { tSel.append(h('option', { value: '' }, a.display_name + ' is not free on this day')); return; }
        let any = false;
        const opts = [];
        for (let hr = win.start_hour; hr < win.end_hour; hr++) {
          const when = new Date(day + 'T' + String(hr).padStart(2, '0') + ':00:00+01:00');
          const dead = when.getTime() < Date.now() + 3600 * 1000 || taken.has(when.getTime());
          if (dead) continue;
          any = true;
          opts.push(h('option', { value: when.toISOString() }, timeText(when)));
        }
        if (!any) { tSel.append(h('option', { value: '' }, 'No free times left on this day')); return; }
        tSel.append(h('option', { value: '' }, 'Choose a time'), ...opts);
        if (prev && opts.some((o) => o.value === prev)) { tSel.value = prev; chosen = new Date(prev); }
      }
      dSel.addEventListener('change', draw);
      tSel.addEventListener('change', () => { chosen = tSel.value ? new Date(tSel.value) : null; });
      return { el: h('div', { class: 'daypick' }, titleEl, H.field('Day', dSel), H.field('Time', tSel), a.door === 'Fitness' ? H.field('Programme types', progSel, 'The part of the body your trainer will train on this day.') : null), dSel, titleEl, draw, get slot() { return chosen; }, get prog() { return progSel.value; } };
    }

    // online personal training is booked by days per week, at least 2
    const daysSel = h('select', {}, ...[2, 3, 4, 5].map((n) => h('option', { value: String(n) }, n + ' days a week')));
    const daysField = H.field('Training days each week', daysSel, 'The minimum is 2 days a week. Each training day has its own time.');
    const pickersBox = h('div');
    function isDays() {
      const c = bookable.filter((x) => picked.has(x.id));
      return c.length === 1 && c[0].kind === 'online';
    }
    function drawPickers() {
      const days = isDays();
      daysField.style.display = days ? '' : 'none';
      const n = days ? parseInt(daysSel.value, 10) : 1;
      while (pickers.length < n) { const p = dayPicker(1 + pickers.length * 2); pickers.push(p); p.draw(); }
      pickers.length = n;
      pickers.forEach((p, i) => { p.titleEl.textContent = days ? 'Training day ' + (i + 1) : ''; p.titleEl.style.display = days ? '' : 'none'; });
      pickersBox.replaceChildren(...pickers.map((p) => p.el));
      repeatSel.options[0].text = days ? 'This week only' : 'One session';
      repeatSel.options[1].text = days ? 'Every week for 4 weeks' : 'Weekly for 4 weeks';
      repeatSel.options[2].text = days ? 'Every week for 3 months' : 'Weekly for 3 months';
    }

    function totals() {
      const chosen = bookable.filter((c) => picked.has(c.id));
      const price = chosen.reduce((s, c) => s + c.price, 0);
      const needsHome = chosen.some((c) => c.transport);
      const transport = needsHome ? H.transportFee() : 0;
      const days = isDays() ? parseInt(daysSel.value, 10) : 1;
      const weeks = parseInt(repeatSel.value, 10);
      const perSession = price + transport;
      return { chosen, price, transport, needsHome, perSession, days, weeks, perWeek: perSession * days, all: perSession * days * weeks };
    }
    function refresh() {
      const t = totals();
      sum.replaceChildren(
        h('p', { class: 'mute' }, (t.chosen.map((c) => H.promo(c.name)).join(' and ') || 'Service') + (t.days > 1 ? ', ' + t.days + ' training days each week' : '') + (t.weeks > 1 ? ', for ' + t.weeks + ' weeks' : '') + (t.transport ? ', transport for the home visit included' : '') + '.'),
        h('div', { class: 'line big' }, h('span', {}, 'You pay'), h('b', {}, H.money(H.payTotal(t.all)))));
    }
    // the map is built once, right away, so clients always see it
    const who = a.door === 'Fitness' ? 'trainer' : 'stylist';
    homeBox.append(h('h4', {}, 'Where should the ' + who + ' come?'),
      h('p', { class: 'mute' }, a.door === 'Fitness' ? 'Only for home visits. Online sessions and classes need no location. To book a home visit, tap the map to drop your pin, then type your street and area.' : 'For home visits, tap the map to drop your pin, or press Use my location. Then type your street and area.'),
      H.field('Your area', areaSel), H.field('Street and landmark', streetIn));
    const mapHolder = h('div'); homeBox.append(mapHolder);
    mapCtl = H.pinMap(mapHolder, (p) => { pin = p; });
    homeBox.append(h('button', { type: 'button', class: 'btn ghost small', onclick: () => mapCtl && mapCtl.locate && mapCtl.locate() }, 'Use my location'));
    refresh();
    daysSel.addEventListener('change', () => { drawPickers(); refresh(); });
    repeatSel.addEventListener('change', refresh);

    const btn = h('button', { class: 'btn big', onclick: async () => {
      out.replaceChildren();
      const t = totals();
      if (!t.chosen.length) return out.append(H.note('err', 'Choose at least one service.'));
      const slots = pickers.map((p) => p.slot);
      if (slots.some((x) => !x)) return out.append(H.note('err', t.days > 1 ? 'Pick a day and a time for each training day.' : 'Pick a day and a time.'));
      if (new Set(pickers.map((p) => p.dSel.value)).size !== pickers.length) return out.append(H.note('err', 'Pick a different day for each training day.'));
      if (a.door === 'Fitness' && isDays() && slots.length < 2) return out.append(H.note('err', 'Online training needs at least 2 days a week.'));
      if (!nameIn.value.trim() || !phoneIn.value.trim()) return out.append(H.note('err', 'Please add your name and phone number.'));
      if (t.needsHome && !pin) return out.append(H.note('err', 'Please tap the map to drop your location pin.'));
      if (t.needsHome && (!areaSel.value || !streetIn.value.trim())) return out.append(H.note('err', 'Please choose your area and type your street.'));
      if (a.door === 'Fitness' && pickers.some((p) => !p.prog)) return out.append(H.note('err', t.days > 1 ? 'Please choose a programme type for each training day.' : 'Please choose your programme type.'));
      if (a.door === 'Fitness' && !(await H.healthReady(out))) return;
      btn.disabled = true;
      const r = await H.sb.rpc('create_booking_days', {
        p_artisan: a.id, p_catalog: t.chosen.map((c) => c.id), p_slots: slots.map((x) => x.toISOString()), p_repeat_weeks: t.weeks,
        p_name: nameIn.value, p_phone: phoneIn.value, p_area: areaIn.value || '', p_lat: pin ? pin.lat : null, p_lng: pin ? pin.lng : null, p_notes: notesIn.value || '',
      });
      if (r.error) { btn.disabled = false; return out.append(H.note('err', H.errText(r.error))); }
      const row = Array.isArray(r.data) ? r.data[0] : r.data;
      // clients abroad pay the dollar price, so the server sets the right price on this request
      const mp = await H.sb.rpc('set_market_price', { p_group: row.group_id });
      if (mp.error) H.toast('Your request was sent, but the price could not be set. ' + H.errText(mp.error));
      // save the programme type chosen for each day
      if (a.door === 'Fitness') {
        const pr = await H.sb.rpc('set_booking_programmes', { p_group: row.group_id, p_slots: slots.map((x) => x.toISOString()), p_progs: pickers.map((p) => p.prog) });
        if (pr.error) H.toast('Your request was sent, but the programme types were not saved. ' + H.errText(pr.error));
      }
      // Every booking goes to the provider first. The client pays only after the provider accepts.
      {
        H.callFn({ kind: 'booking_requested', group_id: row.group_id });
        wrap.replaceChildren(
          h('h3', {}, 'Request sent to ' + a.display_name),
          h('p', {}, 'Your request for ' + slots.map((x) => H.fmtSlot(x)).join(' and ') + (t.weeks > 1 ? ', repeated every week for ' + t.weeks + ' weeks,' : '') + ' is with ' + a.display_name + '. You have not been charged.'),
          h('p', { class: 'mute' }, 'When ' + a.display_name + ' accepts, we email you and you pay from My account to confirm. If ' + a.display_name + ' cannot make it, you will see why and can send the same booking to another ' + (a.door === 'Fitness' ? 'trainer' : 'stylist') + ' close to you.'),
          h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/me' }, 'Go to My account'), h('a', { class: 'btn ghost', href: '#/door/' + a.door }, 'Back to ' + a.door)));
        return;
      }
    } }, 'Send booking request');

    wrap.append(h('p', { class: 'mute' }, 'Times are shown in the time zone you choose below. ' + a.display_name + ' must accept your request first. You pay only after they accept, and the money is released to them only after your session.'),
      svcBox, daysField, H.field('How often', repeatSel), tzField, pickersBox,
      H.field('Your name', nameIn), H.field('Phone number', phoneIn), homeBox, H.field('Notes', notesIn), sum, H.noShowNote(), btn, out);
    drawPickers();
    refresh();
    return wrap;
  };

  /* ---------- the provider editor (used by providers and the admin) ---------- */
  H.editor = async function (a, opts) {
    const st = H.state;
    const e = { ...a, gallery: [...(a.gallery || [])], specialties: [...(a.specialties || [])], whatsapp: '' };
    const picked = new Set((a.services || []).map((s) => s.catalog_id));
    const avail = {};
    for (let d = 0; d < 7; d++) avail[d] = null;
    if (a.id) {
      const [c, v] = await Promise.all([
        H.sb.from('artisan_contacts').select('whatsapp').eq('artisan_id', a.id).maybeSingle(),
        H.sb.from('availability').select('*').eq('artisan_id', a.id),
      ]);
      e.whatsapp = (c.data && c.data.whatsapp) || '';
      (v.data || []).forEach((r) => (avail[r.weekday] = { s: r.start_hour, e: r.end_hour }));
      if (!(v.data || []).length) for (let d = 0; d < 7; d++) avail[d] = { s: 8, e: 20 };
    } else for (let d = 0; d < 7; d++) avail[d] = { s: 8, e: 20 };

    const box = h('div', { class: 'glass card editor' });
    const msg = h('div');
    const inp = (k, ph, type) => h('input', { value: e[k] || '', placeholder: ph || '', type: type || 'text', oninput: (ev) => (e[k] = ev.target.value) });
    const area = (k, ph, rows) => h('textarea', { rows: rows || 4, placeholder: ph || '', oninput: (ev) => (e[k] = ev.target.value) }, e[k] || '');

    const doorSel = h('select', { disabled: !!a.id && !opts.admin, onchange: (ev) => { e.door = ev.target.value; picked.clear(); drawServices(); } }, ...H.DOORS.map((d) => h('option', { value: d, selected: d === e.door }, d === 'Fitness' ? 'Fitness door' : 'Stylist door')));
    const commSel = h('select', { onchange: (ev) => (e.community = ev.target.value) }, h('option', { value: '' }, 'Choose your community'), ...H.COMMUNITIES.map((c) => h('option', { value: c, selected: c === e.community }, c)));
    const thumbs = h('div', { class: 'thumbs' });
    const drawThumbs = () => {
      thumbs.replaceChildren();
      if (H.safeUrl(e.photo_url)) thumbs.append(h('div', { class: 'th main' }, h('img', { src: H.safeUrl(e.photo_url) }), h('small', {}, 'Profile photo')));
      e.gallery.forEach((u, i) => H.safeUrl(u) && thumbs.append(h('div', { class: 'th', onclick: () => H.openViewer(e.gallery, i) }, H.isVideo(u) ? h('video', { src: H.safeUrl(u) + '#t=0.5', muted: true, preload: 'metadata', playsinline: true }) : h('img', { src: H.safeUrl(u) }), H.isVideo(u) ? h('span', { class: 'play' }, '\u25B6') : null, h('button', { type: 'button', title: 'Remove', onclick: (ev) => { ev.stopPropagation(); e.gallery.splice(i, 1); drawThumbs(); } }, 'x'))));
    };
    const needUser = () => st.user;
    const upload = (single, withVideo) => h('input', { type: 'file', accept: withVideo ? 'image/*,video/*' : 'image/*', multiple: !single, onchange: async (ev) => {
      const input = ev.target, files = [...input.files];
      msg.replaceChildren(h('span', { class: 'mute' }, 'Uploading ' + files.length + ' file' + (files.length > 1 ? 's' : '') + '...'));
      const failed = [];
      // each file on its own, so one bad file never blocks the rest
      for (const f of files) {
        try { const u = await H.uploadMedia(f); if (single) e.photo_url = u; else e.gallery.push(u); drawThumbs(); }
        catch (err) {
          const heic = /heic|heif/i.test((f.type || '') + (f.name || ''));
          failed.push(f.name + ' ' + (heic ? '(iPhone HEIC pictures cannot be read here, save or share it as JPG first)' : H.errText(err)));
        }
      }
      input.value = '';   // lets you pick the same file again
      msg.replaceChildren(...(failed.length ? [H.note('err', 'These were not added. ' + failed.join(' | '))] : [H.note('ok', 'Added. Press Save at the bottom to keep them.')]));
    } });

    // Fitness trainers (not the admin) only add photos and videos and pick their community.
    // Everything else on a trainer page is set by the Hun\u1ECDl\u00E1 team so the whole brand looks the same.
    const restricted = !!a.id && a.door === 'Fitness' && !opts.admin && H.role() !== 'admin';
    if (restricted) {
      const rsave = h('button', { class: 'btn', onclick: async () => {
        if (!e.community) return msg.replaceChildren(H.note('err', 'Please choose your community.'));
        rsave.disabled = true;
        const r = await H.sb.from('artisans').update({ photo_url: e.photo_url || null, gallery: e.gallery, community: e.community }).eq('id', a.id);
        rsave.disabled = false;
        if (r.error) return msg.replaceChildren(H.note('err', H.errText(r.error)));
        msg.replaceChildren(H.note('ok', 'Saved.'));
        await H.loadMe();
        if (opts.onSaved) opts.onSaved(a.id);
      } }, 'Save');
      box.append(
        h('h3', {}, 'My photos, videos and community'),
        h('p', { class: 'mute' }, 'The Hun\u1ECDl\u00E1 team looks after your name, services, prices and free hours, so the whole brand looks the same to clients. You add your photos and videos and choose your community.'),
        h('div', { class: 'commpick' }, h('h4', {}, 'Your community'), h('p', { class: 'mute' }, 'Pick the community you train people in. Your public classes and posts go there.'), commSel),
        h('h4', {}, 'Photos'), h('p', { class: 'mute' }, 'Profile photo'), upload(true),
        h('p', { class: 'mute' }, 'Pictures and videos of your work. Any phone video works, up to 50 MB each. mp4 or mov plays best. Tap a picture or video to see it big. Only post a client\u2019s before and after photos or videos with their agreement.'), upload(false, true), thumbs, msg,
        h('div', { class: 'row', style: 'margin-top:14px' }, rsave));
      drawThumbs();
      return box;
    }

    const svcBox = h('div', { class: 'svc' });
    function drawServices() {
      svcBox.replaceChildren();
      const list = H.state.catalog.filter((c) => c.door === e.door);
      const groups = {};
      list.forEach((c) => (groups[c.group_name] = groups[c.group_name] || []).push(c));
      Object.entries(groups).forEach(([g, items]) => {
        svcBox.append(h('h4', {}, g));
        items.forEach((c) => {
          const cb = h('input', { type: 'checkbox', checked: picked.has(c.id), onchange: () => (cb.checked ? picked.add(c.id) : picked.delete(c.id)) });
          svcBox.append(h('label', { class: 'tickrow' }, cb, h('span', {}, H.promo(c.name)), h('b', {}, H.money(H.shown(H.priceOf(c))))));
        });
      });
    }
    drawServices();

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const hourSel = (val, on, min) => { const s = h('select', { onchange: (ev) => on(parseInt(ev.target.value, 10)) }); for (let x = min; x <= 24; x++) s.append(h('option', { value: x, selected: x === val }, x === 24 ? 'midnight' : (x % 12 || 12) + (x < 12 ? ' am' : ' pm'))); return s; };
    const availBox = h('div', { class: 'avail' });
    dayNames.forEach((n, d) => {
      const on = h('input', { type: 'checkbox', checked: !!avail[d], onchange: (ev) => { avail[d] = ev.target.checked ? { s: 8, e: 20 } : null; drawA(); } });
      const row = h('div', { class: 'arow' });
      const drawA = () => {
        row.replaceChildren(h('label', { class: 'tickrow' }, on, h('span', {}, n)));
        if (avail[d]) row.append(hourSel(avail[d].s, (v) => (avail[d].s = v), 0), h('span', { class: 'mute' }, 'to'), hourSel(avail[d].e, (v) => (avail[d].e = v), 1));
      };
      drawA(); availBox.append(row);
    });

    const baseMapBox = h('div');
    H.pinMap(baseMapBox, (p) => { e.base_lat = p.lat; e.base_lng = p.lng; }, a.base_lat != null ? { lat: a.base_lat, lng: a.base_lng } : null);
    box.append(
      h('h3', {}, a.id ? 'Edit page' : 'Create your page'),
      H.field('Which door', doorSel, 'Fitness for trainers, Stylist for barbers and stylists.'),
      H.field('Your name or business name', inp('display_name')),
      H.field('Short line about you', inp('tagline', 'Example, Certified personal trainer, 5 years')),
      H.field('About you', area('bio', 'Tell clients about your experience and training.', 6)),
      h('div', { class: 'two' }, H.field('Years of experience', inp('years', '', 'number')), H.field('Areas you cover', inp('areas', 'Example, Lagos Mainland'))),
      H.field('Specialties, separated by commas', h('input', { value: e.specialties.join(', '), oninput: (ev) => (e.specialties = ev.target.value.split(',').map((x) => x.trim()).filter(Boolean)) })),
      H.field('Certification', inp('certification', 'Name of your certificate, for example NASM CPT'), 'Trainers must be certified. The Hun\u1ECDl\u00E1 team checks it and adds the Verified tick.'),
      H.field('WhatsApp number', h('input', { value: e.whatsapp, placeholder: '08012345678', inputmode: 'tel', oninput: (ev) => (e.whatsapp = ev.target.value) }), 'Clients see it only after they book and pay.'),
      h('div', { class: 'commpick' }, h('h4', {}, 'Your community (fitness trainers)'), h('p', { class: 'mute' }, 'Pick the community you train people in. Your public classes and posts go there, and clients can find you.'), commSel),
      h('h4', {}, 'Services you offer'), svcBox,
      h('h4', {}, 'Your free hours (Lagos time)'), h('p', { class: 'mute' }, 'Clients can only book inside these hours. Once an hour is booked, nobody else can take it.'), availBox,
      h('h4', {}, 'Your social media'), h('p', { class: 'mute' }, 'Add any you use. A link or just your handle is fine. Clients can follow you from your page.'),
      ...H.SOCIALS.map(([k, name]) => H.field(name, h('input', { value: (e.socials || {})[k] || '', placeholder: name === 'X' ? '@yourhandle' : '@yourhandle or link', oninput: (ev) => { e.socials = { ...(e.socials || {}), [k]: ev.target.value }; } }))),
      h('h4', {}, 'Where are you based?'), h('p', { class: 'mute' }, 'Tap the map to drop a pin where you usually start from. Clients see this area on your page when they book a home visit.'), baseMapBox,
      h('h4', {}, 'Photos'), h('p', { class: 'mute' }, 'Profile photo'), upload(true), h('p', { class: 'mute' }, 'Pictures and videos of your work. Any phone video works, up to 50 MB each. mp4 or mov plays best. Tap a picture or video to see it big. Only post a client\u2019s before and after photos or videos with their agreement.'), upload(false, true), thumbs, msg);
    drawThumbs();

    if (opts.admin) {
      const stSel = h('select', { onchange: (ev) => (e.status = ev.target.value) }, ...['pending', 'approved', 'paused', 'rejected'].map((s) => h('option', { value: s, selected: s === e.status }, s)));
      const ver = h('input', { type: 'checkbox', checked: !!e.verified, onchange: (ev) => (e.verified = ev.target.checked) });
      box.append(h('h4', {}, 'Team only'), H.field('Status', stSel), h('label', { class: 'tickrow' }, ver, h('span', {}, 'Verified (certificate and ID seen)')));
    }

    const save = h('button', { class: 'btn', onclick: async () => {
      msg.replaceChildren();
      if (!(e.display_name || '').trim()) return msg.append(H.note('err', 'Please add your name.'));
      if (e.door === 'Fitness' && !(e.certification || '').trim()) return msg.append(H.note('err', 'Fitness trainers must add a certification.'));
      if (e.door === 'Fitness' && !e.community) return msg.append(H.note('err', 'Please choose your community, so clients can find your classes.'));
      save.disabled = true;
      const row = { display_name: e.display_name.trim(), door: e.door, community: e.door === 'Fitness' ? (e.community || null) : null, tagline: e.tagline || '', bio: e.bio || '', years: +e.years || 0, areas: e.areas || '', specialties: e.specialties, certification: e.certification || '', photo_url: e.photo_url || null, gallery: e.gallery, base_lat: e.base_lat ?? null, base_lng: e.base_lng ?? null, socials: H.fixSocials(e.socials) };
      if (opts.admin) { row.status = e.status || 'approved'; row.verified = !!e.verified; }
      let id = a.id;
      try {
        if (id) { const r = await H.sb.from('artisans').update(row).eq('id', id); if (r.error) throw r.error; }
        else {
          row.created_by = st.user.id;
          const ownerId = typeof opts.ownerId === 'function' ? opts.ownerId() : opts.ownerId;
          row.user_id = opts.admin ? ownerId || null : st.user.id;
          const r = await H.sb.from('artisans').insert(row).select('id').single();
          if (r.error) throw r.error; id = r.data.id;
        }
        const c = await H.sb.from('artisan_contacts').upsert({ artisan_id: id, whatsapp: e.whatsapp || '' }); if (c.error) throw c.error;
        const d1 = await H.sb.from('services').delete().eq('artisan_id', id); if (d1.error) throw d1.error;
        if (picked.size) { const r2 = await H.sb.from('services').insert([...picked].map((cid) => ({ artisan_id: id, catalog_id: cid }))); if (r2.error) throw r2.error; }
        const d2 = await H.sb.from('availability').delete().eq('artisan_id', id); if (d2.error) throw d2.error;
        const rows = Object.entries(avail).filter(([, v]) => v && v.e > v.s).map(([wd, v]) => ({ artisan_id: id, weekday: +wd, start_hour: v.s, end_hour: v.e }));
        if (rows.length) { const r3 = await H.sb.from('availability').insert(rows); if (r3.error) throw r3.error; }
        msg.append(H.note('ok', opts.admin || a.status === 'approved' ? 'Saved.' : 'Saved. The Hun\u1ECDl\u00E1 team will check your page and approve it.'));
        await H.loadMe();
        if (opts.onSaved) opts.onSaved(id);
      } catch (err) { msg.append(H.note('err', H.errText(err))); }
      save.disabled = false;
    } }, 'Save');
    box.append(h('div', { class: 'row', style: 'margin-top:14px' }, save, opts.onCancel ? h('button', { class: 'btn ghost', onclick: opts.onCancel }, 'Cancel') : null), msg);
    return box;
  };
})();
