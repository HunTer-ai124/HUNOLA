/* HUNOLA app. Plain JavaScript, no build step. Each page is one small function. */
const $ = (s, r = document) => r.querySelector(s);

// h() makes a page element safely. Text is never read as code.
function h(tag, a = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (['value', 'checked', 'selected', 'disabled'].includes(k)) e[k] = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}

const naira = n => '\u20A6' + Number(n || 0).toLocaleString('en-NG');
const CATS = ['Barber and stylist', 'Fitness trainer', 'Meal plans'];
const CAT_INFO = {
  'Barber and stylist': ['Barber and stylist', 'Cuts, fades, tints, locs, braids and more at your home.', 'Available now'],
  'Fitness trainer': ['Fitness training', 'One to one personal training at your home, with a NASM certified trainer.', 'Starts January 2027'],
  'Meal plans': ['Meal plans', 'Healthy meals planned and cooked around your goals.', 'Coming soon']
};
const COMING = [
  ['Plumbing', 'Leak repair, pipe installation, water heaters and pumping machines.'],
  ['Electrical', 'House wiring, fault finding, sockets, switches and inverter connection.'],
  ['Carpentry', 'Furniture making and repair, doors, frames, wardrobes and cabinets.']
];
const TRANSPORT = 10000; // transport fare, added once per visit
const TIMES = ['8:00 am', '9:00 am', '10:00 am', '11:00 am', '12:00 pm', '1:00 pm', '2:00 pm', '3:00 pm', '4:00 pm', '5:00 pm', '6:00 pm', '7:00 pm'];
const LAGOS = [6.5244, 3.3792];

const C = window.HUNOLA || {};
const needSetup = !C.SUPABASE_URL || C.SUPABASE_URL.includes('PASTE') || !C.SUPABASE_ANON_KEY || C.SUPABASE_ANON_KEY.includes('PASTE');
const startedAsRecovery = location.hash.includes('type=recovery'); // opened from a password reset email
const sb = needSetup ? null : supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
const view = $('#view');
const state = { user: null, me: null, afterLogin: null };

// turns Supabase error messages into plain words
function authMsg(e) {
  const m = String(e.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Wrong email or password. If you have not made an account yet, press Create account.';
  if (m.includes('not confirmed')) return 'Please confirm your email first. Check your inbox and your spam folder.';
  if (m.includes('already')) return 'This email already has an account. Press Log in, or use Forgot password.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries or emails for now. Please wait a while and try again.';
  if (m.includes('sending') && m.includes('email')) return 'The email could not be sent. Please tell the Hun\u1ECDl\u00E1 team.';
  if (m.includes('password')) return 'That password is not accepted. Use at least 8 characters.';
  return 'Something went wrong. ' + (e.message || '');
}
const note = (kind, text) => h('div', { class: 'msg ' + kind }, text);
const go = path => { location.hash = path; };

/* ---------- background slides ---------- */
// Photos live in site/images/slides named slide1.jpg, slide2.jpg and so on (up to 12). Missing ones are skipped.
function startSlides() {
  const bg = $('#bg');
  const total = 12;
  const found = [];
  let loaded = 0;
  const finish = () => {
    const urls = found.filter(Boolean);
    if (!urls.length) {
      ['linear-gradient(135deg,#1F3864,#2f5aa3)', 'linear-gradient(135deg,#2a1f4a,#1F3864)'].forEach((g, i) => bg.append(h('div', { class: 'slide' + (i === 0 ? ' on' : ''), style: 'background-image:' + g })));
    } else {
      urls.forEach((u, i) => bg.append(h('div', { class: 'slide' + (i === 0 ? ' on' : '') },
        h('div', { class: 'blur', style: 'background-image:url("' + u + '")' }), h('img', { class: 'fg', src: u, alt: '' }))));
    }
    const slides = [...bg.querySelectorAll('.slide')];
    let i = 0;
    if (slides.length > 1) setInterval(() => { slides[i].classList.remove('on'); i = (i + 1) % slides.length; slides[i].classList.add('on'); }, 6000);
  };
  for (let n = 1; n <= total; n++) {
    const u = 'images/slides/slide' + n + '.jpg';
    const im = new Image();
    im.onload = () => { found[n - 1] = u; if (++loaded === total) finish(); };
    im.onerror = () => { if (++loaded === total) finish(); };
    im.src = u;
  }
}

/* ---------- top menu ---------- */
function drawNav() {
  const n = $('#nav');
  n.replaceChildren(h('a', { href: '#/browse' }, 'Find a provider'));
  if (!state.user) {
    n.append(h('a', { href: '#/join' }, 'Join as a provider'), h('a', { href: '#/login' }, 'Log in'), h('a', { class: 'cta', href: '#/signup' }, 'Create account'));
  } else {
    n.append(h('a', { href: '#/me' }, 'My account'));
    if (state.me && state.me.role === 'admin') n.append(h('a', { href: '#/admin' }, 'Admin'));
    n.append(h('button', { onclick: async () => { await sb.auth.signOut(); go('#/'); } }, 'Log out'));
  }
}

/* ---------- loading the signed in person ---------- */
async function loadMe() {
  const { data } = await sb.auth.getSession();
  state.user = data.session ? data.session.user : null;
  state.me = null;
  if (state.user) {
    const r = await sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
    state.me = r.data;
  }
}

/* ---------- price list helpers ---------- */
async function getCatalog(cat) {
  let q = sb.from('catalog').select('*').eq('active', true).order('sort');
  if (cat) q = q.eq('category', cat);
  const r = await q;
  return r.data || [];
}
// groups a list of catalog items by group_name, in sort order
function groupItems(items) {
  const groups = [];
  [...items].sort((a, b) => a.sort - b.sort).forEach(i => {
    let g = groups.find(x => x.name === i.group_name);
    if (!g) { g = { name: i.group_name, items: [] }; groups.push(g); }
    g.items.push(i);
  });
  return groups;
}
const offered = a => (a.services || []).map(s => s.catalog).filter(Boolean);

/* ---------- router ---------- */
async function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const page = parts[0] || 'home';
  const arg = decodeURIComponent(parts.slice(1).join('/') || '');
  view.replaceChildren();
  window.scrollTo(0, 0);
  if (needSetup) { view.append(h('div', { class: 'glass form' }, h('h3', {}, 'One more step'), h('p', {}, 'Open the file config.js and paste your two Supabase values. The setup guide shows where to find them.'))); return; }
  const pages = { home, browse, pro, login, signup, join, me, admin, forgot, reset };
  try { await (pages[page] || home)(arg); }
  catch (e) { view.append(note('err', 'Something went wrong. Please refresh the page and try again.')); console.error(e); }
  drawNav();
}

