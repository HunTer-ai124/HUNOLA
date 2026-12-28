/* Hunola admin, the backend page for the team. */
(function () {
  const H = window.H, h = H.h;
  let tab = 'approvals';

  H.pages.admin = async function () {
    const v = H.$('#view');
    if (H.role() !== 'admin') return v.append(H.note('err', 'This page is for the Hun\u1ECDl\u00E1 team.'));
    const tabs = [['approvals', 'Approvals'], ['providers', 'All providers'], ['new', 'Create a profile'], ['prices', 'Price list'], ['members', 'Members'], ['subs', 'Subscribers'], ['calls', 'Needs a call'], ['signups', 'New sign ups'], ['bookings', 'Bookings'], ['livelinks', 'Live links'], ['classes', 'Group classes'], ['money', 'Commission and marketing'], ['wallets', 'Wallets and payouts'], ['payments', 'Payments'], ['report', 'Weekly report'], ['settings', 'Settings'], ['waitlist', 'Coming soon list'], ['links', 'Links']];
    const bar = h('div', { class: 'chips' }), body = h('div');
    const draw = async () => {
      bar.replaceChildren(...tabs.map(([k, n]) => h('button', { class: 'chip' + (k === tab ? ' on' : ''), onclick: () => { tab = k; draw(); } }, n)));
      body.replaceChildren(h('span', { class: 'mute' }, 'Loading...'));
      try { const el = await T[tab](draw); body.replaceChildren(el); } catch (e) { body.replaceChildren(H.note('err', H.errText(e))); }
    };
    v.append(h('h2', {}, 'Admin'), bar, body);
    await draw();
  };

  const T = {};
  const table = (cols, rows) => h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, cols.map((c) => h('th', {}, c)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c)))))));

  T.approvals = async function (redraw) {
    const r = await H.sb.from('artisans').select('*').eq('status', 'pending').order('created_at');
    const w = h('div');
    if (!r.data.length) return h('p', { class: 'mute' }, 'Nothing waiting for approval.');
    r.data.forEach((a) => w.append(h('div', { class: 'glass card' }, h('h4', {}, a.display_name + ' \u00B7 ' + a.door), h('p', { class: 'mute' }, a.tagline), a.certification ? h('p', {}, 'Certification ' + a.certification) : h('p', { class: 'mute' }, 'No certification added'),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: async () => { await H.sb.from('artisans').update({ status: 'approved' }).eq('id', a.id); redraw(); } }, 'Approve'),
        h('button', { class: 'btn ghost small', onclick: async () => { await H.sb.from('artisans').update({ status: 'rejected' }).eq('id', a.id); redraw(); } }, 'Reject'),
        h('a', { class: 'btn ghost small', href: '#/pro/' + a.id }, 'Look at page')))));
    return w;
  };

  T.providers = async function (redraw) {
    const r = await H.sb.from('artisans').select('*, services(catalog_id)').order('created_at');
    const w = h('div');
    r.data.forEach((a) => {
      const slot = h('div');
      w.append(h('div', { class: 'glass card' }, h('div', { class: 'line' }, h('span', {}, a.display_name + ' \u00B7 ' + a.door), h('span', { class: 'status s-' + a.status }, a.status + (a.verified ? ' \u00B7 verified' : ''))),
        h('div', { class: 'row' },
          h('button', { class: 'btn small', onclick: async () => { slot.replaceChildren(await H.editor(a, { admin: true, onSaved: redraw, onCancel: () => slot.replaceChildren() })); } }, 'Edit'),
          h('a', { class: 'btn ghost small', href: '#/pro/' + a.id }, 'View and book'),
          h('button', { class: 'btn ghost small danger', onclick: async () => { if (!confirm('Delete ' + a.display_name + ' and everything on their page? This cannot be undone.')) return; const x = await H.sb.from('artisans').delete().eq('id', a.id); if (x.error) H.toast(H.errText(x.error)); else redraw(); } }, 'Delete')), slot));
    });
    return w;
  };

  T.new = async function (redraw) {
    const mine = h('input', { type: 'checkbox' });
    const email = h('input', { type: 'email', placeholder: 'The email the trainer signed up with' });
    const found = h('p', { class: 'mute' }, 'Leave this empty if the trainer has not signed up yet. You can link the account later.');
    let ownerId = null;
    const find = h('button', { class: 'btn ghost small', onclick: async () => {
      ownerId = null;
      const em = email.value.trim().toLowerCase();
      if (!em) return found.replaceChildren('No email typed. The page will not be linked to an account.');
      const r = await H.sb.from('profiles').select('id, full_name, email, role').ilike('email', em).limit(1);
      if (r.error || !r.data || !r.data.length) return found.replaceChildren('No account found with that email. Check the spelling, or ask the trainer to sign up first.');
      ownerId = r.data[0].id;
      found.replaceChildren('Found ' + (r.data[0].full_name || em) + '. This page will be linked to that account.');
    } }, 'Find the trainer account');
    const w = h('div');
    w.append(h('div', { class: 'glass card' },
      h('h3', {}, 'Who is this page for?'),
      h('p', { class: 'mute' }, 'Type the email the trainer used to sign up and tap Find. Then they can log in and see their clients, bookings and wallet.'),
      email, find, found,
      h('label', { class: 'tickrow' }, mine, h('span', {}, 'This page is my own, so I can edit it from My account (one only)'))));
    w.append(await H.editor({ display_name: '', door: 'Fitness', status: 'approved', services: [] }, { admin: true, ownerId: () => (mine.checked ? H.state.user.id : ownerId), onSaved: () => { tab = 'providers'; redraw(); } }));
    return w;
  };

  // every link that is live, with a copy button, so the team can share them
  T.livelinks = async function () {
    const root = location.origin + '/';
    const w = h('div');
    const row = (name, hash) => {
      const url = root + hash;
      return h('div', { class: 'line' }, h('span', {}, name),
        h('span', { class: 'row' }, h('a', { class: 'btn ghost small', href: hash, target: '_self' }, 'Open'),
          h('button', { class: 'btn small', onclick: async () => { try { await navigator.clipboard.writeText(url); H.toast('Copied ' + url); } catch (e) { H.toast(url); } } }, 'Copy link')));
    };
    const main = h('div', { class: 'glass card' }, h('h3', {}, 'Main pages'),
      row('Home, the two doors', '#/'), row('Fitness door', '#/door/Fitness'), row('Group Training', '#/fitness/group'), row('Personal Training, book a trainer', '#/fitness/personal'),
      row('Stylist door', '#/door/Stylist'), row('Book a stylist', '#/door/Stylist/book'),
      row('Client sign up', '#/signup'), row('Client sign up, Fitness', '#/signup/Fitness'), row('Client sign up, Stylist', '#/signup/Stylist'),
      row('Log in', '#/login'), row('Trainer or stylist joins', '#/join'));
    w.append(main);
    const r = await H.sb.from('artisans').select('id, display_name, door, status').order('created_at');
    const pro = h('div', { class: 'glass card' }, h('h3', {}, 'Provider pages'), h('p', { class: 'mute' }, 'The short link opens the provider by name. Use it on QR codes and posts.'));
    (r.data || []).forEach((a) => {
      pro.append(row(a.display_name + ' \u00B7 ' + a.door + ' \u00B7 ' + a.status, '#/pro/' + a.id));
      pro.append(row(a.display_name + ' short link', '#/go/' + encodeURIComponent(a.display_name)));
    });
    w.append(pro);
    return w;
  };

  T.prices = async function (redraw) {
    const r = await H.sb.from('catalog').select('*').order('door').order('sort');
    const w = h('div');
    w.append(h('p', { class: 'mute' }, 'Changing a price here changes it for every provider. Leave a price empty to show "Price coming soon" and stop bookings for that service.'));
    {
      const cp = h('input', { type: 'number', min: '0', value: H.state.settings.class_price || 1500 });
      w.append(h('div', { class: 'glass card prow' }, h('div', {}, h('b', {}, 'Group class, per person'), h('div', { class: 'mute' }, 'Fitness \u00B7 Public group classes, online. Used for every new class.')), cp,
        h('button', { class: 'btn small', onclick: async () => { const x = await H.sb.from('settings').upsert([{ key: 'class_price', value: String(Math.round(+cp.value)) }]); if (x.error) return H.toast(H.errText(x.error)); await H.loadBasics(); H.toast('Saved'); } }, 'Save')));
    }
    r.data.forEach((c) => {
      const price = h('input', { type: 'number', min: '0', value: c.price === null ? '' : c.price, placeholder: 'coming soon' });
      const act = h('input', { type: 'checkbox', checked: c.active });
      w.append(h('div', { class: 'glass card prow' }, h('div', {}, h('b', {}, c.name), h('div', { class: 'mute' }, c.door + ' \u00B7 ' + c.group_name)), price, h('label', { class: 'tickrow' }, act, h('span', {}, 'Shown')),
        h('button', { class: 'btn small', onclick: async () => { const x = await H.sb.from('catalog').update({ price: price.value === '' ? null : Math.round(+price.value), active: act.checked }).eq('id', c.id); H.toast(x.error ? H.errText(x.error) : 'Saved'); } }, 'Save')));
    });
    const nm = h('input', { placeholder: 'New service name' }), gr = h('input', { placeholder: 'Group, for example Braids' }), pr = h('input', { type: 'number', placeholder: 'Price' });
    const dr = h('select', {}, ...H.DOORS.map((d) => h('option', { value: d }, d))), kd = h('select', {}, ...Object.entries(H.KIND_LABEL).map(([k, n]) => h('option', { value: k }, n)));
    const tr = h('input', { type: 'checkbox' }); const out = h('div');
    w.append(h('div', { class: 'glass card' }, h('h4', {}, 'Add a service'), h('div', { class: 'two' }, dr, kd), nm, gr, pr, h('label', { class: 'tickrow' }, tr, h('span', {}, 'Needs the transport fare (home visit)')),
      h('button', { class: 'btn small', onclick: async () => {
        if (!nm.value.trim() || !gr.value.trim()) return out.append(H.note('err', 'Add a name and a group.'));
        const x = await H.sb.from('catalog').insert({ door: dr.value, kind: kd.value, group_name: gr.value.trim(), name: nm.value.trim(), price: pr.value === '' ? null : Math.round(+pr.value), transport: tr.checked, sort: 500 });
        if (x.error) return out.append(H.note('err', H.errText(x.error))); await H.loadBasics(); redraw();
      } }, 'Add'), out));
    return w;
  };

  // Members. Everyone who registered, with what they booked and paid. Admin only.
  T.members = async function (redraw) {
    const [pr, bk, pn] = await Promise.all([
      H.sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(2000),
      H.sb.from('bookings').select('member_id, artisan_name, total, status, slot_start, created_at, customer_phone').limit(5000),
      H.sb.from('trainer_pins').select('member_id, artisans(display_name)').is('ended_at', null)]);
    if (pr.error) throw pr.error;
    const pinned = {}; (pn.data || []).forEach((x) => { pinned[x.member_id] = x.artisans ? x.artisans.display_name : ''; });
    const paidSt = ['paid', 'done_pending', 'done'];
    const by = {};
    (bk.data || []).forEach((b) => { (by[b.member_id] = by[b.member_id] || []).push(b); });
    const now = Date.now(), d30 = 30 * 24 * 3600 * 1000;
    const rows = pr.data.map((p) => {
      const list = (by[p.id] || []), paid = list.filter((b) => paidSt.includes(b.status));
      const last = paid.length ? paid.map((b) => b.slot_start).sort().pop() : null;
      const upcoming = paid.some((b) => new Date(b.slot_start).getTime() > now);
      const state = !list.length ? 'Never booked' : (upcoming || (last && now - new Date(last).getTime() < d30)) ? 'Active' : paid.length ? 'Inactive' : 'Not paid yet';
      return { p, requests: new Set(list.map((b) => b.slot_start.slice(0, 10) + b.artisan_name)).size, sessions: paid.length, spent: paid.reduce((t, b) => t + b.total, 0), trainers: pinned[p.id] || [...new Set(paid.map((b) => b.artisan_name))].join(', '), last, state, phone: p.phone || (list[0] && list[0].customer_phone) || '' };
    });
    const q = h('input', { placeholder: 'Search name, email or phone' });
    const kind = h('select', {}, ...['Clients', 'Trainers and stylists', 'Everyone'].map((x) => h('option', {}, x)));
    const st = h('select', {}, ...['Any status', 'Active', 'Inactive', 'Never booked', 'Not paid yet'].map((x) => h('option', {}, x)));
    const box = h('div'), count = h('p', { class: 'mute' });
    let shown = [];
    const draw = () => {
      const t = q.value.trim().toLowerCase();
      shown = rows.filter((r) => (kind.value === 'Everyone' || (kind.value === 'Clients' ? r.p.role === 'member' : r.p.role !== 'member')) && (st.value === 'Any status' || r.state === st.value) && (!t || [r.p.full_name, r.p.email, r.phone].join(' ').toLowerCase().includes(t)));
      count.textContent = shown.length + ' of ' + rows.length + ' people.';
      box.replaceChildren(table(['Joined', 'Name', 'Email', 'Phone', 'Type', 'Status', 'Sessions paid', 'Total paid', 'My trainer', 'Last session'],
        shown.map((r) => [H.fmtDate(r.p.created_at), r.p.full_name || '', r.p.email || '', r.phone, r.p.role, r.state, r.sessions, H.moneyNaira(r.spent), r.trainers, r.last ? H.fmtDate(r.last) : ''])));
    };
    [q, kind, st].forEach((e) => e.addEventListener(e === q ? 'input' : 'change', draw));
    const csv = h('button', { class: 'btn ghost small', onclick: () => {
      const esc = (x) => '"' + String(x === null || x === undefined ? '' : x).replace(/"/g, '""') + '"';
      const head = ['Joined', 'Name', 'Email', 'Phone', 'Type', 'Status', 'Sessions paid', 'Total paid', 'My trainer', 'Last session'];
      const lines = [head.map(esc).join(',')].concat(shown.map((r) => [r.p.created_at, r.p.full_name, r.p.email, r.phone, r.p.role, r.state, r.sessions, r.spent, r.trainers, r.last || ''].map(esc).join(',')));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'hunola-members.csv'; a.click();
    } }, 'Download as a spreadsheet');
    draw();
    return h('div', {}, h('p', { class: 'mute' }, 'Everyone who registered. Active means paid for a session in the last 30 days or has one coming up. Use Inactive and Never booked to know who to call or message.'),
      h('div', { class: 'row' }, q, kind, st, csv), count, box);
  };

  // Subscribers. Every client with a pinned trainer, how far their 4 week plan has gone, and who needs a call.
  async function subRows() {
    const pn = await H.sb.from('trainer_pins').select('*, artisans(display_name)').is('ended_at', null).order('started_at', { ascending: false });
    if (pn.error) return { error: H.errText(pn.error) + ' Run update41.sql in Supabase first.', rows: [] };
    if (!pn.data.length) return { rows: [] };
    const ids = pn.data.map((x) => x.member_id);
    const [pf, bk] = await Promise.all([
      H.sb.from('profiles').select('id, full_name, email, phone').in('id', ids),
      H.sb.from('bookings').select('member_id, artisan_id, group_id, slot_start, paid_at, status, mode').in('member_id', ids).in('status', ['paid', 'done_pending', 'done']).neq('mode', 'class')]);
    const who = {}; (pf.data || []).forEach((x) => { who[x.id] = x; });
    const now = Date.now(), DAY = 86400000, rows = [];
    pn.data.forEach((p) => {
      const mine = (bk.data || []).filter((b) => b.member_id === p.member_id && b.artisan_id === p.artisan_id && b.paid_at && new Date(b.paid_at).getTime() >= new Date(p.started_at).getTime() - 60000);
      const groups = {}; mine.forEach((b) => { (groups[b.group_id] = groups[b.group_id] || []).push(b); });
      const weeks = Object.keys(groups).length, perWeek = Math.max(0, ...Object.values(groups).map((g) => g.length));
      const through = mine.length ? Math.max(...mine.map((b) => new Date(b.slot_start).getTime())) : 0;
      const ends = new Date(p.started_at).getTime() + 28 * DAY;
      const state = through >= now - DAY ? 'Active' : now < ends ? 'Payment due' : 'Plan ended';
      const w = who[p.member_id] || {};
      rows.push({ id: p.member_id, name: w.full_name || '', email: w.email || '', phone: w.phone || '', trainer: p.artisans ? p.artisans.display_name : '', since: p.started_at, perWeek, weeks, through, ends, state });
    });
    return { rows };
  }

  T.subs = async function () {
    const sr = await subRows();
    if (sr.error) return H.note('err', sr.error);
    const rows = sr.rows;
    if (!rows.length) return h('p', { class: 'mute' }, 'No client has a pinned trainer yet. A client is pinned the moment they pay for a session with a fitness trainer.');
    const f = h('select', {}, ...['Any status', 'Active', 'Payment due', 'Plan ended'].map((x) => h('option', {}, x)));
    const box = h('div'), count = h('p', { class: 'mute' });
    const draw = () => {
      const list = rows.filter((r) => f.value === 'Any status' || r.state === f.value);
      count.textContent = list.length + ' of ' + rows.length + ' subscribers. Payment due and Plan ended are the ones to call.';
      box.replaceChildren(table(['Client', 'Phone', 'Email', 'Trainer', 'Started', 'Days a week', 'Weeks paid', 'Paid until', 'Plan ends', 'Status'],
        list.map((r) => [r.name, r.phone, r.email, r.trainer, H.fmtDate(r.since), r.perWeek, r.weeks + ' of 4', r.through ? H.fmtDate(new Date(r.through).toISOString()) : '', H.fmtDate(new Date(r.ends).toISOString()), r.state])));
    };
    f.addEventListener('change', draw); draw();
    return h('div', {}, h('p', { class: 'mute' }, 'A plan is 4 weeks and clients pay week by week. Paid until is the date of their last paid session.'), f, count, box);
  };


  // Clients the team should phone or message
  T.calls = async function (redraw) {
    const sr = await subRows();
    if (sr.error) return H.note('err', sr.error);
    const ck = await H.sb.from('checkups').select('*').not('answered_at', 'is', null).in('answer', ['okay', 'help']).order('answered_at', { ascending: false }).limit(100);
    const month = new Date(Date.now() - 30 * 86400000).toISOString();
    const lr = await H.sb.from('bookings').select('member_id, customer_name, artisan_name, rating, review, done_at').not('rating', 'is', null).lte('rating', 3).gte('done_at', month).order('done_at', { ascending: false }).limit(100);
    const ids = new Set(); sr.rows.forEach((r) => ids.add(r.id)); (ck.data || []).forEach((c) => ids.add(c.member_id)); (lr.data || []).forEach((x) => ids.add(x.member_id));
    const pf = ids.size ? await H.sb.from('profiles').select('id, full_name, email, phone').in('id', [...ids]) : { data: [] };
    const who = {}; (pf.data || []).forEach((x) => { who[x.id] = x; });
    const list = [];
    sr.rows.forEach((r) => { if (r.state !== 'Active') list.push([r.name, r.phone, r.email, r.state === 'Payment due' ? 'Payment due, plan ends ' + H.fmtDate(new Date(r.ends).toISOString()) : 'Plan ended ' + H.fmtDate(new Date(r.ends).toISOString()), r.trainer]); });
    (ck.data || []).forEach((c) => { const w = who[c.member_id] || {}; list.push([w.full_name || '', w.phone || '', w.email || '', (c.answer === 'help' ? 'Said I need help' : 'Said it is okay') + (c.note ? '. ' + c.note : ''), '']); });
    (lr.data || []).forEach((x) => { const w = who[x.member_id] || {}; list.push([w.full_name || x.customer_name || '', w.phone || '', w.email || '', 'Gave ' + x.rating + ' stars' + (x.review ? '. ' + x.review : ''), x.artisan_name || '']); });
    const send = h('button', { class: 'btn small', onclick: async (ev) => {
      const b = ev.target; b.disabled = true;
      const x = await H.callFn({ kind: 'checkups_run' });
      b.disabled = false;
      H.toast(x && x.ok ? 'Check ups sent to ' + x.sent + ' client(s)' : (x && x.error) || 'It could not run. Redeploy the function first.');
    } }, 'Send check ups now');
    return h('div', {}, h('p', { class: 'mute' }, 'These clients need a call or message. It lists plans that are due or ended, clients who said it is okay or they need help, and ratings of 3 stars or less in the last 30 days.'),
      h('p', { class: 'mute' }, 'Check ups go out 3 days after a client starts with a trainer. Press the button to send any that are due.'), send,
      list.length ? table(['Client', 'Phone', 'Email', 'Why', 'Trainer'], list) : h('p', { class: 'mute' }, 'Nobody needs a call right now.'));
  };

  T.signups = async function () {
    const r = await H.sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(300);
    if (r.error) throw r.error;
    if (!r.data.length) return h('p', { class: 'mute' }, 'Nobody has signed up yet.');
    return h('div', {}, h('p', { class: 'mute' }, r.data.length + ' people registered, newest first.'),
      table(['Date', 'Name', 'Email', 'Phone', 'Type', ''], r.data.map((p) => [H.fmtDate(p.created_at), p.full_name || '', p.email || '', p.phone || '', p.role,
        h('button', { class: 'btn ghost small', title: 'Send the welcome email again', onclick: async (ev) => {
          const b = ev.target; b.disabled = true;
          const x = await H.callFn({ kind: 'welcome_resend', user_id: p.id });
          b.disabled = false;
          H.toast(x && x.ok ? 'Welcome email sent to ' + (p.email || 'them') : (x && x.error) || 'The email could not be sent.');
        } }, 'Send welcome')])));
  };


  T.classes = async function (redraw) {
    const r = await H.sb.from('classes').select('*, artisans(display_name), class_bookings(status)').order('start_at', { ascending: false }).limit(100);
    if (r.error) return H.note('err', H.errText(r.error));
    if (!r.data.length) return h('p', { class: 'mute' }, 'No group classes have been listed yet. Trainers list them from My account.');
    return table(['When', 'Class', 'Trainer', 'Joined', 'Price', 'Status', ''], r.data.map((c) => {
      const paid = (c.class_bookings || []).filter((x) => x.status === 'paid').length;
      return [H.fmtSlot(c.start_at), c.title, c.artisans ? c.artisans.display_name : '', paid + ' of ' + c.capacity, H.money(c.price), c.status,
        c.status === 'scheduled' ? h('button', { class: 'btn ghost small', onclick: async () => { if (!confirm('Cancel this class? People who paid must be refunded in Paystack.')) return; const x = await H.sb.rpc('cancel_class', { p_class: c.id }); H.toast(x.error ? H.errText(x.error) : 'Cancelled. Refund ' + x.data + ' paid people.'); redraw(); } }, 'Cancel') : ''];
    }));
  };

  T.bookings = async function (redraw) {
    const r = await H.sb.from('bookings').select('*').order('created_at', { ascending: false }).limit(200);
    const cb = await H.sb.from('class_bookings').select('*, classes(title, start_at, artisans(display_name))').order('created_at', { ascending: false }).limit(200);
    const seats = (cb.data || []).length ? h('div', {}, h('h3', {}, 'Group class seats'), table(['Joined', 'Client', 'Class', 'Trainer', 'Class time', 'Price', 'Status'], cb.data.map((x) => [H.fmtSlot(x.created_at), x.customer_name, x.classes ? x.classes.title : '', x.classes && x.classes.artisans ? x.classes.artisans.display_name : '', x.classes ? H.fmtSlot(x.classes.start_at) : '', H.money(x.price), x.status]))) : h('p', { class: 'mute' }, 'No group class seats yet.');
    if (!r.data.length) return h('div', {}, h('p', { class: 'mute' }, 'No one-to-one bookings yet.'), seats);
    return h('div', {}, h('h3', {}, 'One-to-one bookings'), table(['When', 'Client', 'Provider', 'Service', 'Total', 'Status', ''], r.data.map((b) => [H.fmtSlot(b.slot_start), b.customer_name + ' ' + b.customer_phone, b.artisan_name, b.service_name, H.money(b.total), b.status + (b.no_show ? ' (' + b.no_show + ' did not join)' : '') + (b.excused ? ' (moved by agreement)' : ''),
      ['paid', 'done_pending'].includes(b.status) ? h('button', { class: 'btn small', title: 'Use when the client emailed to say the session was done', onclick: async () => { if (!confirm('Confirm this session as done and pay the trainer wallet?')) return; const x = await H.sb.rpc('admin_confirm', { p_id: b.id }); if (x.error) H.toast(H.errText(x.error)); else redraw(); } }, 'Confirm done') : (['requested', 'awaiting_payment'].includes(b.status) ? h('button', { class: 'btn ghost small danger', title: 'Frees the time so it can be booked again', onclick: async () => {
        if (!confirm('Cancel this unpaid request and free the time?')) return;
        const same = r.data.filter((x) => x.group_id === b.group_id && ['requested', 'awaiting_payment'].includes(x.status));
        for (const x of same) { const y = await H.sb.rpc('cancel_booking', { p_id: x.id }); if (y.error) { H.toast(H.errText(y.error)); return; } }
        redraw();
      } }, 'Cancel request') : '')])), seats);
  };

  T.money = async function (redraw) {
    const [cm, sp, ev] = await Promise.all([
      H.sb.from('bookings').select('platform_fee, status').in('status', ['paid', 'done_pending', 'done']),
      H.sb.from('marketing_spend').select('*').order('created_at', { ascending: false }),
      H.sb.from('events').select('id', { count: 'exact', head: true })]);
    let earned = 0, waiting = 0;
    (cm.data || []).forEach((x) => { if (x.status === 'done') earned += x.platform_fee || 0; else waiting += x.platform_fee || 0; });
    const pct = +(H.state.settings.marketing_pct || 20);
    const spent = (sp.data || []).reduce((t, x) => t + x.amount, 0);
    const set = Math.round(earned * pct / 100);
    const pctIn = h('input', { type: 'number', min: '0', max: '100', value: pct });
    const amt = h('input', { type: 'number', min: '0', placeholder: 'amount in naira' }), note = h('input', { placeholder: 'What was it for? For example Instagram ads' });
    const out = h('div');
    return h('div', {},
      h('div', { class: 'glass card' }, h('h3', {}, 'Hun\u1ECDl\u00E1 commission wallet'),
        h('div', { class: 'line' }, h('span', {}, 'Commission earned, sessions done'), h('b', {}, H.moneyNaira(earned))),
        h('div', { class: 'line' }, h('span', {}, 'Coming in, paid and waiting for the session'), h('b', {}, H.moneyNaira(waiting))),
        h('div', { class: 'line' }, h('span', {}, 'Total commission'), h('b', {}, H.moneyNaira(earned + waiting)))),
      h('div', { class: 'glass card' }, h('h3', {}, 'Marketing wallet'),
        h('div', { class: 'line' }, h('span', {}, 'Set aside from commission earned (' + pct + ' percent)'), h('b', {}, H.moneyNaira(set))),
        h('div', { class: 'line' }, h('span', {}, 'Spent on marketing'), h('b', {}, H.moneyNaira(spent))),
        h('div', { class: 'line' }, h('span', {}, 'Marketing balance'), h('b', {}, H.moneyNaira(set - spent))),
        H.field('Percent of commission set aside for marketing', pctIn),
        h('button', { class: 'btn small', onclick: async () => { const r = await H.sb.from('settings').upsert([{ key: 'marketing_pct', value: String(+pctIn.value) }]); if (r.error) return H.toast(H.errText(r.error)); await H.loadBasics(); redraw(); } }, 'Save percent'),
        h('h4', {}, 'Record marketing money spent'), H.field('Amount', amt), H.field('Note', note),
        h('button', { class: 'btn', onclick: async () => {
          if (!(+amt.value > 0)) return out.replaceChildren(H.note('err', 'Type the amount first.'));
          const r = await H.sb.from('marketing_spend').insert({ amount: Math.round(+amt.value), note: note.value.trim() });
          if (r.error) return out.replaceChildren(H.note('err', H.errText(r.error))); redraw();
        } }, 'Record spend'), out,
        (sp.data || []).length ? table(['When', 'Amount', 'Note'], sp.data.map((x) => [H.fmtDate(x.created_at), H.moneyNaira(x.amount), x.note])) : h('p', { class: 'mute' }, 'No marketing spend recorded yet.')),
      h('div', { class: 'glass card' }, h('h3', {}, 'Raw data'), h('p', { class: 'mute' }, (ev.count || 0) + ' page visits saved so far. n8n reads the monthly summary from the database to build your monthly report.')));
  };

  T.wallets = async function (redraw) {
    const [a, w] = await Promise.all([H.sb.from('artisans').select('id, display_name'), H.sb.from('wallet_entries').select('*').order('created_at', { ascending: false })]);
    const bal = {}; w.data.forEach((x) => (bal[x.artisan_id] = (bal[x.artisan_id] || 0) + x.amount));
    const cm = await H.sb.from('bookings').select('platform_fee, status').in('status', ['paid', 'done_pending', 'done']);
    let earned = 0, waiting = 0;
    (cm.data || []).forEach((x) => { if (x.status === 'done') earned += x.platform_fee || 0; else waiting += x.platform_fee || 0; });
    const commissionCard = h('div', { class: 'glass card' }, h('h3', {}, 'Hun\u1ECDl\u00E1 commission wallet'),
      h('div', { class: 'line' }, h('span', {}, 'Commission earned, sessions done'), h('b', {}, H.moneyNaira(earned))),
      h('div', { class: 'line' }, h('span', {}, 'Commission coming in, paid and waiting for the session'), h('b', {}, H.moneyNaira(waiting))),
      h('div', { class: 'line' }, h('span', {}, 'Total commission'), h('b', {}, H.moneyNaira(earned + waiting))),
      h('p', { class: 'mute' }, 'One to one sessions only. The service fee and the Paystack fee are paid by the client on top and are not part of this.'));
    const wrap = h('div'); let owed = 0;
    a.data.forEach((p) => {
      const b = bal[p.id] || 0; owed += b;
      const amt = h('input', { type: 'number', value: b > 0 ? b : '', placeholder: 'amount' });
      wrap.append(h('div', { class: 'glass card prow' }, h('div', {}, h('b', {}, p.display_name), h('div', { class: 'mute' }, 'Balance ' + H.money(b))), amt,
        h('button', { class: 'btn small', disabled: b <= 0, onclick: async () => {
          if (!confirm('Record a payout of ' + H.money(+amt.value) + ' to ' + p.display_name + '? Do this only after you have sent the money.')) return;
          const x = await H.sb.rpc('admin_payout', { p_artisan: p.id, p_amount: Math.round(+amt.value), p_note: 'Weekend payout' }); if (x.error) H.toast(H.errText(x.error)); else redraw();
        } }, 'Record payout')));
    });
    return h('div', {}, commissionCard, h('p', { class: 'mute' }, 'Pay trainers and stylists every weekend. Send the money from your bank, then record it here so their wallet is correct.'), h('div', { class: 'glass card' }, h('b', {}, 'Total owed to providers '), H.money(owed)), wrap);
  };

  T.payments = async function () {
    const r = await H.sb.from('payments').select('*').order('created_at', { ascending: false }).limit(200);
    if (!r.data.length) return h('p', { class: 'mute' }, 'No payments yet.');
    const un = r.data.filter((p) => p.status === 'unmatched');
    return h('div', {}, un.length ? H.note('err', un.length + ' payment(s) arrived after the booking time expired. Refund them in Paystack.') : null,
      table(['When', 'Reference', 'Amount', 'Status'], r.data.map((p) => [H.fmtDate(p.created_at), p.reference, H.money(p.amount), p.status])));
  };

  T.report = async function () {
    const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const [b, w] = await Promise.all([H.sb.from('bookings').select('*').gte('created_at', since), H.sb.from('wallet_entries').select('*').gte('created_at', since)]);
    const paid = b.data.filter((x) => ['paid', 'done_pending', 'done'].includes(x.status));
    const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
    const byDoor = {};
    paid.forEach((x) => { const k = x.mode === 'home' && /Haircut|dye|Tint|Braids|Cornrow|locs|Locs|wave|Texturizer|Coloured/i.test(x.service_name) ? 'Stylist' : 'Fitness'; byDoor[k] = (byDoor[k] || 0) + x.total; });
    const top = {}; paid.forEach((x) => (top[x.artisan_name] = (top[x.artisan_name] || 0) + 1));
    const ranked = Object.entries(top).sort((x, y) => y[1] - x[1]);
    const rated = b.data.filter((x) => x.rating);
    return h('div', {}, h('p', { class: 'mute' }, 'The last 7 days. Use it every weekend to see what we earned and what to improve.'),
      h('div', { class: 'stats' }, stat('Paid bookings', paid.length), stat('Money in', H.money(sum(paid, (x) => x.total))), stat('Hun\u1ECDl\u00E1 commission', H.money(sum(paid, (x) => x.platform_fee))), stat('Paid out to providers', H.money(-sum(w.data.filter((x) => x.kind === 'payout'), (x) => x.amount))), stat('Average rating', rated.length ? (sum(rated, (x) => x.rating) / rated.length).toFixed(1) : 'none yet'), stat('Unpaid or cancelled', b.data.length - paid.length)),
      h('div', { class: 'glass card' }, h('h4', {}, 'Busiest providers'), ranked.length ? ranked.map(([n, c]) => h('div', { class: 'line' }, h('span', {}, n), h('b', {}, c + ' booking' + (c > 1 ? 's' : '')))) : h('p', { class: 'mute' }, 'No paid bookings this week.')),
      h('p', { class: 'mute' }, 'Commission here is Hun\u1ECDl\u00E1\u2019s share of the session price. The Paystack fee is paid by the client on top, so it does not come out of this.'));
  };
  const stat = (n, v) => h('div', { class: 'glass stat' }, h('div', { class: 'sv' }, String(v)), h('div', { class: 'mute' }, n));

  T.settings = async function () {
    const comm = h('input', { type: 'number', min: '0', max: '60', value: H.state.settings.commission_pct }), tr = h('input', { type: 'number', min: '0', value: H.state.settings.transport_fee });
    const cls = h('input', { type: 'number', min: '0', value: H.state.settings.class_price || 1500 });
    const svc = h('input', { type: 'number', min: '0', max: '20', step: '0.1', value: H.state.settings.service_fee_pct === undefined ? 3.5 : H.state.settings.service_fee_pct });
    const usd = h('input', { type: 'number', min: '0', step: '0.5', value: H.state.settings.diaspora_usd || 10 }), rate = h('input', { type: 'number', min: '1', value: H.state.settings.usd_rate || 1500 });
    const out = h('div'), mailOut = h('div');
    const soc = {};
    const socFields = H.SOCIALS.map(([k, name]) => { soc[k] = h('input', { value: H.state.settings['social_' + k] || '', placeholder: '@handle or full link' }); return H.field(name, soc[k]); });
    return h('div', { class: 'glass card' }, H.field('Hun\u1ECDl\u00E1 commission (percent of the service price)', comm, 'The transport fare always goes fully to the provider.'), H.field('Transport fare for a home visit (naira)', tr), H.field('Hun\u1ECDl\u00E1 service fee (percent added on top of the price)', svc, 'The client pays this extra. It is not part of the trainer or stylist earnings. 3.5 is the default.'), H.field('Group class price per person (naira)', cls, 'Used for every new public class. Classes already listed keep their old price.'),
      H.field('Price per online hour for clients abroad (US dollars)', usd, 'Clients in Nigeria and countries on Nigerian time pay the naira price. Clients in other countries pay this, with no extra fees.'),
      H.field('Naira charged for 1 US dollar', rate, 'Update this when the exchange rate moves. Clients abroad see dollars, and are charged this many naira per dollar.'),
      h('h4', {}, 'Hun\u1ECDl\u00E1 social media (shown on the home page and footer)'), ...socFields,
      h('button', { class: 'btn', onclick: async () => {
        const a = await H.sb.from('settings').upsert([{ key: 'commission_pct', value: String(+comm.value) }, { key: 'transport_fee', value: String(Math.round(+tr.value)) }, { key: 'service_fee_pct', value: String(+svc.value) }, { key: 'class_price', value: String(Math.round(+cls.value)) }, { key: 'diaspora_usd', value: String(+usd.value) }, { key: 'usd_rate', value: String(Math.round(+rate.value)) }, ...H.SOCIALS.map(([k]) => ({ key: 'social_' + k, value: H.socialUrl(k, soc[k].value) }))]);
        if (a.error) return out.replaceChildren(H.note('err', H.errText(a.error)));
        await H.loadBasics(); H.drawFooter(); out.replaceChildren(H.note('ok', 'Saved.'));
      } }, 'Save'), out,
      h('h4', {}, 'Check that emails work'), h('p', { class: 'mute' }, 'Sends a test email to your own login email. If it fails, the message tells you why.'),
      h('button', { class: 'btn ghost', onclick: async (ev) => {
        ev.target.disabled = true; mailOut.replaceChildren(h('span', { class: 'mute' }, 'Sending...'));
        const r = await H.callFn({ kind: 'test_mail' });
        ev.target.disabled = false;
        mailOut.replaceChildren(r && r.ok ? H.note('ok', 'Sent. Check your inbox and spam folder.') : H.note('err', (r && r.error) || 'The email function did not answer. Deploy the new function in Supabase first.'));
      } }, 'Send me a test email'), mailOut);
  };

  T.waitlist = async function () {
    const r = await H.sb.from('waitlist').select('*').order('created_at', { ascending: false });
    if (!r.data.length) return h('p', { class: 'mute' }, 'Nobody yet.');
    return table(['Date', 'Name', 'Phone', 'Problem'], r.data.map((x) => [H.fmtDate(x.created_at), x.name, x.phone, x.service]));
  };

  T.links = async function () {
    const base = location.origin;
    const ref = (H.cfg.SUPABASE_URL || '').replace('https://', '').split('.')[0];
    const link = (t, u) => h('div', { class: 'line' }, h('span', {}, t), h('a', { href: u, target: '_blank', rel: 'noopener' }, u));
    return h('div', { class: 'glass card' }, h('h4', {}, 'Your links'),
      link('Website clients see', base + '/'), link('Provider join link, send to anyone', base + '/#/join'), link('Admin (this page)', base + '/#/admin'),
      link('Database and users (Supabase)', 'https://supabase.com/dashboard/project/' + ref), link('Payments (Paystack)', 'https://dashboard.paystack.com'),
      h('h4', {}, 'Samples of what is coming'), link('Live session room', base + '/#/preview/call'), link('Health form', base + '/#/preview/health'));
  };
})();