/* ---------- avatars ---------- */
const avatar = a => a.photo_url ? h('img', { class: 'pic', src: a.photo_url, alt: a.display_name }) : h('div', { class: 'pic' }, (a.display_name || '?').slice(0, 1).toUpperCase());

/* ---------- home ---------- */
async function home() {
  const catalog = await getCatalog('Barber and stylist');
  const contact = h('input', { placeholder: 'Your phone number or email' });
  const interest = h('select', {}, [...COMING.map(c => c[0]), 'Meal plans', 'Something else'].map(x => h('option', {}, x)));
  const out = h('div');
  const btn = h('button', { class: 'btn', onclick: async () => {
    out.replaceChildren();
    if (contact.value.trim().length < 5) return out.append(note('err', 'Please enter a phone number or email.'));
    btn.disabled = true;
    const r = await sb.from('waitlist').insert({ contact: contact.value.trim(), interest: interest.value });
    btn.disabled = false;
    if (r.error) return out.append(note('err', 'Could not save. Please try again.'));
    contact.value = '';
    out.append(note('ok', 'Thank you. We will tell you first when it opens.'));
  } }, 'Tell me when it opens');
  const faq = [
    ['Where do you work?', 'Home service only. We start on the Lagos mainland, and the provider comes to you.'],
    ['What is the transport fare?', 'A transport fare of ' + naira(TRANSPORT) + ' is added once per visit.'],
    ['How do I pay?', 'The price list and your total are on the page before you book. Payment is agreed with your provider on WhatsApp.'],
    ['When can you come?', 'After you send your booking, you agree the day and time with the provider on WhatsApp.'],
    ['Can I join as a provider?', 'Yes. Open the Join as a provider link, create your page, and our team checks it before it shows to the public.']
  ];
  view.append(
    h('section', { class: 'hero' },
      h('div', { class: 'mute' }, 'Lagos home services'),
      h('h1', {}, 'Trusted help, at your door.'),
      h('p', {}, 'Barbers, fitness trainers and skilled providers who come to you. See the price first, drop your location pin, then book on WhatsApp.'),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/browse' }, 'See prices and book'), h('a', { class: 'btn ghost', href: '#/browse' }, 'Find a provider')),
      h('div', { class: 'row', style: 'margin-top:16px' }, ['Home service only', 'Lagos mainland to start', 'Providers approved before they appear'].map(t => h('span', { class: 'tag' }, t)))),
    h('h2', {}, 'Four simple steps'),
    h('div', { class: 'grid' },
      [['1', 'Pick your services', 'Choose what you want from the price list. The total updates as you tick.'],
       ['2', 'Drop your pin', 'Tap the map or share your location, so the provider can find your door.'],
       ['3', 'Book on WhatsApp', 'One tap sends your services, total and map pin to the provider.'],
       ['4', 'We come to you', 'Agree the day and time, and the provider drives to your location.']]
        .map(s => h('div', { class: 'glass card' }, h('div', { class: 'num' }, s[0]), h('h3', {}, s[1]), h('div', { class: 'mute' }, s[2])))),
    h('h2', {}, 'What we offer'),
    h('div', { class: 'mute', style: 'margin:-6px 4px 12px' }, 'Every service is home service. The provider comes to you.'),
    h('div', { class: 'grid' },
      CATS.map(c => h('a', { class: 'glass card', href: '#/browse/' + encodeURIComponent(c) }, h('span', { class: 'tag' + (c === 'Barber and stylist' ? ' ok' : '') }, CAT_INFO[c][2]), h('h3', {}, CAT_INFO[c][0]), h('div', { class: 'mute' }, CAT_INFO[c][1]))),
      COMING.map(c => h('div', { class: 'glass card soon' }, h('span', { class: 'tag' }, 'Coming soon'), h('h3', {}, c[0]), h('div', { class: 'mute' }, c[1]))),
      h('a', { class: 'glass card', href: '#/join' }, h('span', { class: 'tag ok' }, 'Open to providers'), h('h3', {}, 'Have a skill?'), h('div', { class: 'mute' }, 'Create your page, add your services and get requests from clients near you.'), h('p', {}, 'Join as a provider \u2192'))),
    h('h2', {}, 'Prices'),
    h('div', { class: 'glass card' },
      h('div', { class: 'mute' }, 'Barber and stylist. These prices are the same for every provider. A transport fare of ' + naira(TRANSPORT) + ' is added once per visit.'),
      groupItems(catalog).map(g => h('div', {}, h('h3', { style: 'margin-top:14px' }, g.name), g.items.map(i => h('div', { class: 'svc' }, h('div', {}, i.name), h('div', {}, naira(i.price)))))),
      !catalog.length && h('div', { class: 'mute' }, 'Prices are being loaded.'),
      h('div', { class: 'mute', style: 'margin-top:12px' }, 'Fitness training prices will be announced before it starts in January 2027.'),
      h('p', {}, h('a', { class: 'btn', href: '#/browse' }, 'Pick a provider and book'))),
    h('h2', {}, 'Why book here'),
    h('div', { class: 'grid' },
      [['See the price first', 'The price list and the total are on the page before you book. No surprise charges.'],
       ['We find your door', 'Your map pin goes straight to the provider, so there is no wrong turn and no long phone call.'],
       ['Approved providers', 'New providers are checked by our team before their page shows to the public.']]
        .map(s => h('div', { class: 'glass card' }, h('h3', {}, s[0]), h('div', { class: 'mute' }, s[1])))),
    h('h2', {}, 'Good to know'),
    h('div', { class: 'stack' }, faq.map(f => h('details', { class: 'glass card' }, h('summary', {}, f[0]), h('p', { class: 'mute', style: 'margin:10px 0 0' }, f[1])))),
    h('h2', {}, 'More coming'),
    h('div', { class: 'glass card' }, h('h3', {}, 'Spotted a problem at home?'),
      h('p', { class: 'mute', style: 'margin:0 0 12px' }, 'Our providers are already in your home. If they notice a leak, a faulty socket or a broken door, they will tell you, and we will send a trusted fixer. Tell us what you want first.'),
      contact, h('label', {}, 'What are you waiting for?'), interest, h('div', { style: 'margin-top:12px' }, btn), out));
}

/* ---------- browse providers ---------- */
async function browse(cat) {
  const r = await sb.from('artisans').select('*, services(catalog_id, catalog(*))').eq('status', 'approved').order('created_at');
  const list = (r.data || []).filter(a => !cat || a.category === cat);
  view.append(h('h2', {}, 'Find a provider'),
    h('div', { class: 'chips' }, [['', 'All'], ...CATS.map(c => [c, CAT_INFO[c][0]])].map(c => h('button', { class: (cat || '') === c[0] ? 'on' : '', onclick: () => go('#/browse' + (c[0] ? '/' + encodeURIComponent(c[0]) : '')) }, c[1]))));
  if (!list.length) return view.append(h('div', { class: 'glass empty' }, cat && cat !== 'Barber and stylist' ? (CAT_INFO[cat] ? CAT_INFO[cat][2] : 'Coming soon') + '. Providers will appear here.' : 'No providers here yet. We are adding people every week.'));
  view.append(h('div', { class: 'grid' }, list.map(a => h('div', { class: 'glass pro', onclick: () => go('#/pro/' + a.id) }, avatar(a),
    h('div', { class: 'info' }, h('h3', {}, a.display_name), h('div', { class: 'mute' }, a.tagline || ''),
      h('div', {}, h('span', { class: 'tag' }, a.category), a.verified && h('span', { class: 'tag ok' }, 'Verified by Hun\u1ECDl\u00E1')),
      h('div', { class: 'mute' }, a.years ? a.years + ' years experience' : ''))))));
}

/* ---------- one provider, price list, map and booking ---------- */
async function pro(id) {
  const r = await sb.from('artisans').select('*, services(catalog_id, catalog(*))').eq('id', id).maybeSingle();
  const a = r.data;
  if (!a) return view.append(h('div', { class: 'glass empty' }, 'We could not find this profile.'), h('p', {}, h('a', { class: 'btn ghost', href: '#/browse' }, 'Back to all providers')));
  const items = offered(a);
  const left = h('div', { class: 'glass card stack' }, avatar(a), h('h2', { style: 'margin:6px 0' }, a.display_name),
    h('div', {}, h('span', { class: 'tag' }, a.category), a.verified && h('span', { class: 'tag ok' }, 'Verified by Hun\u1ECDl\u00E1')),
    a.tagline && h('div', { class: 'mute' }, a.tagline), a.bio && h('p', {}, a.bio),
    (a.specialties || []).length ? h('div', {}, h('h3', {}, 'Specialties'), a.specialties.map(s => h('span', { class: 'tag' }, s))) : null,
    a.areas && h('div', { class: 'mute' }, 'Area. ' + a.areas), a.hours && h('div', { class: 'mute' }, 'Hours. ' + a.hours),
    (a.gallery || []).length ? h('div', {}, h('h3', {}, 'Our work'), h('div', { class: 'gal' }, a.gallery.map(u => h('img', { src: u, alt: 'Work by ' + a.display_name })))) : null);
  const bx = bookingBox(a, items);
  view.append(h('p', {}, h('a', { href: '#/browse' }, '\u2039 All providers')), h('div', { class: 'two' }, left, bx));
  if (bx.initMap) bx.initMap();
}

function bookingBox(a, items) {
  const box = h('div', { class: 'glass card', style: 'align-self:start' });
  if (!items.length) {
    box.append(h('h3', {}, 'Book ' + a.display_name), h('p', { class: 'mute' }, (CAT_INFO[a.category] ? CAT_INFO[a.category][2] : 'Coming soon') + '. The price list for this service will be announced soon.'));
    return box;
  }
  if (!state.user) {
    state.afterLogin = '#/pro/' + a.id;
    box.append(h('h3', {}, 'Book ' + a.display_name), h('p', { class: 'mute' }, 'Create a free member account first. Then you can pick your services, drop your pin and book.'),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/signup' }, 'Create account'), h('a', { class: 'btn ghost', href: '#/login' }, 'Log in')));
    return box;
  }
  const today = new Date().toISOString().slice(0, 10);
  const picked = new Set();
  const totalBox = h('div');
  const drawTotal = () => {
    const chosen = items.filter(i => picked.has(i.id));
    const sub = chosen.reduce((t, i) => t + i.price, 0);
    totalBox.replaceChildren(
      !chosen.length ? h('div', { class: 'mute' }, 'Nothing ticked yet.') : chosen.map(i => h('div', { class: 'svc' }, h('div', {}, i.name), h('div', {}, naira(i.price)))),
      h('div', { class: 'svc' }, h('div', {}, 'Services'), h('div', {}, naira(sub))),
      h('div', { class: 'svc' }, h('div', {}, 'Transport fare'), h('div', {}, naira(TRANSPORT))),
      h('div', { class: 'svc' }, h('strong', {}, 'Total'), h('strong', {}, naira(sub + TRANSPORT))));
    return { chosen, sub };
  };
  const list = h('div', {}, groupItems(items).map(g => h('div', {}, h('h3', { style: 'margin-top:14px' }, g.name),
    g.items.map(i => h('label', { class: 'svc', style: 'margin:0;color:inherit;font-size:16px;cursor:pointer' },
      h('span', { style: 'display:flex;gap:10px;align-items:center' }, h('input', { type: 'checkbox', onchange: ev => { ev.target.checked ? picked.add(i.id) : picked.delete(i.id); drawTotal(); } }), i.name),
      h('span', {}, naira(i.price)))))));
  drawTotal();

  /* map pin */
  let pin = null, map = null, marker = null;
  const mapDiv = h('div', { id: 'map', style: 'height:260px;border-radius:12px;margin-top:6px' });
  const pinNote = h('div', { class: 'mute', style: 'margin-top:6px' }, 'No pin yet. Tap the map where you want the visit.');
  const setPin = (lat, lng) => {
    pin = { lat, lng };
    if (marker) marker.setLatLng([lat, lng]); else marker = L.marker([lat, lng]).addTo(map);
    pinNote.textContent = 'Pin dropped. Your provider gets a map link to this spot.';
  };
  box.initMap = () => {
    if (typeof L === 'undefined') { mapDiv.replaceChildren(h('div', { class: 'empty' }, 'The map could not load. Check your internet and refresh.')); return; }
    map = L.map(mapDiv).setView(LAGOS, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    map.on('click', ev => setPin(ev.latlng.lat, ev.latlng.lng));
    setTimeout(() => map.invalidateSize(), 200);
  };
  const locate = h('button', { class: 'btn ghost sm', style: 'margin-top:8px', onclick: () => {
    if (!navigator.geolocation || !map) return pinNote.replaceChildren('Your phone did not share its location. Tap the map instead.');
    navigator.geolocation.getCurrentPosition(p => { setPin(p.coords.latitude, p.coords.longitude); map.setView([p.coords.latitude, p.coords.longitude], 16); },
      () => { pinNote.textContent = 'We could not get your location. Tap the map instead.'; });
  } }, 'Use my current location');

  const f = {
    area: h('input', { placeholder: 'For example, Ojuelegba, Surulere' }),
    date: h('input', { type: 'date', min: today }),
    time: h('select', {}, h('option', { value: '' }, 'We will agree on WhatsApp'), TIMES.map(t => h('option', {}, t))),
    name: h('input', { value: (state.me && state.me.full_name) || '', autocomplete: 'name' }),
    phone: h('input', { value: (state.me && state.me.phone) || '', inputmode: 'tel', autocomplete: 'tel' }),
    notes: h('textarea', { placeholder: 'Anything we should know' })
  };
  const out = h('div');
  const send = h('button', { class: 'btn', style: 'margin-top:14px;width:100%' }, 'Send my booking');
  send.onclick = async () => {
    out.replaceChildren();
    const err = m => out.append(note('err', m));
    const { chosen, sub } = drawTotal();
    if (!chosen.length) return err('Tick at least one service.');
    if (!pin) return err('Please tap the map to drop your pin.');
    if (f.area.value.trim().length < 2) return err('Please type your street or area.');
    if (f.date.value && f.date.value < today) return err('That date is in the past.');
    if (f.name.value.trim().length < 2) return err('Please enter your name.');
    if (f.phone.value.replace(/\D/g, '').length < 10) return err('Please enter a valid phone number.');
    send.disabled = true;
    const row = {
      member_id: state.user.id, artisan_id: a.id, artisan_name: a.display_name,
      service_name: chosen.map(i => i.name).join(', ').slice(0, 300), items: chosen.map(i => ({ name: i.name, price: i.price })),
      price: sub, transport: TRANSPORT, total: sub + TRANSPORT, lat: pin.lat, lng: pin.lng,
      booking_date: f.date.value || null, booking_time: f.time.value || null,
      customer_name: f.name.value.trim(), customer_phone: f.phone.value.trim(), area: f.area.value.trim(), notes: f.notes.value.trim()
    };
    const r = await sb.from('bookings').insert(row);
    if (r.error) { send.disabled = false; return err('Could not send your booking. Please try again.'); }
    const c = await sb.from('artisan_contacts').select('whatsapp').eq('artisan_id', a.id).maybeSingle();
    const link = c.data ? whatsappLink(c.data.whatsapp, a.display_name, row) : null;
    box.replaceChildren(h('h3', {}, 'Booking saved'),
      note('ok', 'Your request is saved. ' + (link ? 'Now tap the green button so ' + a.display_name + ' gets it on WhatsApp and agrees the day and time with you.' : 'The Hun\u1ECDl\u00E1 team will contact you to confirm the day and time.')),
      link ? h('p', {}, h('a', { class: 'btn', style: 'background:#25D366', href: link, target: '_blank', rel: 'noopener' }, 'Send on WhatsApp')) : null,
      h('p', {}, h('a', { class: 'btn ghost', href: '#/me' }, 'See my bookings')));
  };
  box.append(h('h3', { style: 'margin-top:0' }, 'Book ' + a.display_name),
    h('div', { class: 'mute' }, 'Prices are for the service. A transport fare of ' + naira(TRANSPORT) + ' is added once per visit.'),
    h('h3', { style: 'margin-top:16px' }, '1. Tick what you want'), list,
    h('h3', { style: 'margin-top:16px' }, '2. Your total'), totalBox,
    h('h3', { style: 'margin-top:16px' }, '3. Drop your location pin'), h('div', { class: 'mute' }, 'Tap the map where you want the visit. The provider gets a map link that guides them to you.'),
    h('label', {}, 'Your street or area'), f.area, mapDiv, pinNote, locate,
    h('h3', { style: 'margin-top:16px' }, '4. Your details'),
    h('label', {}, 'Your name'), f.name, h('label', {}, 'Phone'), f.phone,
    h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:130px' }, h('label', {}, 'Preferred day, optional'), f.date), h('div', { style: 'flex:1;min-width:130px' }, h('label', {}, 'Preferred time, optional'), f.time)),
    h('label', {}, 'Notes'), f.notes,
    h('p', { class: 'mute' }, 'Tick at least one service and drop your pin to book. Payment is agreed with ' + a.display_name + ' on WhatsApp.'), send, out);
  return box;
}

function mapLink(b) { return b.lat != null ? 'https://www.google.com/maps?q=' + b.lat + ',' + b.lng : null; }
function whatsappLink(number, name, b) {
  const digits = String(number).replace(/\D/g, '');
  const lines = ['Hello ' + name + ', I would like to book home service.', ''];
  (b.items || []).forEach(i => lines.push(i.name + ' ' + naira(i.price)));
  lines.push('Transport fare ' + naira(b.transport), 'Total ' + naira(b.total), '', 'My area ' + b.area, 'Map pin ' + mapLink(b));
  if (b.booking_date) lines.push('Preferred day ' + b.booking_date + (b.booking_time ? ' at ' + b.booking_time : ''));
  lines.push('', 'Please confirm the day and time.');
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(lines.join('\n'));
}

/* ---------- sign up, log in, join as provider ---------- */
function authForm(mode, role) {
  const out = h('div');
  const f = {
    name: h('input', { autocomplete: 'name' }), phone: h('input', { inputmode: 'tel', autocomplete: 'tel' }),
    email: h('input', { type: 'email', autocomplete: 'email' }),
    pass: h('input', { type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password' })
  };
  const btn = h('button', { class: 'btn', style: 'width:100%;margin-top:16px' }, mode === 'login' ? 'Log in' : 'Create account');
  btn.onclick = async () => {
    out.replaceChildren();
    const err = m => out.append(note('err', m));
    if (!f.email.value.includes('@')) return err('Please enter a valid email.');
    if (f.pass.value.length < 8) return err('Your password needs at least 8 characters.');
    if (mode !== 'login' && f.name.value.trim().length < 2) return err('Please enter your name.');
    if (mode !== 'login' && f.phone.value.replace(/\D/g, '').length < 10) return err('Please enter a valid phone number.');
    btn.disabled = true;
    let r;
    if (mode === 'login') r = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pass.value });
    else r = await sb.auth.signUp({ email: f.email.value.trim(), password: f.pass.value, options: { data: { full_name: f.name.value.trim(), phone: f.phone.value.trim(), role } } });
    btn.disabled = false;
    if (r.error) return err(authMsg(r.error));
    if (!r.data.session) return out.append(note('ok', 'Almost done. Check your email and tap the link to confirm, then log in.'));
    await loadMe();
    const next = state.afterLogin; state.afterLogin = null;
    go(next || '#/me'); route();
  };
  return h('div', { class: 'glass form' },
    h('h3', {}, mode === 'login' ? 'Welcome back' : role === 'artisan' ? 'Join Hun\u1ECDl\u00E1 as a provider' : 'Create your free member account'),
    mode !== 'login' && h('div', {}, h('label', {}, 'Full name'), f.name, h('label', {}, 'Phone number'), f.phone),
    h('label', {}, 'Email'), f.email, h('label', {}, 'Password'), f.pass, btn, out,
    mode === 'login' ? h('div', {}, h('p', { class: 'mute', style: 'margin-bottom:4px' }, h('a', { href: '#/forgot' }, 'Forgot your password?')), h('p', { class: 'mute', style: 'margin-top:4px' }, 'New here? ', h('a', { href: '#/signup' }, 'Create an account'))) : h('p', { class: 'mute' }, 'Already have an account? ', h('a', { href: '#/login' }, 'Log in')));
}
/* ---------- forgot, reset and change password ---------- */
async function forgot() {
  const email = h('input', { type: 'email', autocomplete: 'email' });
  const out = h('div');
  const btn = h('button', { class: 'btn', style: 'width:100%;margin-top:16px', onclick: async () => {
    out.replaceChildren();
    if (!email.value.includes('@')) return out.append(note('err', 'Please enter your email.'));
    btn.disabled = true;
    const r = await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + '/' });
    btn.disabled = false;
    if (r.error) return out.append(note('err', authMsg(r.error)));
    out.append(note('ok', 'If that email has an account, a reset link is on its way. Check your spam folder too. If nothing comes in a few minutes, ask the Hun\u1ECDl\u00E1 team to help.'));
  } }, 'Send reset link');
  view.append(h('div', { class: 'glass form' }, h('h3', {}, 'Forgot your password?'), h('p', { class: 'mute' }, 'Type your email and we will send you a link to choose a new one.'), h('label', {}, 'Email'), email, btn, out, h('p', { class: 'mute' }, h('a', { href: '#/login' }, 'Back to log in'))));
}
function passwordCard(title, onDone) {
  const p1 = h('input', { type: 'password', autocomplete: 'new-password' }), p2 = h('input', { type: 'password', autocomplete: 'new-password' });
  const out = h('div');
  const btn = h('button', { class: 'btn', style: 'margin-top:14px', onclick: async () => {
    out.replaceChildren();
    if (p1.value.length < 8) return out.append(note('err', 'Your password needs at least 8 characters.'));
    if (p1.value !== p2.value) return out.append(note('err', 'The two passwords do not match.'));
    btn.disabled = true;
    const r = await sb.auth.updateUser({ password: p1.value });
    btn.disabled = false;
    if (r.error) return out.append(note('err', authMsg(r.error)));
    p1.value = ''; p2.value = '';
    out.append(note('ok', 'Your password is changed.'));
    if (onDone) setTimeout(onDone, 900);
  } }, 'Save new password');
  return h('div', { class: 'glass card', style: 'margin-top:24px;max-width:440px' }, h('h3', {}, title), h('label', {}, 'New password'), p1, h('label', {}, 'Type it again'), p2, btn, out);
}
async function reset() {
  if (!state.user) return view.append(h('div', { class: 'glass form' }, h('h3', {}, 'This link has expired'), h('p', { class: 'mute' }, 'Ask for a new reset link.'), h('a', { class: 'btn', href: '#/forgot' }, 'Send a new link')));
  view.append(passwordCard('Choose a new password', () => go('#/me')));
}
async function login() { if (state.user) return go('#/me'); view.append(authForm('login')); }
async function signup() { if (state.user) return go('#/me'); view.append(authForm('signup', 'member')); }
async function join() {
  if (state.user) return go('#/me');
  view.append(h('div', { class: 'glass form', style: 'margin-bottom:0' }, h('h3', {}, 'Have a skill? Get requests from clients near you.'),
    h('p', { class: 'mute', style: 'margin:0' }, 'Create your account, then build your page with your photo and the services you offer. Prices are the Hun\u1ECDl\u00E1 standard prices. We check every page before it goes live.')), authForm('signup', 'artisan'));
}

/* ---------- photos ---------- */
function shrink(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const r = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = im.width * r; c.height = im.height * r;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('image')); }, 'image/jpeg', 0.82);
    };
    im.onerror = () => rej(new Error('image'));
    im.src = u;
  });
}
async function uploadPhoto(file) {
  const blob = await shrink(file);
  const path = state.user.id + '/' + Date.now() + Math.random().toString(36).slice(2, 6) + '.jpg';
  const r = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
  if (r.error) throw r.error;
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

/* ---------- profile editor, used by providers and by admin ---------- */
async function editor(a, opts) {
  const catalogAll = await getCatalog();
  const e = { ...a, gallery: [...(a.gallery || [])], specialties: [...(a.specialties || [])], picked: new Set((a.services || []).map(s => s.catalog_id)), whatsapp: '' };
  if (a.id) { const c = await sb.from('artisan_contacts').select('whatsapp').eq('artisan_id', a.id).maybeSingle(); e.whatsapp = c.data ? c.data.whatsapp : ''; }
  const msg = h('div');
  const text = (label, key, tag = 'input', extra = {}) => { const el = h(tag, { value: e[key] || '', ...extra }); el.oninput = () => { e[key] = el.value; }; return h('div', {}, h('label', {}, label), el); };
  const svBox = h('div');
  const drawSv = () => {
    const items = catalogAll.filter(i => i.category === e.category);
    svBox.replaceChildren(items.length
      ? h('div', {}, h('div', { class: 'mute' }, 'Tick the services you offer. Prices are fixed by Hun\u1ECDl\u00E1, so every provider charges the same.'), groupItems(items).map(g => h('div', {}, h('h3', { style: 'margin-top:12px' }, g.name),
        g.items.map(i => h('label', { class: 'svc', style: 'margin:0;color:inherit;font-size:15px;cursor:pointer' },
          h('span', { style: 'display:flex;gap:10px;align-items:center' }, h('input', { type: 'checkbox', checked: e.picked.has(i.id), onchange: ev => { ev.target.checked ? e.picked.add(i.id) : e.picked.delete(i.id); } }), i.name), h('span', {}, naira(i.price)))))))
      : h('div', { class: 'mute' }, 'The fixed prices for ' + (CAT_INFO[e.category] ? CAT_INFO[e.category][0] : e.category) + ' have not been announced yet. You will be added when they are.'));
  };
  const cat = h('select', { onchange: ev => { e.category = ev.target.value; e.picked = new Set(); drawSv(); } }, CATS.map(c => h('option', { selected: c === e.category }, c)));
  const spec = h('input', { value: e.specialties.join(', '), placeholder: 'Sharp fades, Braids, Line ups' });
  spec.oninput = () => { e.specialties = spec.value.split(',').map(s => s.trim()).filter(Boolean); };
  drawSv();
  const thumbs = h('div', { class: 'thumbs' });
  const drawTh = () => thumbs.replaceChildren(
    ...(e.photo_url ? [h('div', {}, h('img', { src: e.photo_url }), h('button', { title: 'Remove profile photo', onclick: () => { e.photo_url = null; drawTh(); } }, 'x'))] : []),
    ...e.gallery.map((u, i) => h('div', {}, h('img', { src: u }), h('button', { title: 'Remove', onclick: () => { e.gallery.splice(i, 1); drawTh(); } }, 'x'))));
  drawTh();
  const pick = (label, single) => {
    const f = h('input', { type: 'file', accept: 'image/*', multiple: !single });
    f.onchange = async () => {
      msg.replaceChildren(note('', 'Uploading...'));
      try { for (const file of f.files) { const u = await uploadPhoto(file); if (single) e.photo_url = u; else e.gallery.push(u); } drawTh(); msg.replaceChildren(); }
      catch (x) { msg.replaceChildren(note('err', 'Photo upload failed. Try a smaller photo.')); }
    };
    return h('div', { style: 'flex:1;min-width:200px' }, h('label', {}, label), f);
  };
  const status = h('select', { onchange: ev => { e.status = ev.target.value; } }, ['pending', 'approved', 'rejected'].map(s => h('option', { selected: s === e.status }, s)));
  const ver = h('input', { type: 'checkbox', checked: !!e.verified, onchange: ev => { e.verified = ev.target.checked; } });
  const save = h('button', { class: 'btn' }, 'Save profile');
  save.onclick = async () => {
    msg.replaceChildren();
    if (!(e.display_name || '').trim()) return msg.append(note('err', 'Please enter a name.'));
    const wa = String(e.whatsapp || '').replace(/\D/g, '');
    if (wa && (wa.length < 10 || wa.length > 15)) return msg.append(note('err', 'The WhatsApp number looks wrong. Use the full number, for example 234 then the number without the first 0.'));
    save.disabled = true;
    const row = { display_name: e.display_name.trim(), category: e.category || CATS[0], tagline: e.tagline || '', bio: e.bio || '', years: +e.years || 0, areas: e.areas || '', hours: e.hours || '', specialties: e.specialties, photo_url: e.photo_url || null, gallery: e.gallery };
    if (opts.admin) { row.status = e.status || 'approved'; row.verified = !!e.verified; }
    let id = e.id, r;
    if (id) r = await sb.from('artisans').update(row).eq('id', id).select().single();
    else r = await sb.from('artisans').insert({ ...row, user_id: opts.ownerId || null }).select().single();
    if (r.error) { save.disabled = false; return msg.append(note('err', 'Could not save. ' + r.error.message)); }
    id = r.data.id;
    const del = await sb.from('services').delete().eq('artisan_id', id);
    const rows = [...e.picked].filter(cid => catalogAll.some(c => c.id === cid && c.category === row.category)).map(cid => ({ artisan_id: id, catalog_id: cid }));
    const ins = rows.length ? await sb.from('services').insert(rows) : { error: null };
    let ct = { error: null };
    if (wa) ct = await sb.from('artisan_contacts').upsert({ artisan_id: id, whatsapp: wa });
    else ct = await sb.from('artisan_contacts').delete().eq('artisan_id', id);
    save.disabled = false;
    if (del.error || ins.error || ct.error) return msg.append(note('err', 'Profile saved but some details failed. Please save again.'));
    opts.onSaved(r.data);
  };
  return h('div', { class: 'glass card' },
    text('Name', 'display_name'), h('label', {}, 'Category'), cat,
    text('Tagline', 'tagline', 'input', { placeholder: 'Home barber and stylist' }),
    text('Bio', 'bio', 'textarea'),
    h('div', { class: 'row' }, h('div', { style: 'flex:1' }, text('Years of experience', 'years', 'input', { type: 'number', min: 0 })), h('div', { style: 'flex:1' }, text('Area covered', 'areas', 'input', { placeholder: 'Lagos mainland' }))),
    text('Working hours', 'hours', 'input', { placeholder: 'Mon to Sat, 8 am to 7 pm' }),
    text('WhatsApp number, with country code', 'whatsapp', 'input', { placeholder: '234 then the number without the first 0', inputmode: 'tel' }),
    h('div', { class: 'mute' }, 'The WhatsApp number is only shown to a customer after they send a booking.'),
    h('label', {}, 'Specialties, separated by commas'), spec,
    h('h3', { style: 'margin-top:18px' }, 'Your services'), svBox,
    h('h3', { style: 'margin-top:18px' }, 'Photos'), h('div', { class: 'row' }, pick('Profile photo', true), pick('Work photos, choose several', false)), thumbs,
    opts.admin && h('div', { class: 'row', style: 'margin-top:14px' }, h('div', {}, h('label', {}, 'Status'), status), h('label', { style: 'display:flex;gap:8px;align-items:center;margin-top:28px' }, ver, 'Verified by Hun\u1ECDl\u00E1 (tick only after checking proof)')),
    msg, h('div', { class: 'row', style: 'margin-top:16px' }, save, h('button', { class: 'btn ghost', onclick: opts.onCancel }, 'Cancel')));
}

/* ---------- booking cards ---------- */
function bookingCard(b, who, actions) {
  const ml = mapLink(b);
  return h('div', { class: 'glass card', style: 'margin-bottom:10px' },
    h('div', {}, h('strong', {}, b.service_name), ' ', h('span', { class: 'st ' + b.status }, b.status)),
    h('div', { class: 'mute' }, (b.booking_date ? b.booking_date + (b.booking_time ? ' at ' + b.booking_time : '') + ' | ' : 'Day and time to be agreed | ') + 'Total ' + naira(b.total || b.price) + ' (transport ' + naira(b.transport) + ' included)'),
    who === 'provider' ? h('div', {}, b.customer_name + ', ' + b.customer_phone) : h('div', {}, 'With ' + (b.artisan_name || 'your provider')),
    h('div', { class: 'mute' }, 'Area ' + b.area + (b.notes ? ' | ' + b.notes : '')),
    ml && h('div', {}, h('a', { href: ml, target: '_blank', rel: 'noopener' }, 'Open map pin')),
    actions && h('div', { class: 'row', style: 'margin-top:8px' }, actions));
}
const statusButtons = (b, list, refresh) => list.filter(s => s !== b.status).map(s => h('button', { class: 'btn ghost sm', onclick: async () => { await sb.from('bookings').update({ status: s }).eq('id', b.id); refresh(); } }, 'Mark ' + s));

/* ---------- my account ---------- */
async function me() {
  if (!state.user) { state.afterLogin = '#/me'; return go('#/login'); }
  const role = state.me ? state.me.role : 'member';
  view.append(h('h2', {}, 'My account'));
  if (role === 'artisan') { await providerHome(); view.append(passwordCard('Change my password')); return; }
  if (role === 'admin') {
    view.append(h('p', {}, h('a', { class: 'btn', href: '#/admin' }, 'Open admin')));
    const mine = await sb.from('artisans').select('id').eq('user_id', state.user.id).maybeSingle();
    if (mine.data) { view.append(h('h3', {}, 'My provider page')); await providerHome(); }
  }
  const box = h('div');
  const draw = async () => {
    const r = await sb.from('bookings').select('*').eq('member_id', state.user.id).order('created_at', { ascending: false });
    box.replaceChildren(...((r.data || []).length ? r.data.map(b => bookingCard(b, 'member', ['Pending', 'Confirmed'].includes(b.status) ? h('button', { class: 'btn ghost sm', onclick: async () => { await sb.from('bookings').update({ status: 'Cancelled' }).eq('id', b.id); draw(); } }, 'Cancel this booking') : null)) : [h('div', { class: 'glass empty' }, 'No bookings yet. ', h('a', { href: '#/browse' }, 'Find a provider'))]));
  };
  view.append(h('h3', {}, 'My bookings'), box); await draw();
  view.append(passwordCard('Change my password'));
}

async function providerHome() {
  const r = await sb.from('artisans').select('*, services(catalog_id, catalog(*))').eq('user_id', state.user.id).maybeSingle();
  const a = r.data;
  const top = h('div'), reqs = h('div');
  view.append(top, h('h3', { style: 'margin-top:24px' }, 'Booking requests'), reqs);
  const showForm = async () => {
    top.replaceChildren(await editor(a || { display_name: (state.me && state.me.full_name) || '', category: CATS[0], services: [] }, { ownerId: state.user.id, onSaved: () => { go('#/me'); route(); }, onCancel: () => (a ? showSummary() : null) }));
  };
  const showSummary = () => {
    top.replaceChildren(h('div', { class: 'glass card' },
      h('div', {}, h('strong', {}, a.display_name), ' ', h('span', { class: 'st ' + a.status }, a.status === 'approved' ? 'Live' : a.status === 'pending' ? 'Waiting for approval' : 'Not approved')),
      h('p', { class: 'mute' }, a.status === 'approved' ? 'Customers can find you and book you.' : a.status === 'pending' ? 'We are checking your page. You will go live once it is approved.' : 'Please update your page and contact us.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: showForm }, 'Edit my page'), a.status === 'approved' && h('a', { class: 'btn ghost', href: '#/pro/' + a.id }, 'See how customers see me'))));
  };
  if (!a) { top.append(h('p', {}, 'Build your page so customers can find you.')); await showForm(); return; }
  showSummary();
  const draw = async () => {
    const b = await sb.from('bookings').select('*').eq('artisan_id', a.id).order('created_at', { ascending: false });
    reqs.replaceChildren(...((b.data || []).length ? b.data.map(x => bookingCard(x, 'provider', statusButtons(x, ['Confirmed', 'Done', 'Cancelled'], draw))) : [h('div', { class: 'glass empty' }, 'No requests yet.')]));
  };
  await draw();
}

/* ---------- admin ---------- */
let adminTab = 'approvals';
async function admin() {
  if (!state.me || state.me.role !== 'admin') return view.append(h('div', { class: 'glass empty' }, 'This page is for the Hun\u1ECDl\u00E1 team.'));
  const body = h('div');
  const tabs = [['approvals', 'Approvals'], ['artisans', 'All providers'], ['new', 'Create a profile'], ['prices', 'Price list'], ['bookings', 'Bookings'], ['waitlist', 'Coming soon list'], ['link', 'Join link']];
  const bar = h('div', { class: 'chips' });
  const draw = async () => {
    bar.replaceChildren(...tabs.map(t => h('button', { class: t[0] === adminTab ? 'on' : '', onclick: () => { adminTab = t[0]; draw(); } }, t[1])));
    body.replaceChildren(h('div', { class: 'empty' }, 'Loading...'));
    const out = await adminTabView(adminTab, draw);
    body.replaceChildren(out);
  };
  view.append(h('h2', {}, 'Admin'), bar, body);
  await draw();
}

async function adminTabView(tab, redraw) {
  const wrap = h('div');
  if (tab === 'approvals' || tab === 'artisans') {
    const r = await sb.from('artisans').select('*, services(catalog_id, catalog(*))').order('created_at', { ascending: false });
    let list = r.data || [];
    if (tab === 'approvals') list = list.filter(a => a.status === 'pending');
    if (!list.length) return h('div', { class: 'glass empty' }, tab === 'approvals' ? 'Nothing waiting for approval.' : 'No providers yet.');
    list.forEach(a => {
      const acts = h('div', { class: 'row', style: 'margin-top:8px' });
      const b = (t, fn, c = 'btn ghost sm') => h('button', { class: c, onclick: fn }, t);
      acts.append(...[
        b('Edit', async () => { wrap.replaceChildren(await editor(a, { admin: true, ownerId: a.user_id, onSaved: redraw, onCancel: redraw })); }),
        a.status !== 'approved' && b('Approve', async () => { await sb.from('artisans').update({ status: 'approved' }).eq('id', a.id); redraw(); }, 'btn sm'),
        a.status !== 'rejected' && b('Reject', async () => { await sb.from('artisans').update({ status: 'rejected' }).eq('id', a.id); redraw(); }),
        b(a.verified ? 'Remove verified' : 'Mark verified', async () => { await sb.from('artisans').update({ verified: !a.verified }).eq('id', a.id); redraw(); }),
        b('Preview', () => go('#/pro/' + a.id)),
        b('Delete', () => { acts.replaceChildren(h('span', { class: 'mute' }, 'Delete ' + a.display_name + ' for good? '), b('Yes delete', async () => { await sb.from('artisans').delete().eq('id', a.id); redraw(); }, 'btn bad sm'), b('Keep', redraw)); })].filter(Boolean));
      wrap.append(h('div', { class: 'glass card', style: 'margin-bottom:10px' }, h('strong', {}, a.display_name), ' ', h('span', { class: 'tag' }, a.category), h('span', { class: 'st ' + a.status }, a.status), a.verified && h('span', { class: 'tag ok' }, 'Verified'), !a.user_id && h('span', { class: 'tag' }, 'Created by admin'), acts));
    });
    return wrap;
  }
  if (tab === 'new') {
    const mineBox = h('input', { type: 'checkbox' });
    const opts = { admin: true, get ownerId() { return mineBox.checked ? state.user.id : null; }, onSaved: () => { adminTab = 'artisans'; redraw(); }, onCancel: () => { adminTab = 'approvals'; redraw(); } };
    wrap.append(h('div', { class: 'glass card', style: 'margin-bottom:12px' }, h('label', { style: 'display:flex;gap:8px;align-items:center;margin:0;color:inherit;font-size:15px' }, mineBox, 'This page is my own, so I can edit it from My account (you can only have one)')), await editor({ display_name: '', category: CATS[0], status: 'approved', services: [] }, opts));
    return wrap;
  }
  if (tab === 'prices') return await priceTab(redraw);
  if (tab === 'bookings') {
    const r = await sb.from('bookings').select('*').order('created_at', { ascending: false });
    if (!(r.data || []).length) return h('div', { class: 'glass empty' }, 'No bookings yet.');
    r.data.forEach(b => { const c = bookingCard(b, 'provider', statusButtons(b, ['Pending', 'Confirmed', 'Done', 'Cancelled'], redraw)); c.insertBefore(h('div', { class: 'mute' }, 'Provider ' + (b.artisan_name || '')), c.children[1]); wrap.append(c); });
    return wrap;
  }
  if (tab === 'waitlist') {
    const r = await sb.from('waitlist').select('*').order('created_at', { ascending: false });
    if (!(r.data || []).length) return h('div', { class: 'glass empty' }, 'Nobody yet.');
    r.data.forEach(w => wrap.append(h('div', { class: 'glass card', style: 'margin-bottom:8px' }, h('strong', {}, w.interest || 'Not said'), ' ', w.contact, h('div', { class: 'mute' }, new Date(w.created_at).toLocaleDateString()))));
    return wrap;
  }
  const link = location.origin + '/#/join';
  const out = h('div');
  wrap.append(h('div', { class: 'glass card' }, h('h3', {}, 'Provider join link'), h('p', { class: 'mute' }, 'Send this link to anyone who wants a page. They create an account, build their page, and it waits here for your approval.'),
    h('input', { value: link, readonly: true, onfocus: ev => ev.target.select() }),
    h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(link); out.replaceChildren(note('ok', 'Copied.')); } catch (x) { out.replaceChildren(note('err', 'Copy failed. Select the link and copy it.')); } } }, 'Copy link')), out));
  return wrap;
}

/* the fixed price list, only admin can change it */
async function priceTab(redraw) {
  const wrap = h('div');
  const all = await getCatalog();
  wrap.append(h('div', { class: 'glass card', style: 'margin-bottom:12px' }, h('div', { class: 'mute' }, 'Changing a price here changes it for every provider. Old bookings keep the price they were made at.')));
  CATS.forEach(c => {
    const items = all.filter(i => i.category === c);
    const box = h('div', { class: 'glass card', style: 'margin-bottom:12px' }, h('h3', {}, CAT_INFO[c][0]));
    if (!items.length) box.append(h('div', { class: 'mute' }, 'No prices yet. Add them below once they are agreed.'));
    groupItems(items).forEach(g => {
      box.append(h('div', { class: 'mute', style: 'margin-top:10px' }, g.name));
      g.items.forEach(i => {
        const price = h('input', { type: 'number', min: 0, value: i.price, style: 'max-width:140px' });
        const st = h('span', { class: 'mute' });
        box.append(h('div', { class: 'row', style: 'margin:6px 0;flex-wrap:nowrap' }, h('div', { style: 'flex:1' }, i.name), price,
          h('button', { class: 'btn ghost sm', onclick: async () => { const r = await sb.from('catalog').update({ price: Math.max(0, +price.value || 0) }).eq('id', i.id); st.textContent = r.error ? 'Failed' : 'Saved'; } }, 'Save'),
          h('button', { class: 'btn ghost sm', onclick: async () => { await sb.from('catalog').delete().eq('id', i.id); redraw(); } }, 'Remove'), st));
      });
    });
    const grp = h('input', { placeholder: 'Group, for example Haircuts' }), nm = h('input', { placeholder: 'Service name' }), pr = h('input', { type: 'number', min: 0, placeholder: 'Price' });
    const add = h('button', { class: 'btn sm', onclick: async () => {
      if (!nm.value.trim() || !grp.value.trim()) return;
      const sort = items.length ? Math.max(...items.map(x => x.sort)) + 10 : 10;
      await sb.from('catalog').insert({ category: c, group_name: grp.value.trim(), name: nm.value.trim(), price: Math.max(0, +pr.value || 0), sort });
      redraw();
    } }, 'Add to price list');
    box.append(h('div', { class: 'row', style: 'margin-top:14px' }, grp, nm, pr, add));
    wrap.append(box);
  });
  return wrap;
}

/* ---------- start ---------- */
startSlides();
window.addEventListener('hashchange', route);
(async () => {
  if (!needSetup) {
    await loadMe();
    sb.auth.onAuthStateChange(async (event) => {
      const had = state.user && state.user.id;
      await loadMe();
      if (event === 'PASSWORD_RECOVERY' || (startedAsRecovery && state.user && event === 'SIGNED_IN')) { go('#/reset'); route(); return; }
      if ((state.user && state.user.id) !== had) { drawNav(); }
    });
  }
  route();
})();
