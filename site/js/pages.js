/* Hunola pages for visitors, members and providers. */
(function () {
  const H = window.H, h = H.h;
  H.pages = {};
  const P = H.pages;
  const view = () => H.$('#view');

  /* ---------- scroll pages and the Fitness arcade ---------- */
  const ICONS = {
    one: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/></svg>',
    many: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4"/><circle cx="5" cy="10" r="2.6"/><circle cx="19" cy="10" r="2.6"/><path d="M6 20c0-3.5 2.7-6 6-6s6 2.5 6 6zM0.5 19c0-2.5 1.8-4.6 4.5-4.6.6 0 1.1.1 1.6.2-1.2 1.2-1.9 2.7-2 4.4zM23.5 19c0-2.5-1.8-4.6-4.5-4.6-.6 0-1.1.1-1.6.2 1.2 1.2 1.9 2.7 2 4.4z"/></svg>',
    dot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/></svg>',
  };
  const icon = (k) => { const s = h('span', { class: 'ico' }); s.innerHTML = ICONS[k] || ICONS.dot; return s; };
  // a transparent golden scroll with a title and a line under it
  function scrollBox(title, sub, ...kids) {
    return h('section', { class: 'scrollbox' }, h('div', { class: 'scrollbody' }, h('h2', {}, title), sub ? h('p', { class: 'scrollsub' }, sub) : null, ...kids));
  }
  // one list of choices inside a scroll
  function scrollOptions(list) {
    const ul = h('div', { class: 'opts' });
    list.forEach((o) => ul.append(h('button', { class: 'opt', type: 'button', onclick: o.onclick }, icon(o.icon || 'dot'), h('span', { class: 'optname' }, o.name), o.soon ? h('em', {}, 'Coming soon') : h('i', {}, '\u203A'))));
    return ul;
  }
  // a block of ticked lines, such as what happens in a class
  function ticks(head, items) {
    return h('div', { class: 'tickblock' }, head ? h('h4', {}, head) : null, h('ul', { class: 'ticks' }, items.map((t) => h('li', {}, t))));
  }
  // every class page has the same two lists, how the class goes and what you gain
  const CLASS_INFO = {
    'Aerobics': ['Easy to follow music led cardio', ['Warm up and joint mobility, 8 minutes', 'Step and move routines to music, 20 minutes', 'Faster rounds to lift your heart rate, 15 minutes', 'Slow stretch and breathing to finish, 7 minutes', 'Your trainer corrects your form live'], ['Stronger heart and lungs', 'Calories burned and steady fat loss', 'More energy through the day', 'Better coordination', 'A fun class you want to come back to']],
    'Yoga': ['Calm strength and flexibility', ['Breathing and a gentle warm up, 8 minutes', 'Flowing poses linked with the breath, 25 minutes', 'Balance and strength holds, 15 minutes', 'Deep stretch and relaxation, 12 minutes', 'Your trainer guides every pose live'], ['A more flexible body', 'Less stress and better sleep', 'Better posture and balance', 'Stronger core and legs', 'A calmer, clearer mind']],
    'Pilates': ['Core control and a strong posture', ['Breathing and spine warm up, 8 minutes', 'Core exercises done slowly with control, 25 minutes', 'Hips, glutes and legs work, 15 minutes', 'Stretch and reset, 12 minutes', 'Your trainer corrects your form live'], ['A stronger core', 'Better posture and a longer look', 'Less back strain', 'Better body control', 'Toned muscles without bulk']],
    'HIIT': ['High intensity, max results', ['Warm up to wake the body, 8 minutes', 'Work rounds of hard effort and short rest, 30 minutes', 'Full body finisher, 10 minutes', 'Cool down and stretch, 12 minutes', 'Your trainer pushes you and watches your form live'], ['Burn fat fast', 'Build endurance and a stronger heart', 'Work every muscle in one hour', 'Keep burning calories after class', 'All fitness levels welcome, you choose your pace']],
    'AB Blast': ['A short, hard class for your belly and core', ['Warm up and light cardio, 8 minutes', 'Core circuits for upper and lower abs, 25 minutes', 'Obliques and lower back work, 15 minutes', 'Stretch and cool down, 12 minutes', 'Your trainer corrects your form live'], ['A stronger, tighter core', 'Better posture', 'Less back pain from a weak core', 'More power for every other workout', 'Visible progress with regular classes']],
    'Dance': ['Dance your way to fitness', ['Warm up groove, 8 minutes', 'Learn the routine step by step, 20 minutes', 'Full songs, dance it all the way through, 20 minutes', 'Cool down and stretch, 12 minutes', 'Your trainer leads and corrects live'], ['A big calorie burn that feels like fun', 'Better rhythm and coordination', 'More confidence', 'Stronger legs and core', 'A great mood after every class']],
    'Butt and Glutes': ['Shape and strengthen your lower body', ['Warm up and hip mobility, 8 minutes', 'Glute and leg exercises with light weights or body weight, 30 minutes', 'Burnout round to finish the muscles, 10 minutes', 'Stretch and cool down, 12 minutes', 'Your trainer corrects your form live'], ['Stronger, firmer glutes and legs', 'Better lower body shape', 'More power for running and daily life', 'Better hip strength and posture', 'Results you can see over weeks']],
    'Running': ['Run better and run longer', ['Warm up and running drills, 10 minutes', 'Pace work or interval runs, 25 minutes', 'Strength moves for runners, 15 minutes', 'Cool down and stretch, 10 minutes', 'Your trainer coaches your breathing and form live'], ['More stamina', 'Better running form with fewer injuries', 'Faster pace over time', 'Weight control', 'A group that keeps you moving']],
    'Spinning': ['Indoor cycling, high energy and low impact', ['Easy ride to warm up, 8 minutes', 'Hill climbs and sprints, 30 minutes', 'Strong finish with a speed push, 10 minutes', 'Cool down and stretch, 12 minutes', 'Your trainer sets the pace live'], ['Strong heart and big endurance', 'Stronger legs with low joint stress', 'A big calorie burn', 'More energy', 'Fun music and a team feeling']],
    'Football': ['Football fitness and skills', ['Warm up and ball work, 10 minutes', 'Passing, dribbling and control drills, 20 minutes', 'Speed, agility and fitness rounds, 20 minutes', 'Cool down and stretch, 10 minutes', 'Your trainer coaches every drill live'], ['Better football skills', 'Speed, agility and stamina', 'Teamwork and discipline', 'Stronger legs and core', 'Fitness that feels like play']],
  };
  // fills a scroll with a class, the same layout for every class
  function classScroll(name, onBack) {
    const info = CLASS_INFO[name] || ['Live online class', ['Warm up', 'Main workout', 'Cool down', 'Live coaching from your trainer'], ['Fitness', 'Energy', 'Confidence']];
    return scrollBox(name.toUpperCase() + ' CLASSES', info[0],
      ticks('How the class goes', info[1]), ticks('What you gain', info[2]),
      h('div', { class: 'row scrollbtns' }, h('a', { class: 'btn goldbtn', href: '#/community/' + encodeURIComponent(name) }, 'Book a class'), h('button', { class: 'btn ghost', type: 'button', onclick: onBack }, '\u2039 All classes')));
  }


  const DOOR_INFO = {
    Fitness: { title: 'Fitness', line: 'Certified trainers, at your home, online, or in a class.', pic: 'images/slides/slide1.jpg' },
    Stylist: { title: 'Stylist', line: 'Barbers and stylists who come to your door. Fixed prices.', pic: 'images/slides/slide2.jpg' },
  };

  /* ---------- the two glass doors, click one and it swings open ---------- */
  function doorsScene() {
    const go = (door, leafEl) => {
      leafEl.classList.add('open');
      scene.classList.add('opening');
      setTimeout(() => H.go('#/door/' + door), 1150);
    };
    const handle = () => h('i', { class: 'gold' });
    const leafL = h('button', { class: 'leaf l', 'aria-label': 'Open the Fitness door', onclick: () => go('Fitness', leafL) }, handle(), h('span', { class: 'tag' }, 'FITNESS'));
    const leafR = h('button', { class: 'leaf r', 'aria-label': 'Open the Stylist door', onclick: () => go('Stylist', leafR) }, handle(), h('span', { class: 'tag' }, 'STYLIST'));
    const btnL = h('button', { class: 'btn small doorbtn l', onclick: () => go('Fitness', leafL) }, 'Open the Fitness door');
    const btnR = h('button', { class: 'btn small doorbtn r', onclick: () => go('Stylist', leafR) }, 'Open the Stylist door');
    const scene = h('div', { class: 'scene' },
      h('div', { class: 'inside l', style: 'background-image:url(images/slides/slide1.jpg)' }),
      h('div', { class: 'inside r', style: 'background-image:url(images/slides/slide2.jpg)' }),
      leafL, leafR);
    // the two buttons sit under the picture, so they never cover it on a phone
    return h('div', { class: 'doorwrap' }, scene, h('div', { class: 'row doorbtns' }, btnL, btnR));
  }

  const JOBS = [
    { door: 'Fitness', title: 'Certified fitness trainer', lines: ['Home sessions, online training, online and physical classes, and meal plans.', 'You must hold a recognised certificate. We check it before you go live and add the Verified tick.', 'You choose your free hours. Once an hour is booked, nobody else can take it.', 'Online sessions let you train clients anywhere, with no transport.'] },
    { door: 'Stylist', title: 'Barber or stylist', lines: ['Haircuts, colour, braids, cornrow, locs and more at fixed Hun\u1ECDl\u00E1 prices.', 'Show your best work with your own photo gallery.', 'Home visits come with a fixed transport fare paid fully to you.', 'Build your name with ratings and reviews from real clients.'] },
  ];

  P.home = async function () {
    const v = view();
    const lines = ['Two doors. One name you can trust.', 'Fitness and style, brought to your comfort zone. No excuses. 2027 starts now.'];
    const rot = h('h1', { class: 'rotate' }, lines.map((t, i) => h('span', { class: i === 0 ? 'on' : '' }, t)));
    v.append(h('section', { class: 'hero' }, rot,
      h('p', { class: 'lead' }, 'First class trainers and stylists, certified, rated and ready to come to you.')));
    {   // the two lines swap slowly, each one stays on screen a long time
      let n = 0;
      const t = setInterval(() => {
        if (!rot.isConnected) return clearInterval(t);
        const sp = [...rot.children]; sp[n].classList.remove('on'); n = (n + 1) % sp.length; sp[n].classList.add('on');
      }, 9000);
    }
    v.append(doorsScene());

    v.append(h('section', { class: 'glass card about' },
      h('h2', {}, 'About Hun\u1ECDl\u00E1'),
      h('p', {}, 'Hun\u1ECDl\u00E1 is where hair, fitness and lifestyle meet, and where the best professionals come to you. We bring first class trainers and stylists into your comfort zone, at home, online or wherever you are, so nothing stands between you and the person you want to be.'),
      h('p', {}, 'You have the goal. We remove the excuses. No traffic, no waiting rooms and no guessing who you will get. Every trainer holds a recognised certificate that our team checks before they go live. Every price is fixed and shown before you book. Every session is paid safely on the page and rated by you afterwards, so the quality keeps rising.'),
      h('p', {}, h('b', {}, '2027 is your year. Do not start it with another excuse. Book your first session today.')),
      h('div', { class: 'three' },
        h('div', {}, h('h4', {}, 'Real professionals, checked'), h('p', { class: 'mute' }, 'Certified trainers and skilled stylists, checked by our team and rated by real clients after every session.')),
        h('div', {}, h('h4', {}, 'Results, not excuses'), h('p', { class: 'mute' }, 'Train online from anywhere, or have a professional come to your door. Pick the days that fit your life and stay consistent.')),
        h('div', {}, h('h4', {}, 'Worth every naira'), h('p', { class: 'mute' }, 'Fixed prices, no hidden surprises, and the one to one attention of a first class professional. You are paying for a stronger, sharper you, not for a gym you never get to.')))));

    v.append(h('section', { class: 'steps glass card' }, h('h3', {}, 'How it works'),
      h('ol', {}, h('li', {}, 'Open a door and pick a provider.'), h('li', {}, 'Choose the service and a free time.'), h('li', {}, 'Pay on the page.'), h('li', {}, 'Enjoy the session, then confirm and rate it.'))));

    const fu = H.socialLinks({ instagram: H.state.settings.social_instagram, x: H.state.settings.social_x, linkedin: H.state.settings.social_linkedin, facebook: H.state.settings.social_facebook, tiktok: H.state.settings.social_tiktok });
    if (fu) v.append(h('section', { class: 'glass card follow' }, h('h3', {}, 'Follow Hun\u1ECDl\u00E1'), h('p', { class: 'mute' }, 'See our latest work, tips and offers. Share our posts and help us grow.'), fu));
    v.append(h('section', { class: 'glass card' }, h('h3', {}, 'More doors are opening soon')));
    // log in and sign up sit last, only for people who are not signed in
    if (H.role() === 'guest') v.append(h('div', { class: 'two-btn', style: 'margin-top:14px' }, h('a', { class: 'btn', href: '#/login' }, 'Log in'), h('a', { class: 'btn', href: '#/signup' }, 'Create account')));
  };

  /* ---------- inside a door, the corner of a room, red wall and blue wall ---------- */
  function frame(a, onPick) {
    const root = onPick ? h('div', { class: 'frame pickable', onclick: () => onPick(a.id) }) : h('a', { class: 'frame', href: '#/pro/' + a.id });
    root.append(
      h('div', { class: 'fimg' }, H.safeUrl(a.photo_url) ? h('img', { src: H.safeUrl(a.photo_url), alt: a.display_name }) : (H.safeUrl((a.gallery || [])[0]) ? h('img', { src: H.safeUrl(a.gallery[0]), alt: a.display_name }) : h('div', { class: 'avatar ph' }, a.display_name.charAt(0)))),
      h('h3', {}, a.display_name), a.verified ? h('span', { class: 'tick' }, '\u2713 Verified') : null,
      h('p', { class: 'mute' }, a.tagline || ''),
      a.rating_n ? h('p', { class: 'star' }, H.stars(a.rating), ' ', h('span', { class: 'mute' }, a.rating.toFixed(1))) : null,
      onPick ? h('span', { class: 'btn small' }, 'Tap to book') : h('span', { class: 'btn small' }, 'See profile'),
      onPick ? h('a', { class: 'mute', href: '#/pro/' + a.id, onclick: (e) => e.stopPropagation() }, 'Full profile') : null);
    return root;
  }

  P.door = async function (door, sub) {
    if (!H.DOORS.includes(door)) return view().append(H.note('err', 'We could not find that door.'));
    if (door === 'Fitness') return P.fitness('');
    if (door === 'Stylist' && sub !== 'book') return stylistWelcome();
    const v = view(), info = DOOR_INFO[door];
    const items = H.state.catalog.filter((c) => c.door === door);
    v.append(h('a', { href: door === 'Stylist' ? '#/door/Stylist' : '#/', class: 'back' }, door === 'Stylist' ? '\u2039 Stylist' : '\u2039 Back to the doors'));

    const left = h('div', { class: 'wall red' }, h('h2', { class: 'wtitle' }, door === 'Fitness' ? 'Our trainers' : 'Our stylists'));
    const right = h('div', { class: 'wall blue' }, h('h2', { class: 'wtitle' }, 'Price list'));
    const board = h('div', { class: 'board' + (door === 'Stylist' ? ' clear' : '') });
    const groups = {};
    items.forEach((c) => (groups[c.group_name] = groups[c.group_name] || []).push(c));
    let pickService = null;
    const drawBoard = (proId) => {
      board.replaceChildren();
      if (proId) board.append(h('p', { class: 'mute' }, 'Tap a service to pick it and book.'));
      Object.entries(groups).forEach(([g, list]) => board.append(h('h4', {}, g), ...list.map((c) => {
        const bookable = proId && c.price !== null;
        return h(bookable ? 'a' : 'div', { class: 'line' + (bookable ? ' pick' : ''), href: bookable ? '#' : null, onclick: bookable ? (e) => { e.preventDefault(); pickService && pickService(c.id); } : null }, h('span', {}, H.promo(c.name)), h('b', { class: c.price === null ? 'soon' : '' }, H.money(H.shown(H.priceOf(c))) + (bookable ? '  \u203A' : '')));
      })));
      if (door === 'Fitness') board.append(h('h4', {}, 'Group classes'), h('div', { class: 'line' }, h('span', {}, 'Public group class, online'), h('b', {}, H.money(H.shown(H.classPrice(+(H.state.settings.class_price || 1500)))) + ' per person')), h('p', { class: 'mute' }, 'See the class list below and join one.'));
      if (items.some((c) => c.transport)) board.append(h('p', { class: 'mute' }, 'Home visits add a fixed transport fare of ' + H.money(H.transportFee()) + '. Online sessions add none.'));
    };
    drawBoard(null);
    if (!items.length) board.append(h('p', { class: 'mute' }, 'The price list could not be loaded. Please refresh the page.'));
    right.append(board);

    const frames = h('div', { class: 'frames' });
    left.append(frames);
    const room = h('section', { class: 'room' + (door === 'Stylist' ? ' clearroom' : '') }, left, right, h('div', { class: 'floor' }));
    v.append(h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, info.title + ' door'), h('p', { class: 'roomline' }, info.line), room));

    let list = [];
    try { list = await H.loadProviders(door); }
    catch (e) { frames.append(H.note('err', 'We could not load providers. ' + H.errText(e))); }
    const showCreate = H.role() !== 'member';   // clients do not see the create profile frames
    if (door === 'Fitness' && showCreate) {
      frames.append(h('a', { class: 'frame create', href: '#/join' }, h('div', { class: 'plus' }, '+'), h('h3', {}, 'Create your profile'), h('p', { class: 'mute' }, 'Certified trainer? Hang your profile on this wall and start getting clients.'), h('span', { class: 'btn small' }, 'Create profile')));
    }
    let pickStylist = null;
    const multi = door === 'Stylist' && list.length > 1;
    list.forEach((a) => frames.append(frame(a, multi ? (id) => pickStylist && pickStylist(id) : null)));
    if (door === 'Stylist' && list.length) {
      // booking sits right on the wall, so a client can book the moment the door opens
      right.classList.add('flat');
      right.replaceChildren(h('h2', { class: 'wtitle' }, 'Book now'));
      const holder = h('div');
      const load = async (id) => {
        holder.replaceChildren(h('p', { class: 'mute' }, 'Loading...'));
        const r = await H.sb.from('artisans').select('*, services(catalog_id), availability(*)').eq('id', id).maybeSingle();
        if (r.error || !r.data) return holder.replaceChildren(H.note('err', 'Could not load this provider. ' + H.errText(r.error)));
        const its = H.state.catalog.filter((c) => r.data.services.some((x) => x.catalog_id === c.id));
        holder.replaceChildren(await H.bookingBox(r.data, its));
      };
      right.append(holder);
      if (multi) {
        holder.append(h('div', { class: 'glass card clear' }, h('h3', {}, 'First, choose your stylist'), h('p', { class: 'mute' }, 'Tap the stylist you want on the red wall. Then you can pick services and a time.')));
        pickStylist = async (id) => {
          frames.querySelectorAll('.frame.pickable').forEach((f) => f.classList.remove('chosen'));
          const i = list.findIndex((x) => x.id === id);
          frames.querySelectorAll('.frame.pickable')[i].classList.add('chosen');
          await load(id);
          right.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      } else await load(list[0].id);
    } else if (list.length) drawBoard(list[0].id);
    if (!list.length && door === 'Stylist') frames.append(h('p', { class: 'mute' }, 'Stylists are joining soon.'));
    if (door === 'Stylist' && ['artisan', 'admin'].includes(H.role())) frames.append(h('a', { class: 'frame create small', href: '#/join' }, h('h3', {}, 'Barber or stylist?'), h('span', { class: 'btn small' }, 'Create your profile')));

    const pins = list.filter((x) => x.base_lat != null).map((x) => ({ id: x.id, name: x.display_name, lat: x.base_lat, lng: x.base_lng }));
    if (pins.length) { const mp = h('section', { class: 'glass card clear' }, h('h3', {}, 'Where our ' + (door === 'Fitness' ? 'trainers' : 'stylists') + ' are based'), h('p', { class: 'mute' }, 'Tap a pin to see who is nearby. Home visits start from these areas.')); H.areaMap(mp, pins); v.append(mp); }
    if (door === 'Fitness') v.append(await classesWall());
  };



  /* ---------- the Stylist door. The brand and what we offer first, then the stylists ---------- */
  function stylistWelcome() {
    const v = view();
    const items = H.state.catalog.filter((c) => c.door === 'Stylist');
    v.append(h('a', { href: '#/', class: 'back' }, '\u2039 Back to the doors'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, 'Stylist'), h('p', { class: 'roomline' }, 'Barbers and stylists who come to your door.')));
    const pts = h('div', { class: 'pointgrid' },
      h('div', { class: 'glass card clear point' }, h('h3', {}, 'We come to you'), h('p', { class: 'mute' }, 'Home service across Lagos. Your stylist travels to your location, with their own tools.')),
      h('div', { class: 'glass card clear point' }, h('h3', {}, 'Fixed Hun\u1ECDl\u00E1 prices'), h('p', { class: 'mute' }, 'The price you see is the price. A fixed transport fare of ' + H.money(H.transportFee()) + ' is added for the visit.')),
      h('div', { class: 'glass card clear point' }, h('h3', {}, 'Your stylist confirms first'), h('p', { class: 'mute' }, 'You pay only after your stylist accepts. If they cannot reach you, they tell you why and you send the same booking to another stylist close to you.')));
    v.append(pts);
    const list = h('div', { class: 'glass card clear' }, h('h3', {}, 'What we offer'));
    const groups = {};
    items.forEach((c) => (groups[c.group_name] = groups[c.group_name] || []).push(c));
    Object.entries(groups).forEach(([g, rows]) => list.append(h('h4', {}, g), ...rows.map((c) => h('div', { class: 'line' }, h('span', {}, H.promo(c.name)), h('b', { class: c.price === null ? 'soon' : '' }, H.money(H.shown(H.priceOf(c))))))));
    if (!items.length) list.append(h('p', { class: 'mute' }, 'The price list could not be loaded. Please refresh the page.'));
    v.append(list);
    v.append(h('div', { class: 'glass card clear' }, h('h3', {}, 'How it works'),
      h('ol', { class: 'steps' }, h('li', {}, 'Choose your services and a time.'), h('li', {}, 'Send your booking request to your stylist.'), h('li', {}, 'Your stylist accepts, or tells you why not.'), h('li', {}, 'Pay safely on the page, and your stylist comes to you.'))));
    v.append(h('a', { class: 'btn big amber', href: '#/door/Stylist/book' }, 'See the stylists and book'));
  }

  /* ---------- the Fitness door. Two big choices first, Group Training and Personal Training ---------- */
  const COMMUNITIES = H.COMMUNITIES;
  const PROGRAMMES = ['Butt and Glutes', 'AB Blast', 'Pilates', 'HIIT', 'Boxing'];
  P.fitness = async function (sub) {
    const v = view();
    if (sub === 'personal') return fitnessPersonal(v);
    if (sub === 'trainers') return fitnessTrainers(v);
    if (sub === 'group') return fitnessGroup(v);
    v.append(h('a', { href: '#/', class: 'back' }, '\u2039 Back to the doors'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, 'Fitness'), h('p', { class: 'roomline' }, 'Choose how you want to train.')),
      h('section', { class: 'arcade' },
        h('img', { class: 'arcadelogo', src: 'images/logo.png', alt: 'Hun\u1ECDl\u00E1' }),
        h('h2', {}, 'FITNESS ARCADE'), h('p', { class: 'arcadesub' }, 'CHOOSE YOUR PATH'),
        h('div', { class: 'arcadebtns' },
          h('a', { class: 'arcbtn', href: '#/fitness/personal' }, icon('one'), h('span', {}, 'PERSONAL TRAINING')),
          h('a', { class: 'arcbtn', href: '#/fitness/group' }, icon('many'), h('span', {}, 'GROUP TRAINING')))),
      h('p', { class: 'arcadenote' }, 'Home service personal training, a certified trainer at your door, is coming soon.'));
  };

  async function fitnessGroup(v) {
    v.append(h('a', { href: '#/door/Fitness', class: 'back' }, '\u2039 Fitness'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, 'Group Training'), h('p', { class: 'roomline' }, 'Fitness communities, trained live online.')));
    // a Fitness trainer sees only their own class and its members. Clients see all the classes.
    const me = H.state.mine;
    if (me && me.door === 'Fitness' && H.role() !== 'admin') {
      v.append(h('h3', {}, 'My class and members'));
      const lst = await H.sb.from('classes').select('id, title, start_at').eq('artisan_id', me.id).eq('status', 'scheduled').order('start_at');
      if (!(lst.data || []).length) v.append(h('p', { class: 'mute', style: 'color:#fff' }, 'You have no class listed yet. List one from My account.'));
      for (const c of (lst.data || [])) {
        const m = await H.sb.rpc('class_members', { p_class: c.id });
        v.append(h('div', { class: 'glass card clear' }, h('h4', {}, c.title + ' \u00B7 ' + when(c.start_at)),
          (m.data || []).length ? h('p', {}, (m.data || []).map((x) => x.full_name || 'Member').join(', ')) : h('p', { class: 'mute' }, 'No one has joined yet.')));
      }
      return;
    }
    const grid = h('div', { class: 'commgrid' });
    let counts = {}, latest = {};
    try {
      const c = await H.sb.rpc('community_counts'); (c.data || []).forEach((x) => (counts[x.community] = x));
      const lp = await H.sb.from('community_posts').select('community, media').order('created_at', { ascending: false }).limit(80);
      (lp.data || []).forEach((x) => { if (!latest[x.community] && (x.media || []).length) latest[x.community] = x.media[0]; });
    } catch (e) { /* the cards still show without numbers */ }
    COMMUNITIES.forEach((n) => {
      const c = counts[n] || { members: 0, posts: 0 }, m = latest[n];
      const pic = !m ? h('div', { class: 'thumbpic' }, n) : H.isVideo(m) ? h('div', { class: 'thumbpic' }, h('video', { src: H.safeUrl(m) + '#t=0.5', muted: true, preload: 'metadata', playsinline: true, style: 'width:100%;height:100%;object-fit:cover;border-radius:12px' })) : h('div', { class: 'thumbpic', style: 'background-image:url("' + H.safeUrl(m) + '")' });
      grid.append(h('a', { class: 'glass card comm', href: '#/community/' + encodeURIComponent(n), style: 'text-decoration:none' }, h('h3', {}, n + ' Community'), pic,
        h('p', { class: 'mute meta' }, h('span', {}, c.members + ' member' + (+c.members === 1 ? '' : 's')), h('span', {}, c.posts + ' post' + (+c.posts === 1 ? '' : 's'))),
        h('span', { class: 'btn small' }, 'Open and join')));
    });
    const stage = h('div');
    const listGroup = () => stage.replaceChildren(scrollBox('GROUP TRAINING', 'SELECT AN OPTION', scrollOptions(COMMUNITIES.map((n) => ({ name: n + ' Classes', icon: 'many', onclick: () => { stage.replaceChildren(classScroll(n, () => { listGroup(); window.scrollTo(0, 0); })); window.scrollTo(0, 0); } })))));
    listGroup();
    v.append(stage, h('h3', {}, 'Join a class today'), await classesWall(), h('h3', {}, 'Our communities'), grid);
  }

  /* ---------- one community, posts, members, classes ---------- */
  P.community = async function (name) {
    const v = view(), st = H.state;
    if (!COMMUNITIES.includes(name)) return v.append(H.note('err', 'We could not find that community.'), h('a', { class: 'btn', href: '#/fitness/group' }, 'Back to Group Training'));
    v.append(h('a', { href: '#/fitness/group', class: 'back' }, '\u2039 Group Training'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, name + ' Community'), h('p', { class: 'roomline' }, 'Posts and people training together.')));
    // join and leave
    const top = h('div', { class: 'glass card comm' });
    const joinOut = h('div');
    let joined = false, total = 0;
    try {
      const cc = await H.sb.rpc('community_counts'); const row = (cc.data || []).find((x) => x.community === name); total = row ? +row.members : 0;
      if (st.user) { const m = await H.sb.from('community_members').select('member_id').eq('community', name).eq('member_id', st.user.id).maybeSingle(); joined = !!m.data; }
    } catch (e) { /* ignore */ }
    const drawTop = () => {
      top.replaceChildren(h('p', {}, total + ' member' + (total === 1 ? '' : 's') + '.'));
      const b = h('button', { class: 'btn' + (joined ? ' ghost' : ''), onclick: async () => {
        joinOut.replaceChildren();
        if (!st.user) return H.go('#/signup/Fitness');
        b.disabled = true;
        const r = joined ? await H.sb.from('community_members').delete().eq('community', name).eq('member_id', st.user.id) : await H.sb.from('community_members').insert({ community: name, member_id: st.user.id });
        b.disabled = false;
        if (r.error) return joinOut.append(H.note('err', H.errText(r.error)));
        joined = !joined; total += joined ? 1 : -1; drawTop();
      } }, joined ? 'You are in. Leave' : 'Join this community');
      top.append(b, joinOut);
    };
    drawTop();
    v.append(top);
    // post box, for approved trainers and the admin
    const canPost = st.user && (H.role() === 'admin' || (st.mine && st.mine.status === 'approved'));
    const feed = h('div');
    if (canPost) {
      const files = h('input', { type: 'file', accept: 'image/*,video/*', multiple: true });
      const body = h('textarea', { rows: 3, placeholder: 'Share a workout, a tip or a video for the ' + name + ' community' });
      const pout = h('div');
      const go = h('button', { class: 'btn', onclick: async () => {
        pout.replaceChildren();
        const picked = [...files.files];
        if (!body.value.trim() && !picked.length) return pout.append(H.note('err', 'Write something or add a picture or video.'));
        go.disabled = true; pout.append(h('span', { class: 'mute' }, 'Posting...'));
        const media = [], failed = [];
        for (const f of picked) { try { media.push(await H.uploadMedia(f)); } catch (err) { failed.push(f.name + ' ' + H.errText(err)); } }
        const who = (st.mine && st.mine.display_name) || (st.profile && st.profile.full_name) || 'Hun\u1ECDl\u00E1';
        const r = await H.sb.from('community_posts').insert({ community: name, author_id: st.user.id, author_name: who, body: body.value.trim(), media });
        go.disabled = false; pout.replaceChildren();
        if (r.error) return pout.append(H.note('err', H.errText(r.error)));
        body.value = ''; files.value = '';
        pout.append(H.note(failed.length ? 'err' : 'ok', failed.length ? 'Posted, but these files were not added. ' + failed.join(' | ') : 'Posted.'));
        drawFeed();
      } }, 'Post');
      v.append(h('div', { class: 'glass card postbox' }, h('h3', {}, 'Post to ' + name), body, h('p', { class: 'mute' }, 'Add pictures or videos. Any phone video works, up to 50 MB each.'), files, h('p'), go, pout));
    }
    // classes of the trainers in this community
    const pros = await H.sb.from('artisans').select('id').eq('status', 'approved').eq('community', name);
    const ids = (pros.data || []).map((x) => x.id);
    // the classes are listed once, on the Group Training page, so they are not repeated inside a community
    v.append(h('h3', {}, 'Posts'), feed);
    async function drawFeed() {
      feed.replaceChildren();
      const r = await H.sb.from('community_posts').select('*').eq('community', name).order('created_at', { ascending: false }).limit(40);
      if (r.error) return feed.append(H.note('err', 'We could not load the posts. ' + H.errText(r.error)));
      if (!(r.data || []).length) return feed.append(h('p', { class: 'mute', style: 'color:#fff' }, 'No posts yet. Trainers will share workouts and videos here.'));
      r.data.forEach((p) => {
        const card = h('div', { class: 'glass card post' }, h('div', { class: 'who' }, h('b', {}, p.author_name || 'Hun\u1ECDl\u00E1'), h('span', { class: 'mute' }, H.fmtDate(p.created_at))));
        if (p.body) card.append(h('p', { class: 'pbody' }, p.body));
        const m = (p.media || []).filter((u) => H.safeUrl(u));
        if (m.length) card.append(h('div', { class: 'gal' }, m.map((u, i) => H.mediaTile(u, m, i, ''))));
        if (st.user && (p.author_id === st.user.id || H.role() === 'admin')) card.append(h('button', { class: 'btn ghost small', onclick: async () => { if (!confirm('Delete this post?')) return; const d = await H.sb.from('community_posts').delete().eq('id', p.id); if (d.error) H.toast(H.errText(d.error)); else drawFeed(); } }, 'Delete'));
        feed.append(card);
      });
    }
    await drawFeed();
  };

  async function fitnessPersonal(v) {
    const cat = (name) => { const c = H.state.catalog.find((x) => x.door === 'Fitness' && x.name === name); return c && c.price !== null ? H.priceOf(c) : null; };
    const day = cat('Online training, 1 hour'), meal = cat('Meal plan, one week'), home = cat('Personal training at your home');
    v.append(h('a', { href: '#/door/Fitness', class: 'back' }, '\u2039 Fitness'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, 'Personal Training'), h('p', { class: 'roomline' }, 'One to one with a certified trainer.')));
    const stage = h('div');
    v.append(stage);
    const bookOut = h('div');
    const startBooking = async () => {
      bookOut.replaceChildren();
      if (!H.state.user) return H.go('#/signup/Fitness');
      if (!(await H.healthReady(bookOut))) return;   // sends a new client to the health form first
      H.go('#/fitness/trainers');
    };
    const back = () => { list(); window.scrollTo(0, 0); };
    const backBtn = h('button', { class: 'btn ghost', type: 'button', onclick: back }, '\u2039 All options');
    const show = (box) => { stage.replaceChildren(box); window.scrollTo(0, 0); };
    function list() {
      stage.replaceChildren(scrollBox('PERSONAL TRAINING', 'SELECT AN OPTION', scrollOptions([
        { name: '1-on-1 Coaching', icon: 'one', onclick: () => show(one()) },
        { name: 'Nutrition Guidance', icon: 'dot', onclick: () => show(nutrition()) },
        { name: 'Private Fitness Programmes', icon: 'dot', onclick: () => show(programmes()) },
        { name: 'Home Visits', icon: 'dot', soon: home === null, onclick: () => show(homeVisit()) },
      ])));
    }
    function one() {
      const prices = h('div', { class: 'scrollprices' });
      if (day) [2, 3, 4, 5].forEach((d) => prices.append(h('div', { class: 'line' }, h('span', {}, d + ' training days a week'), h('b', {}, H.money(H.shown(day * d))))));
      else prices.append(h('p', {}, 'Prices are coming soon.'));
      return scrollBox('1-ON-1 COACHING', 'BUILT JUST FOR YOU',
        ticks('', ['Certified fitness trainer', 'Personal goal assessment', 'Custom workout plan', 'Weekly progress tracking', 'Form and technique correction', 'Motivation and accountability', 'Results driven coaching']),
        h('p', {}, 'Hun\u1ECDl\u00E1 Live. Online, from home or anywhere in the world. Choose 2 to 5 training days a week.'), prices,
        h('p', { class: 'scrollnote' }, 'Fill in your quick health form once, then pick your trainer and your days. The trainer accepts first, then you pay.'),
        h('div', { class: 'row scrollbtns' }, h('button', { class: 'btn goldbtn', type: 'button', onclick: startBooking }, 'Book a trainer'), backBtn), bookOut);
    }
    function nutrition() {
      return scrollBox('NUTRITION GUIDANCE', 'FUEL YOUR PERFORMANCE',
        ticks('', ['Personalized meal plans', 'Calorie and macro tracking', 'Healthy eating habits', 'Weight management', 'Sustainable results']),
        h('p', {}, meal ? H.money(H.shown(meal)) + ' per week. Choose your goal, weight gain or weight loss, when you open a trainer.' : 'Prices are coming soon. You will choose your goal, weight gain or weight loss.'),
        h('div', { class: 'row scrollbtns' }, h('button', { class: 'btn goldbtn', type: 'button', onclick: startBooking }, 'Get started'), backBtn), bookOut);
    }
    function programmes() {
      return scrollBox('PRIVATE FITNESS PROGRAMMES', 'COMING SOON',
        h('div', { class: 'scrollprices' }, PROGRAMMES.map((n) => h('div', { class: 'line' }, h('span', {}, n), h('b', { class: 'soon' }, 'Coming soon')))),
        h('div', { class: 'row scrollbtns' }, backBtn));
    }
    function homeVisit() {
      return scrollBox('HOME VISITS', 'A CERTIFIED TRAINER AT YOUR DOOR',
        h('div', { class: 'scrollprices' }, h('div', { class: 'line' }, h('span', {}, 'Home visits'), h('b', { class: home === null ? 'soon' : '' }, home === null ? 'Coming soon' : H.money(H.shown(home)) + ' per session'))),
        h('div', { class: 'row scrollbtns' }, backBtn));
    }
    list();
  }

  // the list of trainers, opened from the Book a trainer button
  async function fitnessTrainers(v) {
    v.append(h('a', { href: '#/fitness/personal', class: 'back' }, '\u2039 Personal Training'),
      h('div', { class: 'roomwrap' }, h('h1', { class: 'roomtitle' }, 'Choose your trainer'), h('p', { class: 'roomline' }, 'Open a trainer, pick your days, and send your request. The trainer must accept before you pay.')));
    const frames = h('div', { class: 'frames' });
    v.append(frames);
    let list = [];
    try { list = await H.loadProviders('Fitness'); } catch (e) { frames.append(H.note('err', 'We could not load trainers. ' + H.errText(e))); }
    if (!list.length) frames.append(h('p', { class: 'mute', style: 'color:#fff' }, 'Trainers are joining soon.'));
    list.forEach((a) => frames.append(frame(a, null)));
  }

  /* ---------- a provider's page ---------- */
  const proInner = async function (id, svc) {
    const v = view();
    const r = await H.sb.from('artisans').select('*, services(catalog_id), availability(*)').eq('id', id).maybeSingle();
    if (r.error || !r.data) return v.append(H.note('err', 'We could not find this provider.'));
    const a = r.data;
    const items = H.state.catalog.filter((c) => a.services.some((s) => s.catalog_id === c.id));
    const rev = await H.sb.from('public_reviews').select('*').eq('artisan_id', id).order('done_at', { ascending: false }).limit(10);
    const rs = rev.data || [], avg = rs.length ? rs.reduce((s, x) => s + x.rating, 0) / rs.length : 0;
    v.append(h('a', { href: a.door === 'Stylist' ? '#/door/Stylist/book' : '#/door/' + a.door, class: 'back' }, '\u2039 ' + a.door + ' door'));
    const left = h('div', { class: 'col' });
    left.append(h('div', { class: 'glass card clear prohead' }, H.avatar(a), h('div', {},
      h('h2', {}, a.display_name), a.verified ? h('span', { class: 'tick' }, '\u2713 Verified by Hun\u1ECDl\u00E1') : h('span', { class: 'mute' }, 'Not yet verified'),
      rs.length ? h('p', { class: 'star' }, H.stars(avg), ' ', h('span', { class: 'mute' }, avg.toFixed(1) + ' from ' + rs.length + ' review' + (rs.length > 1 ? 's' : ''))) : h('p', { class: 'mute' }, 'No reviews yet'),
      a.tagline ? h('p', {}, a.tagline) : null)));
    if (a.status !== 'approved') left.append(H.note('info', 'This page is not public yet. Status ' + a.status + '.'));
    left.append(h('div', { class: 'glass card clear' }, h('h3', {}, 'About'), h('p', { class: 'pre' }, a.bio || 'No description yet.'),
      a.years ? h('p', {}, h('b', {}, 'Experience '), a.years + ' years') : null,
      a.certification ? h('p', {}, h('b', {}, 'Certification '), a.certification) : null,
      a.areas ? h('p', {}, h('b', {}, 'Areas '), a.areas) : null,
      a.community ? h('p', {}, h('b', {}, 'Community '), h('a', { href: '#/community/' + encodeURIComponent(a.community) }, a.community + ' Community')) : null,
      (a.specialties || []).length ? h('div', { class: 'chips static' }, a.specialties.map((s) => h('span', { class: 'chip' }, s))) : null));
    { const sl = H.socialLinks(a.socials); if (sl) left.append(h('div', { class: 'glass card clear' }, h('h3', {}, 'Follow ' + a.display_name), sl)); }
    if (a.base_lat != null) { const mh = h('div', { class: 'glass card clear' }, h('h3', {}, 'Where ' + a.display_name + ' is based'), h('p', { class: 'mute' }, 'Home visits start from this area.')); H.viewMap(mh, a.base_lat, a.base_lng, a.display_name); left.append(mh); }
    const prices = h('div', { class: 'glass card clear' }, h('h3', {}, 'Services and prices'));
    const groups = {};
    items.forEach((c) => (groups[c.group_name] = groups[c.group_name] || []).push(c));
    Object.entries(groups).forEach(([g, list]) => prices.append(h('h4', {}, g), ...list.map((c) => h('div', { class: 'line' }, h('span', {}, H.promo(c.name)), h('b', { class: c.price === null ? 'soon' : '' }, H.money(H.shown(H.priceOf(c))))))));
    left.append(prices);
    const gal = (a.gallery || []).filter((u) => H.safeUrl(u));
    if (a.door === 'Fitness' && a.status === 'approved') left.append(await classesWall(a.id));
    if (gal.length) left.append(h('div', {}, h('h3', {}, 'Our work'), h('div', { class: 'gal' }, gal.map((u, i) => H.mediaTile(u, gal, i, 'Work by ' + a.display_name)))));
    if (rs.length) left.append(h('div', { class: 'glass card clear' }, h('h3', {}, 'What clients say'), rs.filter((x) => x.review).map((x) => h('p', {}, h('span', { class: 'star' }, H.stars(x.rating)), ' ', x.review, h('span', { class: 'mute' }, ' ' + x.first_name)))));
    const right = h('div', { class: 'col' });
    right.append(await H.bookingBox(a, items, svc));
    v.append(h('div', { class: 'cols' }, left, right));
  };

  /* ---------- login, signup, forgot, reset ---------- */
  function authForm(mode, role, door) {
    const isSign = mode !== 'login';
    const name = h('input', { autocomplete: 'name' }), phone = h('input', { inputmode: 'tel', autocomplete: 'tel' }), email = h('input', { type: 'email', autocomplete: 'email' }), pass = h('input', { type: 'password', autocomplete: isSign ? 'new-password' : 'current-password' });
    const out = h('div');
    let guess = ''; try { guess = ['Africa/Lagos'].includes(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'Nigeria' : ''; } catch (e) { guess = ''; }
    const country = h('select', {}, h('option', { value: '' }, 'Choose your country'), ...H.COUNTRIES.map((x) => h('option', { value: x, selected: x === guess }, x)));
    const submit = async () => {
      out.replaceChildren();
      if (isSign && role !== 'artisan' && !country.value) return out.append(H.note('err', 'Please choose the country you live in.'));
      if (!email.value.includes('@') || pass.value.length < 8) return out.append(H.note('err', 'Please enter your email and a password of at least 8 characters.'));
      if (isSign && (!name.value.trim() || !phone.value.trim())) return out.append(H.note('err', 'Please add your name and phone number.'));
      btn.disabled = true;
      const r = isSign
        ? await H.sb.auth.signUp({ email: email.value.trim(), password: pass.value, options: { data: { full_name: name.value.trim(), phone: phone.value.trim(), role: role === 'artisan' ? 'artisan' : 'member', country: role === 'artisan' ? 'Nigeria' : country.value } } })
        : await H.sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
      btn.disabled = false;
      if (r.error) return out.append(H.note('err', H.authMsg(r.error)));
      if (isSign && !r.data.session) return out.append(H.note('ok', 'Account created. Check your email and press the link to confirm, then log in.'));
      await H.loadMe(); H.drawNav(); H.go(role === 'artisan' ? '#/me' : (door ? '#/door/' + door : '#/'));
    };
    const btn = h('button', { class: 'btn big', onclick: submit }, isSign ? 'Create account' : 'Log in');
    return h('div', { class: 'glass form' },
      h('h3', {}, mode === 'login' ? 'Welcome back' : role === 'artisan' ? 'Create your provider account' : 'Create your free member account'),
      isSign ? H.field('Full name', name) : null, isSign ? H.field('Phone number', phone) : null,
      (isSign && role !== 'artisan') ? H.field('Country you live in', country) : null,
      H.field('Email', email), H.field('Password', pass), btn, out,
      mode === 'login'
        ? h('div', {}, h('p', { class: 'mute' }, h('a', { href: '#/forgot' }, 'Forgot your password?')), h('p', { class: 'mute' }, 'New here? ', h('a', { href: '#/signup' }, 'Create an account')))
        : h('div', {},
          h('p', { class: 'mute' }, 'Already have an account? ', h('a', { href: '#/login' }, 'Log in')),
          role === 'artisan'
            ? h('p', { class: 'mute' }, 'Only want to book a trainer or stylist? ', h('a', { href: '#/signup' }, 'Create a client account instead'))
            : h('p', { class: 'mute' }, 'Are you a trainer, barber or stylist? ', h('a', { href: '#/join' }, 'Join as a provider here, not this form')))); 
  }
  P.pro = async function (id, svc) {
    await proInner(id, svc);
    view().querySelectorAll('.glass.card.clear').forEach((e) => e.classList.add('scrollcard'));
  };

  P.login = () => view().append(authForm('login'));
  P.signup = (door) => {
    door = (door === 'Fitness' || door === 'Stylist') ? door : '';
    view().append(authForm('signup', 'member', door));
  };
  // The two provider cards live here now, only for people who want to register.
  function joinCards() {
    const jobs = h('section', { class: 'jobs' }, h('h2', { class: 'white' }, 'We are looking for you'),
      h('p', { class: 'white' }, 'Hun\u1ECDl\u00E1 is opening in Lagos. Join as one of our first providers.'));
    const jg = h('div', { class: 'grid2' });
    JOBS.forEach((j) => jg.append(h('div', { class: 'glass card job' }, h('span', { class: 'badge' }, j.door + ' door'), h('h3', {}, j.title),
      h('ul', {}, j.lines.map((l) => h('li', {}, l))),
      h('h4', {}, 'How you earn'), h('p', { class: 'mute' }, 'You keep the service price after the Hun\u1ECDl\u00E1 commission, plus the full transport fare on home visits. Your wallet is paid every weekend.'))));
    jobs.append(jg);
    return jobs;
  }
  P.join = () => {
    const v = view();
    v.append(h('section', { class: 'hero small' }, h('h1', {}, 'Have a skill? Get clients near you.'),
      h('p', { class: 'lead' }, 'Barbers and stylists use the Stylist door and keep the fixed Hun\u1ECDl\u00E1 prices. Fitness trainers use the Fitness door and must be certified. Online sessions let you train people anywhere.')),
      joinCards(),
      h('div', { class: 'glass card' }, h('h3', {}, 'What you get'), h('ul', {}, h('li', {}, 'A page with your photos and your free hours'), h('li', {}, 'Clients book only the hours you are free'), h('li', {}, 'A wallet that is paid every weekend'), h('li', {}, 'Ratings and reviews that grow your name'))),
      authForm('signup', 'artisan'));
  };
  P.forgot = () => {
    const email = h('input', { type: 'email' }), out = h('div');
    const btn = h('button', { class: 'btn big', onclick: async () => {
      out.replaceChildren();
      if (!email.value.includes('@')) return out.append(H.note('err', 'Please enter your email.'));
      btn.disabled = true;
      const r = await H.sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + '/' });
      btn.disabled = false;
      if (r.error) return out.append(H.note('err', H.authMsg(r.error)));
      out.append(H.note('ok', 'If that email has an account, a reset link is on its way. Check your spam folder too.'));
    } }, 'Send reset link');
    view().append(h('div', { class: 'glass form' }, h('h3', {}, 'Forgot your password?'), h('p', { class: 'mute' }, 'Type your email and we will send you a link to choose a new one.'), H.field('Email', email), btn, out, h('p', { class: 'mute' }, h('a', { href: '#/login' }, 'Back to log in'))));
  };
  P.reset = () => {
    if (!H.state.user) return view().append(h('div', { class: 'glass form' }, h('h3', {}, 'This link has expired'), h('a', { class: 'btn', href: '#/forgot' }, 'Send a new link')));
    view().append(H.passwordCard('Choose a new password', () => H.go('#/me')));
  };

  /* ---------- sample pages for what is coming (nothing is saved or live) ---------- */


  /* ---------- public classes ---------- */
  const when = (iso) => H.fmtSlot(iso);
  // the wall of classes on the Fitness door
  async function classesWall(onlyArtisan, onlyIds) {
    const box = h('section', { class: 'glass card clear' }, h('h3', {}, (onlyArtisan || onlyIds ? 'Group classes, join for ' : 'Public classes, join for ') + H.money(H.shown(H.classPrice(+(H.state.settings.class_price || 1500))))),
      h('p', { class: 'mute' }, 'One class, many people, online. The room link opens an hour before the class and is emailed to you. Times are shown in your time zone.'));
    const out = h('div');
    const list = await H.sb.rpc('list_classes');
    let mine = {};
    if (H.state.user) {
      const m = await H.sb.from('class_bookings').select('class_id,status').eq('member_id', H.state.user.id);
      (m.data || []).forEach((x) => (mine[x.class_id] = x.status));
    }
    if (list.error) box.append(H.note('err', 'We could not load the classes. ' + H.errText(list.error)));
    else if (!(list.data || []).filter((c) => (!onlyArtisan || c.artisan_id === onlyArtisan) && (!onlyIds || onlyIds.includes(c.artisan_id))).length) box.append(h('p', { class: 'mute' }, 'No classes are listed yet. The first ones will appear here.'));
    (list.data || []).filter((c) => (!onlyArtisan || c.artisan_id === onlyArtisan) && (!onlyIds || onlyIds.includes(c.artisan_id))).forEach((c) => {
      const left = c.capacity - c.taken;
      const row = h('div', { class: 'glass card bk' }, h('h4', {}, c.title), h('p', {}, when(c.start_at) + ' \u00B7 ' + c.duration_min + ' min'),
        h('p', { class: 'mute' }, 'With ' + c.trainer_name + (c.notes ? ' \u00B7 ' + c.notes : '')), h('p', { class: 'mute' }, left > 0 ? left + ' of ' + c.capacity + ' places left' : 'Class full'));
      if (mine[c.id] === 'paid') row.append(h('a', { class: 'btn small', href: '#/class/' + c.id }, 'You are in. Open the class room'));
      else if (left > 0) row.append(h('button', { class: 'btn small', onclick: async (ev) => {
        out.replaceChildren();
        if (!H.state.user) return H.go('#/signup/Fitness');
        if (!(await H.healthReady(out))) return;
        ev.target.disabled = true;
        const r = await H.sb.rpc('join_class', { p_class: c.id });
        if (r.error) { ev.target.disabled = false; return out.append(H.note('err', H.errText(r.error))); }
        const x = Array.isArray(r.data) ? r.data[0] : r.data;
        // the seat price is set on the server, so clients abroad pay the dollar class price
        const sp = await H.sb.from('class_bookings').select('price').eq('id', x.group_id).maybeSingle();
        H.payExact(x.group_id, H.payTotal((sp.data && sp.data.price) || x.total), (ok) => { ev.target.disabled = false; if (ok) H.route(); });
      } }, 'Join for ' + H.money(H.shown(H.classPrice(c.price)))));
      box.append(row);
    });
    box.append(out);
    return box;
  }

  P.class = async (id) => {
    const v = view(), st = H.state;
    if (!st.user) return H.go('#/login');
    const r = await H.sb.from('classes').select('*, artisans(display_name)').eq('id', id).maybeSingle();
    if (!r.data) return v.append(H.note('err', 'We could not find that class.'), h('a', { class: 'btn', href: '#/me' }, 'My account'));
    const c = r.data, start = new Date(c.start_at).getTime(), end = start + c.duration_min * 60000, now = Date.now();
    const isTrainer = !!(st.mine && c.artisan_id === st.mine.id);
    v.append(h('h2', {}, 'Class room'), h('div', { class: 'glass card' }, h('h3', {}, c.title), h('p', {}, when(c.start_at) + ' \u00B7 ' + c.duration_min + ' min'), h('p', { class: 'mute' }, 'With ' + c.artisans.display_name)));
    if (!isTrainer) {
      const b = await H.sb.from('class_bookings').select('status').eq('class_id', id).eq('member_id', st.user.id).maybeSingle();
      if (!b.data || b.data.status !== 'paid') return v.append(H.note('err', 'You have not joined this class yet.'), h('a', { class: 'btn', href: '#/door/Fitness' }, 'See the classes'));
    }
    if (c.status === 'cancelled') return v.append(H.note('err', 'This class was cancelled.'));
    if (now < start - 60 * 60000) return v.append(H.note('ok', 'The room opens an hour before the class, at ' + when(new Date(start - 60 * 60000).toISOString()) + '.'));
    if (now > end + 30 * 60000) return v.append(H.note('err', 'This class is over.'));
    const room = 'HunolaClass' + String(c.id).replace(/-/g, '');
    const name = encodeURIComponent((isTrainer ? 'Coach ' + c.artisans.display_name : (st.profile.full_name || 'Guest')));
    const link = 'https://meet.jit.si/' + room + '#userInfo.displayName=%22' + name + '%22&config.prejoinPageEnabled=true';
    v.append(h('a', { class: 'btn big', href: link, target: '_blank', rel: 'noopener' }, 'Join the class now'),
      h('p', { class: 'mute' }, isTrainer ? 'Join a few minutes early so you open the room. Everyone else joins after you.' : 'Allow your camera and microphone when asked. Keep your microphone off until the coach asks.'));
  };

  // member side, my classes
  async function myClasses(v) {
    const r = await H.sb.from('class_bookings').select('*, classes(*, artisans(display_name))').eq('member_id', H.state.user.id).eq('status', 'paid').order('created_at', { ascending: false });
    if (!r.data || !r.data.length) return;
    v.append(h('h3', {}, 'My classes'));
    r.data.filter((x) => x.classes && x.classes.status !== 'cancelled').forEach((x) => v.append(h('div', { class: 'glass card bk' }, h('h4', {}, x.classes.title + ' with ' + x.classes.artisans.display_name), h('p', {}, when(x.classes.start_at)),
      h('a', { class: 'btn small', href: '#/class/' + x.class_id }, 'Open the class room'))));
  }

  // trainer side, create and manage classes
  async function trainerClasses(v, art) {
    v.append(h('h3', {}, 'My public classes'));
    if (art.status !== 'approved') return v.append(h('p', { class: 'mute' }, 'You can list classes once your page is approved.'));
    const title = h('input', { placeholder: 'For example HIIT, Yoga, Abs', value: art.community ? art.community + ' class' : '' }), day = h('input', { type: 'date' }), time = h('input', { type: 'time', value: '18:00' });
    const dur = h('select', {}, ...[45, 60, 90].map((n) => h('option', { value: n, selected: n === 60 }, n + ' minutes')));
    const cap = h('input', { type: 'number', min: '2', max: '100', value: '15' }), notes = h('input', { placeholder: 'Short note, for example bring a mat' });
    const out = h('div'), listBox = h('div');
    const go = h('button', { class: 'btn', onclick: async () => {
      out.replaceChildren();
      if (!title.value.trim() || !day.value || !time.value) return out.append(H.note('err', 'Please add a name, a day and a time.'));
      go.disabled = true;
      const iso = new Date(day.value + 'T' + time.value + ':00+01:00').toISOString();   // Lagos time
      const r = await H.sb.rpc('create_class', { p_title: title.value, p_start: iso, p_duration: +dur.value, p_capacity: +cap.value, p_notes: notes.value });
      go.disabled = false;
      if (r.error) return out.append(H.note('err', H.errText(r.error)));
      H.callFn({ kind: 'class_created', class_id: r.data });
      out.append(H.note('ok', 'Class listed. Registered clients will get an email about it.'));
      title.value = ''; drawList();
    } }, 'List this class');
    v.append(h('div', { class: 'glass card' }, h('p', { class: 'mute' }, H.role() === 'admin' ? 'Clients pay ' + H.money(+(H.state.settings.class_price || 1500)) + ' each. Times are Lagos time.' : 'Times are Lagos time.'), H.field('Class name', title), H.field('Day', day), H.field('Time', time), H.field('Length', dur), H.field('Most people', cap), H.field('Note', notes), go, out), listBox);
    async function drawList() {
      listBox.replaceChildren();
      const r = await H.sb.from('classes').select('*, class_bookings(status)').eq('artisan_id', art.id).order('start_at', { ascending: false }).limit(12);
      (r.data || []).forEach((c) => {
        const paid = (c.class_bookings || []).filter((x) => x.status === 'paid').length;
        const card = h('div', { class: 'glass card bk' }, h('h4', {}, c.title + ' \u00B7 ' + when(c.start_at)), h('p', { class: 'mute' }, paid + ' joined \u00B7 ' + c.status));
        if (paid) {
          const names = h('p', { class: 'mute' }, 'Loading the list of members...'); card.append(names);
          H.sb.rpc('class_members', { p_class: c.id }).then((m) => { names.textContent = m.error ? '' : 'Members. ' + (m.data || []).map((x) => x.full_name || 'Member').join(', '); });
        }
        if (c.status === 'scheduled') {
          card.append(h('a', { class: 'btn small', href: '#/class/' + c.id }, 'Open class room'), ' ');
          if (new Date(c.start_at) <= new Date()) card.append(h('button', { class: 'btn small', onclick: async () => { const x = await H.sb.rpc('finish_class', { p_class: c.id }); if (x.error) H.toast(H.errText(x.error)); else { H.toast('Class closed. Your wallet is updated.'); H.route(); } } }, 'Class done, pay me'), ' ');
          else card.append(h('button', { class: 'btn ghost small', onclick: async () => { if (!confirm('Cancel this class?')) return; const x = await H.sb.rpc('cancel_class', { p_class: c.id }); if (x.error) H.toast(H.errText(x.error)); else { H.toast(x.data ? 'Cancelled. ' + x.data + ' paid people must be refunded, tell the Hunola team.' : 'Class cancelled.'); H.route(); } } }, 'Cancel class'));
        }
        listBox.append(card);
      });
    }
    await drawList();
  }

  /* ---------- health form ---------- */
  const PARQ = [
    ['q1', 'Has a doctor ever said you have a heart condition, or that you should only exercise when a doctor says so?'],
    ['q2', 'Do you feel pain in your chest when you exercise?'],
    ['q3', 'Do you ever feel dizzy, or lose your balance or faint?'],
    ['q4', 'Do you have a bone or joint problem that exercise could make worse?'],
    ['q5', 'Do you take medicine for blood pressure or your heart?'],
    ['q6', 'Are you pregnant, or did you give birth in the last 6 months?'],
    ['q7', 'Is there any other reason you should not exercise?'],
  ];
  // the Notifications page, opened from the bell. Big clear cards so every message is easy to read.
  P.notifications = async () => {
    const v = H.$('#view');
    if (!H.state.mine) { v.append(h('div', { class: 'glass card' }, h('p', {}, 'Notifications are for trainers and stylists.'))); return; }
    v.append(h('a', { href: '#/me', class: 'back' }, '\u2039 My account'), h('h2', {}, 'Notifications'));
    const box = h('div', {}); v.append(box);
    const items = await H.bellLoad();
    const seen = H.bellSeen();
    if (!items.length) box.append(h('div', { class: 'glass card' }, h('p', {}, 'Nothing new yet. You will see new booking requests, payments and sessions about to start here.')));
    items.forEach((x) => box.append(h('div', { class: 'glass card notifcard' + (seen.includes(x.id) ? '' : ' fresh') },
      h('h3', {}, x.title), h('p', { class: 'notiftext' }, x.text), h('p', { class: 'mute' }, x.when),
      h('a', { class: 'btn small', href: '#/me' }, 'Open My account'))));
    H.bellMarkSeen(items.map((x) => x.id));
    if (H.bellDraw) H.bellDraw();
  };

  // refund, delivery and contact page, shown in the footer (card rules ask for this)
  P.policy = () => {
    const v = view();
    const email = 'seguna670@gmail.com';
    const sec = (title, ...lines) => h('div', { class: 'glass card' }, h('h3', {}, title), ...lines.map((t) => h('p', {}, t)));
    v.append(h('h2', {}, 'Hun\u1ECDl\u00E1 policies and contact'),
      sec('Who we are', 'Hun\u1ECDl\u00E1 is an online marketplace in Lagos, Nigeria. We connect clients with independent fitness trainers and home service providers such as hair stylists. The trainer or stylist delivers the service. Hun\u1ECDl\u00E1 runs the booking and payment.'),
      sec('What you can book', 'Online personal training by video call, group fitness classes, and other home services as they open. There are no physical goods to deliver.'),
      sec('How booking and payment work', '1. You send a booking request to a trainer.', '2. The trainer must accept it first. You are not charged before the trainer accepts.', '3. After the trainer accepts, you pay online from My account. Payments are made by card or bank transfer through Paystack. Hun\u1ECDl\u00E1 does not see or store your card details.', '4. Your session happens at the booked time. For online sessions, you join the session room on this site, which opens a video call.'),
      sec('Delivery', 'Online sessions are delivered by video call at the time you booked. Home services are delivered at the address you give when you book. You will see your booking and the session room under My account.'),
      sec('Refunds and cancellations', 'If the trainer declines your request or does not accept it in time, you pay nothing.', 'After you pay, there are no refunds. Clients must be available at the times they book. A session that a client misses is still paid to the trainer.', 'If the trainer does not join the session, you are refunded.', 'If a class is cancelled by Hun\u1ECDl\u00E1 or the trainer, you are refunded.', 'Refunds, when they apply, go back to the card or bank account you paid with, through Paystack. Your bank may need some days to show it.'),
      sec('Contact and customer service', 'Questions or problems, please email ' + email + '. Please include the name on your booking and the date of the session so we can help you quickly.'),
      sec('Your data', 'We only collect what we need to run your booking, such as your name, phone number, email and the health form you choose to fill in. Your trainer sees your health form only after you book with them. We do not sell your data.'));
  };

  P.health = async () => {
    const v0 = view(), st = H.state;
    const v = h('div', { class: 'hf' }); v0.append(v);
    if (!st.user) return H.go('#/login');
    v.append(h('h2', {}, 'Your quick health form'),
      h('p', { class: 'mute' }, 'Your trainer sees this only after you book with them. It helps them keep you safe. You can change or delete it any time.'));
    const r = await H.sb.from('health_forms').select('*').eq('member_id', st.user.id).maybeSingle();
    const old = r.data || { answers: {}, emergency_name: '', emergency_phone: '', consent: false };
    const ans = { ...(old.answers || {}) };
    const out = h('div');
    const rows = PARQ.map(([k, q]) => {
      const yes = h('input', { type: 'radio', name: k, checked: ans[k] === true, onchange: () => { ans[k] = true; } });
      const no = h('input', { type: 'radio', name: k, checked: ans[k] === false, onchange: () => { ans[k] = false; } });
      return h('div', { class: 'glass card' }, h('p', {}, q), h('label', {}, yes, ' Yes'), ' ', h('label', {}, no, ' No'));
    });
    const injuries = h('textarea', { rows: 3 }, ans.injuries || ''), goals = h('textarea', { rows: 2 }, ans.goals || '');
    const en = h('input', { value: old.emergency_name || '' }), ep = h('input', { inputmode: 'tel', value: old.emergency_phone || '' });
    const consent = h('input', { type: 'checkbox', checked: !!old.consent });
    const save = h('button', { class: 'btn big', onclick: async () => {
      out.replaceChildren();
      if (PARQ.some(([k]) => ans[k] === undefined)) return out.append(H.note('err', 'Please answer every question with Yes or No.'));
      if (!en.value.trim() || !ep.value.trim()) return out.append(H.note('err', 'Please add an emergency contact name and phone number.'));
      if (!consent.checked) return out.append(H.note('err', 'Please tick the box to confirm.'));
      save.disabled = true;
      const x = await H.sb.from('health_forms').upsert({ member_id: st.user.id, answers: { ...ans, injuries: injuries.value.trim(), goals: goals.value.trim() }, emergency_name: en.value.trim(), emergency_phone: ep.value.trim(), consent: true, updated_at: new Date().toISOString() });
      save.disabled = false;
      if (x.error) return out.append(H.note('err', H.errText(x.error)));
      out.append(H.note('ok', 'Saved. Opening the trainers...'));
      let back = ''; try { back = sessionStorage.getItem('hunola_back') || ''; sessionStorage.removeItem('hunola_back'); } catch (x) { /* ignore */ }
      // after the form, a client lands on the list of trainers
      if (!back || back === '#/health' || back === '#/fitness/personal') back = '#/fitness/trainers';
      setTimeout(() => H.go(back), 600);
    } }, 'Save my health form');
    v.append(...rows, H.field('Injuries or health notes your trainer should know', injuries), H.field('Your goals', goals),
      H.field('Emergency contact name', en), H.field('Emergency contact phone', ep),
      h('label', {}, consent, ' I understand a trainer is not a doctor. I will stop and tell my trainer if I feel unwell, and I agree my trainer can see this form.'), h('p'), save, out);
    if (r.data) v.append(h('p', { style: 'margin-top:18px' }, h('button', { class: 'btn ghost small', onclick: async () => { if (!confirm('Delete your health form?')) return; await H.sb.from('health_forms').delete().eq('member_id', st.user.id); H.route(); } }, 'Delete my health form')));
  };
  // trainer side, a small panel that shows a booked client's form
  function healthPeek(memberId) {
    const holder = h('span');
    const btn = h('button', { class: 'btn ghost small', onclick: async () => {
      if (holder.querySelector('.hp')) return holder.querySelector('.hp').remove();
      const r = await H.sb.from('health_forms').select('*').eq('member_id', memberId).maybeSingle();
      const box = h('div', { class: 'glass card hp' });
      if (!r.data) box.append(h('p', { class: 'mute' }, 'This client has not filled in the health form yet. Ask them to do it before the session.'));
      else {
        const a = r.data.answers || {};
        const flagged = PARQ.filter(([k]) => a[k] === true);
        box.append(flagged.length ? h('p', { class: 'neg' }, 'Answered Yes to ' + flagged.length + '. Talk to the client, and they may need a doctor\u2019s okay first.') : h('p', {}, 'All answers No.'));
        flagged.forEach(([, q]) => box.append(h('p', { class: 'mute' }, 'Yes. ' + q)));
        if (a.injuries) box.append(h('p', {}, 'Notes. ' + a.injuries));
        if (a.goals) box.append(h('p', {}, 'Goals. ' + a.goals));
        box.append(h('p', {}, 'Emergency contact. ' + r.data.emergency_name + ' ', h('a', { href: 'tel:' + r.data.emergency_phone }, r.data.emergency_phone)));
      }
      holder.append(box);
    } }, 'Health form');
    holder.append(btn);
    return holder;
  }

  /* ---------- live session room ---------- */
  // the notice every client sees about missed sessions
  H.noShowNote = () => document.createDocumentFragment();   // the no show line was removed at the owner's request
  const clock = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000)), p = (n) => String(n).padStart(2, '0');
    return p(Math.floor(t / 3600)) + ':' + p(Math.floor((t % 3600) / 60)) + ':' + p(t % 60);
  };
  const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' }) : '');
  function rateBox(b, after) {
    let rate = 5; const rev = h('input', { placeholder: 'How was it? (optional)' }), out = h('div');
    const starsRow = h('div', { class: 'starpick' });
    const drawStars = () => { starsRow.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', class: n <= rate ? 'on' : '', onclick: () => { rate = n; drawStars(); } }, '\u2605'))); };
    drawStars();
    return h('div', { class: 'confirm' }, h('p', { class: 'mute' }, 'Rate your session.'), starsRow, rev,
      h('button', { class: 'btn small', onclick: async () => {
        const r = await H.sb.rpc('rate_session', { p_id: b.id, p_rating: rate, p_review: rev.value });
        if (r.error) return out.append(H.note('err', H.errText(r.error)));
        H.toast('Thank you for your feedback.'); after();
      } }, 'Send rating'), out);
  }
  P.room = async (id) => {
    const v = view(), st = H.state;
    if (H._roomTimer) { clearInterval(H._roomTimer); H._roomTimer = null; }
    if (!st.user) return H.go('#/login');
    const load = async () => (await H.sb.from('bookings').select('*').eq('id', id).maybeSingle()).data;
    let b = await load();
    if (!b) return v.append(H.note('err', 'We could not find that session.'), h('a', { class: 'btn', href: '#/me' }, 'My account'));
    const isTrainer = !!(st.mine && b.artisan_id === st.mine.id);
    const start = new Date(b.slot_start).getTime(), end = start + (b.duration_min || 60) * 60000;
    v.append(h('h2', {}, 'Live session room'));
    const head = h('div', { class: 'glass card' }, h('h3', {}, b.service_name), h('p', {}, H.fmtSlot(b.slot_start) + ' \u00B7 ' + (isTrainer ? b.customer_name : 'with ' + b.artisan_name)));
    v.append(head);
    if (!['paid', 'done_pending', 'done'].includes(b.status)) return v.append(H.note('err', 'This session has not been paid for yet.'));
    const timer = h('div', { style: 'font-size:46px;font-weight:700;letter-spacing:2px;color:#fff;margin:6px 0' }, '00:00:00');
    const label = h('p', { class: 'mute' }), who = h('p', {}), actions = h('div', { class: 'row' }), msg = h('div');
    head.append(label, timer, who, actions, msg);
    const room = 'Hunola' + String(b.id).replace(/-/g, '');
    const name = encodeURIComponent((isTrainer ? 'Coach ' + b.artisan_name : b.customer_name) || 'Guest');
    const link = 'https://meet.jit.si/' + room + '#userInfo.displayName=%22' + name + '%22&config.prejoinPageEnabled=true';
    let settled = false, busy = false;
    const showWho = () => {
      const mine = isTrainer ? b.trainer_in : b.client_in, other = isTrainer ? b.client_in : b.trainer_in, otherName = isTrainer ? 'Your client' : 'Your trainer';
      who.textContent = (mine ? 'You joined at ' + hm(mine) + '. ' : 'You have not joined yet. ') + (other ? otherName + ' joined at ' + hm(other) + '.' : otherName + ' has not joined yet.');
    };
    const result = (code) => {
      actions.replaceChildren(); msg.replaceChildren();
      if (code === 'done') {
        msg.append(H.note('ok', isTrainer ? 'Session done. Your earnings are now in your wallet.' : 'Session done. Your trainer has been paid into their wallet. Thank you for training with Hun\u1ECDl\u00E1.'));
      } else if (code === 'client_absent') {
        msg.append(H.note(isTrainer ? 'ok' : 'err', isTrainer ? 'Your client did not join. The session is recorded as done and you are paid into your wallet.' : 'You did not join this session. There are no refunds for missed sessions, and your trainer has been paid.'));
      } else if (code === 'trainer_absent') {
        msg.append(H.note('err', isTrainer ? 'You did not join this session. Please contact the Hun\u1ECDl\u00E1 team.' : 'Your trainer did not join. The Hun\u1ECDl\u00E1 team has been told and will contact you. You will not lose your money.'));
      }
      if (!isTrainer && (code === 'done') && !b.rating) msg.append(rateBox(b, async () => { b = await load(); result('done'); }));
      timer.textContent = '00:00:00'; label.textContent = 'This session is over.';
    };
    const settle = async (early) => {
      if (busy) return; busy = true;
      const r = await H.sb.rpc('settle_session', { p_id: b.id, p_early: !!early });
      busy = false;
      if (r.error) { msg.replaceChildren(H.note('err', H.errText(r.error))); return null; }
      settled = true; b = await load() || b; result(r.data); return r.data;
    };
    const joinBtn = h('button', { class: 'btn big', onclick: () => {
      window.open(link, '_blank', 'noopener');
      H.sb.rpc('room_checkin', { p_id: b.id }).then(async (r) => { if (r.error) H.toast(H.errText(r.error)); b = await load() || b; showWho(); });
    } }, 'Join the live session now');
    const earlyBtn = h('button', { class: 'btn ghost small', onclick: async () => { if (confirm('End the session now? You will be paid into your wallet.')) await settle(true); } }, 'End session early');
    const excuseBtn = h('button', { class: 'btn ghost small', onclick: async () => {
      if (!confirm('Use this only if your client told you in time that they cannot come. You will not be paid for this session and the team will help to move it. Continue?')) return;
      const r = await H.sb.rpc('excuse_booking', { p_id: b.id }); if (r.error) return H.toast(H.errText(r.error));
      b = await load() || b; draw();
    } }, 'Client told me they cannot come');
    const draw = () => {
      const now = Date.now();
      if (b.status === 'done') { if (!settled) { settled = true; result(b.no_show === 'client' ? 'client_absent' : 'done'); } return; }
      if (b.excused) { label.textContent = 'This session was moved by agreement.'; timer.textContent = ''; actions.replaceChildren(); msg.replaceChildren(H.note('ok', 'The Hun\u1ECDl\u00E1 team will help to find a new time for this session.')); return; }
      showWho();
      if (now < start - 15 * 60000) { label.textContent = 'The room opens in'; timer.textContent = clock(start - 15 * 60000 - now); actions.replaceChildren(...(isTrainer ? [excuseBtn] : [])); }
      else if (now < start) { label.textContent = 'The session starts in'; timer.textContent = clock(start - now); actions.replaceChildren(joinBtn, ...(isTrainer ? [excuseBtn] : [])); }
      else if (now < end) { label.textContent = 'Time left in your session'; timer.textContent = clock(end - now); actions.replaceChildren(joinBtn, ...(isTrainer && b.trainer_in && b.client_in ? [earlyBtn] : [])); }
      else if (!settled) { label.textContent = 'The session time is over'; timer.textContent = '00:00:00'; settle(false); }
    };
    draw();
    v.append(h('div', { class: 'glass card' }, h('h4', {}, 'How this works'),
      h('p', { class: 'mute' }, 'Press Join when the room opens, 15 minutes before the session. Your video call opens in a new tab. Keep this page open, it shows the countdown and records that you joined. Allow the camera and microphone when your phone or computer asks. Use headphones if you can.'),
      h('p', { class: 'mute' }, 'When the hour ends, the session is recorded as done and the trainer is paid into their wallet. This link is private to you and your ' + (isTrainer ? 'client' : 'trainer') + '. Do not share it.')));
    if (!isTrainer) v.append(H.noShowNote());
    H._roomTimer = setInterval(() => { if (!document.body.contains(head)) { clearInterval(H._roomTimer); H._roomTimer = null; return; } draw(); }, 1000);
    const poll = setInterval(async () => { if (!document.body.contains(head)) return clearInterval(poll); const nb = await load(); if (nb) { b = nb; showWho(); } }, 10000);
  };

  P.preview = (which) => {
    const v = view();
    const banner = h('div', { class: 'note info' }, 'SAMPLE ONLY. This shows what is coming. Nothing here works yet and nothing is saved.');
    if (which === 'call') {
      v.append(banner, h('div', { class: 'glass card room' },
        h('h3', {}, 'Live session room (sample)'),
        h('div', { class: 'video' }, h('div', { class: 'tile big' }, 'Trainer video'), h('div', { class: 'tile small' }, 'You')),
        h('div', { class: 'row' }, h('span', { class: 'timer' }, '00:58:12 left'), h('button', { class: 'btn ghost small', disabled: true }, 'Mute'), h('button', { class: 'btn ghost small', disabled: true }, 'Camera'), h('button', { class: 'btn small danger', disabled: true }, 'End session')),
        h('p', { class: 'mute' }, 'How it will work. You pay, then press Join at your booked time. The call lasts up to 1 hour 20 minutes for classes. When it ends, the session is recorded as done, the trainer is paid into their wallet and you rate the session.')));
    } else {
      v.append(banner, h('div', { class: 'glass card' }, h('h3', {}, 'Body check and health form (sample)'),
        h('div', { class: 'two' }, H.field('Weight (kg)', h('input', { disabled: true, placeholder: '78' })), H.field('Height (cm)', h('input', { disabled: true, placeholder: '175' }))),
        H.field('Goal', h('select', { disabled: true }, h('option', {}, 'Lose weight'), h('option', {}, 'Build muscle'), h('option', {}, 'Stay fit'))),
        h('label', { class: 'tickrow' }, h('input', { type: 'checkbox', disabled: true }), h('span', {}, 'I have a health condition my trainer should know about')),
        H.field('Doctor\u2019s report (only your trainer will see it)', h('input', { type: 'file', disabled: true })),
        h('p', { class: 'mute' }, 'Your answers will be private. Only you and the trainer you book will see them, so your trainer can plan safe sessions and track your progress.')));
    }
  };

  /* ---------- My account ---------- */
  // a short link that opens a provider by name, used by QR codes, for example #/go/FAT_HUNTER
  P.go = async function (handle) {
    const v = view();
    const r = await H.sb.from('artisans').select('id').eq('status', 'approved').ilike('display_name', handle).limit(1);
    if (r.data && r.data.length) return H.go('#/pro/' + r.data[0].id);
    v.append(H.note('err', 'We could not find that page. Please check the link.'), h('a', { class: 'btn', href: '#/' }, 'Go home'));
  };

  // My trainer. The client sees who they pay, and can change trainer.
  async function myTrainer(v) {
    const r = await H.sb.from('trainer_pins').select('*, artisans(id, display_name)').eq('member_id', H.state.user.id).is('ended_at', null).maybeSingle();
    if (r.error || !r.data) return;
    const p = r.data, a = p.artisans || {};
    const bk = await H.sb.from('bookings').select('group_id, slot_start, paid_at').eq('member_id', H.state.user.id).eq('artisan_id', p.artisan_id).in('status', ['paid', 'done_pending', 'done']).neq('mode', 'class');
    const mine = (bk.data || []).filter((b) => b.paid_at && new Date(b.paid_at).getTime() >= new Date(p.started_at).getTime() - 60000);
    const weeks = new Set(mine.map((b) => b.group_id)).size;
    const ends = new Date(new Date(p.started_at).getTime() + 28 * 86400000);
    v.append(h('div', { class: 'glass card' }, h('h3', {}, 'My trainer'),
      h('div', { class: 'line' }, h('span', {}, 'You are training with'), h('b', {}, a.display_name || '')),
      h('div', { class: 'line' }, h('span', {}, 'Started'), h('b', {}, H.fmtDate(p.started_at))),
      h('div', { class: 'line' }, h('span', {}, 'Weeks paid in your 4 week plan'), h('b', {}, Math.min(weeks, 4) + ' of 4')),
      h('div', { class: 'line' }, h('span', {}, 'Plan ends'), h('b', {}, H.fmtDate(ends.toISOString()))),
      h('p', { class: 'mute' }, 'Your payments go to this trainer.'),
      h('div', { class: 'row' }, h('a', { class: 'btn small', href: '#/pro/' + p.artisan_id }, 'Book more sessions'))));
  }

  // Phase 4. Two small cards at the top of My account for clients. Rate finished sessions, and answer the check up.
  async function rateAndCheckup(v) {
    const me = H.state.user.id;
    const ck = await H.sb.from('checkups').select('*, artisans(display_name)').eq('member_id', me).is('answered_at', null).order('sent_at', { ascending: false }).limit(1);
    if (ck.data && ck.data.length) {
      const c = ck.data[0], note = h('textarea', { rows: 2, placeholder: 'Anything you want us to know? (optional)' }), out = h('div');
      const send = async (ans) => {
        const r = await H.sb.rpc('answer_checkup', { p_id: c.id, p_answer: ans, p_note: note.value });
        if (r.error) return out.replaceChildren(H.note('err', H.errText(r.error)));
        H.toast('Thank you. We got your answer.'); card.remove();
      };
      var card = h('div', { class: 'glass card' }, h('h3', {}, 'How are your sessions going?'),
        h('p', { class: 'mute' }, 'You are training with ' + ((c.artisans && c.artisans.display_name) || 'your trainer') + '. Tell us honestly, it takes 10 seconds.'),
        note, h('div', { class: 'row' },
          h('button', { class: 'btn small', onclick: () => send('great') }, 'Going great'),
          h('button', { class: 'btn ghost small', onclick: () => send('okay') }, 'It is okay'),
          h('button', { class: 'btn ghost small', onclick: () => send('help') }, 'I need help')), out);
      v.append(card);
    }
    const rt = await H.sb.from('bookings').select('*').eq('member_id', me).eq('status', 'done').is('rating', null).order('slot_start', { ascending: false }).limit(3);
    (rt.data || []).forEach((b) => {
      const box = h('div', { class: 'glass card' }, h('h3', {}, 'Rate your session'),
        h('p', { class: 'mute' }, b.service_name + ' with ' + b.artisan_name + ', ' + H.fmtSlot(b.slot_start)));
      box.append(rateBox(b, () => box.remove()));
      v.append(box);
    });
  }

  P.me = async function () {
    const v = view(), st = H.state;
    if (!st.user) return H.go('#/login');
    v.append(h('h2', {}, 'My account'), h('p', { class: 'mute' }, (st.profile.full_name || st.user.email) + ' \u00B7 ' + st.profile.role));
    const role = H.role();
    if (role === 'member') v.append(H.noShowNote());
    if (H.alertsCard) v.append(H.alertsCard());
    if (role === 'admin') {
      v.append(h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/admin' }, 'Open admin'), h('a', { class: 'btn ghost', href: '#/fitness/personal' }, 'Book a trainer'), h('a', { class: 'btn ghost', href: '#/door/Stylist/book' }, 'Book a stylist')));
      if (st.mine) { v.append(h('h3', {}, 'My provider page')); await providerHome(v); }
    } else if (role === 'artisan') await providerHome(v);
    if (role !== 'artisan') await rateAndCheckup(v);
    await myTrainer(v);
    if (role !== 'artisan') await bodyProgress(v);
    await memberBookings(v);
    await myClasses(v);
    const pw = h('div');
    v.append(h('p', { style: 'margin-top:26px' }, h('a', { href: '#', class: 'back', onclick: (e) => { e.preventDefault(); if (pw.childNodes.length) pw.replaceChildren(); else pw.append(H.passwordCard('Change my password')); } }, 'Account settings, change password')), pw);
  };

  async function memberBookings(v) {
    const box = h('div'); v.append(h('h3', {}, 'My bookings'), box);
    const draw = async () => {
      box.replaceChildren(h('span', { class: 'mute' }, 'Loading...'));
      const r = await H.sb.from('bookings').select('*').eq('member_id', H.state.user.id).order('slot_start', { ascending: false });
      box.replaceChildren();
      if (r.error) return box.append(H.note('err', H.errText(r.error)));
      if (!r.data.length) return box.append(h('p', { class: 'mute' }, 'No bookings yet. ', h('a', { href: '#/' }, 'Open a door')));
      const byGroup = {};
      r.data.forEach((b) => (byGroup[b.group_id] = byGroup[b.group_id] || []).push(b));
      Object.values(byGroup).forEach((g) => {
        const first = g[g.length - 1];
        const unpaid = g.filter((b) => b.status === 'awaiting_payment');
        const total = unpaid.reduce((s, b) => s + b.total, 0);
        const card = h('div', { class: 'glass card bk' }, h('h4', {}, first.service_name + ' with ' + first.artisan_name), h('p', { class: 'mute' }, g.length > 1 ? g.length + ' sessions' : 'One session'));
        g.slice().reverse().forEach((b) => {
          const row = h('div', { class: 'line' }, h('span', {}, H.fmtSlot(b.slot_start)), h('span', { class: 'status s-' + b.status }, label(b.status)), h('b', {}, H.money(b.total)));
          card.append(row);
          if (b.mode === 'online' && ['paid', 'done_pending'].includes(b.status)) card.append(h('a', { class: 'btn small', href: '#/room/' + b.id }, 'Open live session room'));
          if (['paid', 'done_pending'].includes(b.status)) card.append(confirmBox(b, draw));
          if (b.status === 'done' && b.rating) card.append(h('p', { class: 'star' }, H.stars(b.rating), ' ', h('span', { class: 'mute' }, b.review || '')));
        });
        if (unpaid.length) {
          const out = h('div');
          card.append(h('div', { class: 'row' },
            h('button', { class: 'btn small', onclick: () => H.payGroup(first.group_id, total, (ok) => ok && draw()) }, 'Pay ' + H.money(H.payTotal(total)) + ' now'),
            h('button', { class: 'btn ghost small', onclick: async () => { for (const b of unpaid) { const x = await H.sb.rpc('cancel_booking', { p_id: b.id }); if (x.error) return out.append(H.note('err', H.errText(x.error))); } draw(); } }, 'Cancel unpaid')),
            h('p', { class: 'mute' }, first.accepted_at ? 'Your time is held for ' + ((H.state.settings && H.state.settings.pay_minutes) || 60) + ' minutes after ' + first.artisan_name + ' accepted.' : 'Unpaid times are held for 30 minutes.'), out);
        }
        const waiting = g.filter((b) => b.status === 'requested');
        if (waiting.length) {
          const out2 = h('div');
          card.append(h('p', { class: 'mute' }, 'Waiting for ' + first.artisan_name + ' to accept. You have not been charged. You will get an email.'),
            h('button', { class: 'btn ghost small', onclick: async () => { for (const b of waiting) { const x = await H.sb.rpc('cancel_booking', { p_id: b.id }); if (x.error) return out2.append(H.note('err', H.errText(x.error))); } draw(); } }, 'Cancel request'), out2);
        }
        if (unpaid.length && first.response_note) card.append(h('p', {}, h('b', {}, 'Note from ' + first.artisan_name + '. '), first.response_note));
        if (g.some((b) => ['declined', 'expired'].includes(b.status))) {
          const d1 = g.find((b) => ['declined', 'expired'].includes(b.status));
          card.append(h('p', { class: 'mute' }, (d1.status === 'declined' ? (first.artisan_name + ' could not take this booking.' + (d1.response_note ? ' Note from ' + first.artisan_name + '. ' + d1.response_note.replace(/[.\s]+$/, '') + '.' : '')) : (first.artisan_name + ' did not answer in time.')) + ' You were not charged.'));
          card.append(nearbyBox(d1, draw));
        }
        if (g.some((b) => ['paid', 'done_pending', 'done'].includes(b.status))) {
          const first2 = g.find((b) => ['paid', 'done_pending', 'done'].includes(b.status));
          card.append(waLink(first2));
        }
        box.append(card);
      });
    };
    await draw();
  }

  // after a decline, show other providers close to the client and let them send the same booking
  function nearbyBox(b, after) {
    const box = h('div', { class: 'nearby' }, h('h4', {}, 'Send the same booking to someone close to you'), h('span', { class: 'mute' }, 'Loading...'));
    (async () => {
      const me = await H.sb.from('artisans').select('door').eq('id', b.artisan_id).maybeSingle();
      const door = me.data && me.data.door;
      let list = [];
      try { list = door ? await H.loadProviders(door) : []; } catch (e) { /* shown below */ }
      list = list.filter((x) => x.id !== b.artisan_id);
      const km = (x) => {
        if (b.lat == null || x.base_lat == null) return null;
        const R = 6371, rad = (d) => d * Math.PI / 180, dLa = rad(x.base_lat - b.lat), dLo = rad(x.base_lng - b.lng);
        const q = Math.sin(dLa / 2) ** 2 + Math.cos(rad(b.lat)) * Math.cos(rad(x.base_lat)) * Math.sin(dLo / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(q));
      };
      list.forEach((x) => (x.km = km(x)));
      list.sort((x, y) => (x.km === null) - (y.km === null) || (x.km || 0) - (y.km || 0));
      box.replaceChildren(h('h4', {}, 'Send the same booking to someone close to you'));
      if (!list.length) return box.append(h('p', { class: 'mute' }, 'No other provider is available yet. Please try again later.'));
      list.slice(0, 5).forEach((x) => {
        const out = h('div');
        box.append(h('div', { class: 'line' }, h('span', {}, x.display_name + (x.km !== null ? ' \u00B7 about ' + Math.max(1, Math.round(x.km)) + ' km away' : '')),
          h('button', { class: 'btn small', onclick: async () => {
            out.replaceChildren();
            const r = await H.sb.rpc('rebook_booking', { p_group: b.group_id, p_artisan: x.id });
            if (r.error) return out.append(H.note('err', H.errText(r.error)));
            const row = Array.isArray(r.data) ? r.data[0] : r.data;
            await H.sb.rpc('copy_booking_programmes', { p_from: b.group_id, p_to: row.group_id });
            H.callFn({ kind: 'booking_requested', group_id: row.group_id });
            H.toast('Request sent to ' + x.display_name + '.');
            after();
          } }, 'Send request')), out);
      });
    })();
    return box;
  }

  const label = (s) => ({ requested: 'Waiting for the trainer', declined: 'Declined', expired: 'No answer, closed', awaiting_payment: 'Accepted, waiting for payment', paid: 'Paid', done_pending: 'Trainer says done', done: 'Done', cancelled: 'Cancelled' }[s] || s);
  function waLink(b) {
    const holder = h('div');
    H.sb.from('artisan_contacts').select('whatsapp').eq('artisan_id', b.artisan_id).maybeSingle().then((r) => {
      const link = H.whatsappLink(r.data && r.data.whatsapp, 'Hello, I booked ' + b.service_name + ' on Hun\u1ECDl\u00E1.');
      if (link) holder.append(h('a', { class: 'btn ghost small', href: link, target: '_blank', rel: 'noopener' }, 'Message ' + b.artisan_name + ' on WhatsApp'));
    });
    return holder;
  }
  function confirmBox(b, after) {
    let rate = 5; const rev = h('input', { placeholder: 'How was it? (optional)' }), out = h('div');
    const starsRow = h('div', { class: 'starpick' });
    const drawStars = () => { starsRow.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', class: n <= rate ? 'on' : '', onclick: () => { rate = n; drawStars(); } }, '\u2605'))); };
    drawStars();
    return h('div', { class: 'confirm' }, h('p', { class: 'mute' }, 'After your session is done, confirm it and rate it. This releases the payment to your provider.'), starsRow, rev,
      h('button', { class: 'btn small', onclick: async () => {
        const r = await H.sb.rpc('member_confirm', { p_id: b.id, p_rating: rate, p_review: rev.value });
        if (r.error) return out.append(H.note('err', H.errText(r.error)));
        H.toast('Thank you for your feedback.'); after();
      } }, 'Session done, confirm and rate'), out);
  }

  // the client's programme type is saved at the start of the booking note
  function progOf(notes) {
    const m = /^Programme type, ([^.]+)\.\s*(.*)$/s.exec(notes || '');
    return m ? { prog: m[1], rest: m[2] } : { prog: '', rest: notes || '' };
  }

  /* ---------- provider home ---------- */
  // The trainer's own clients. Built from paid bookings, so only people who paid are listed.
  // Body progress. Clients log their numbers and see a chart. The trainer sees it only if the client allows.
  const NS = 'http://www.w3.org/2000/svg';
  function weightChart(rows) {
    const pts = rows.filter((r) => r.weight_kg !== null).map((r) => ({ t: new Date(r.logged_on).getTime(), y: +r.weight_kg }));
    const W = 640, Hh = 190, L = 44, R = 18, T = 16, B = 30;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); svg.setAttribute('width', '100%'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Weight over time');
    const mk = (tag, a, txt) => { const e = document.createElementNS(NS, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (txt !== undefined) e.textContent = txt; svg.append(e); return e; };
    if (pts.length < 2) { mk('text', { x: W / 2, y: Hh / 2, fill: '#fff3c4', 'text-anchor': 'middle', 'font-size': 15 }, 'Add two or more weigh ins to see your chart.'); return svg; }
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
    const lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y));
    const pad = Math.max(0.5, (hi - lo) * 0.2), y0 = lo - pad, y1 = hi + pad;
    const X = (t) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (Hh - T - B);
    [y0 + pad, (y0 + y1) / 2, y1 - pad].forEach((v) => { mk('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: 'rgba(255,255,255,.18)' }); mk('text', { x: L - 6, y: Y(v) + 4, fill: '#fff', 'text-anchor': 'end', 'font-size': 12 }, v.toFixed(1)); });
    mk('polyline', { points: pts.map((p) => X(p.t) + ',' + Y(p.y)).join(' '), fill: 'none', stroke: '#ffd23f', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    pts.forEach((p) => mk('circle', { cx: X(p.t), cy: Y(p.y), r: 4, fill: '#ffd23f', stroke: '#0b1530', 'stroke-width': 2 }));
    const last = pts[pts.length - 1];
    mk('text', { x: Math.min(X(last.t), W - R - 4), y: Y(last.y) - 10, fill: '#fff', 'text-anchor': 'end', 'font-size': 13, 'font-weight': 700 }, last.y + ' kg');
    mk('text', { x: L, y: Hh - 8, fill: '#fff', 'font-size': 12 }, H.fmtDate(new Date(t0).toISOString()));
    mk('text', { x: W - R, y: Hh - 8, fill: '#fff', 'text-anchor': 'end', 'font-size': 12 }, H.fmtDate(new Date(t1).toISOString()));
    return svg;
  }
  const bmiOf = (w, hcm) => (w && hcm ? (w / Math.pow(hcm / 100, 2)).toFixed(1) : '');

  async function bodyProgress(v) {
    const box = h('div', { class: 'glass card' }), out = h('div');
    v.append(box);
    const draw = async () => {
      const [lg, se] = await Promise.all([
        H.sb.from('body_logs').select('*').eq('member_id', H.state.user.id).order('logged_on', { ascending: true }).order('created_at', { ascending: true }),
        H.sb.from('body_settings').select('*').eq('member_id', H.state.user.id).maybeSingle()]);
      box.replaceChildren(h('h3', {}, 'My body progress'));
      if (lg.error) { box.append(H.note('err', H.errText(lg.error) + ' Run update42.sql in Supabase first.')); return; }
      const rows = lg.data, last = rows[rows.length - 1], first = rows[0];
      if (last) {
        const bmi = bmiOf(+last.weight_kg, +last.height_cm);
        const diff = first && last && first.weight_kg && last.weight_kg && rows.length > 1 ? (last.weight_kg - first.weight_kg).toFixed(1) : null;
        box.append(h('div', { class: 'stats' },
          h('div', { class: 'glass stat' }, h('div', { class: 'sv' }, last.weight_kg ? last.weight_kg + ' kg' : '-'), h('div', { class: 'mute' }, 'Weight now')),
          h('div', { class: 'glass stat' }, h('div', { class: 'sv' }, diff === null ? '-' : (diff > 0 ? '+' : '') + diff + ' kg'), h('div', { class: 'mute' }, 'Change since the start')),
          h('div', { class: 'glass stat' }, h('div', { class: 'sv' }, bmi || '-'), h('div', { class: 'mute' }, 'BMI')),
          h('div', { class: 'glass stat' }, h('div', { class: 'sv' }, last.waist_cm ? last.waist_cm + ' cm' : '-'), h('div', { class: 'mute' }, 'Waist'))));
      }
      box.append(weightChart(rows));
      // add a new entry
      const f = {};
      const inp = (k, label, ph, type) => { f[k] = h('input', { type: type || 'number', step: '0.1', placeholder: ph || '' }); return H.field(label, f[k]); };
      f.date = h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
      f.notes = h('input', { placeholder: 'How do you feel? Anything to tell your trainer' });
      const lastH = rows.slice().reverse().find((r) => r.height_cm);
      const form = h('div', { class: 'two' }, H.field('Date', f.date), inp('weight_kg', 'Weight (kg)', 'for example 75'), inp('height_cm', 'Height (cm)', lastH ? String(lastH.height_cm) : 'for example 175'), inp('waist_cm', 'Waist (cm)'), inp('chest_cm', 'Chest (cm)'), inp('hips_cm', 'Hips (cm)'));
      if (lastH) f.height_cm.value = lastH.height_cm;
      const num = (k) => (f[k].value === '' ? null : +f[k].value);
      box.append(h('h4', {}, 'Add today\u2019s numbers'), form, H.field('Notes', f.notes),
        h('button', { class: 'btn', onclick: async () => {
          if (num('weight_kg') === null && num('waist_cm') === null && num('chest_cm') === null && num('hips_cm') === null) return out.replaceChildren(H.note('err', 'Type at least one number.'));
          const x = await H.sb.from('body_logs').insert({ member_id: H.state.user.id, logged_on: f.date.value, weight_kg: num('weight_kg'), height_cm: num('height_cm'), waist_cm: num('waist_cm'), chest_cm: num('chest_cm'), hips_cm: num('hips_cm'), notes: f.notes.value.trim() });
          if (x.error) return out.replaceChildren(H.note('err', H.errText(x.error) + ' Check the numbers are real.'));
          draw();
        } }, 'Save my numbers'), out);
      // allow the trainer to see it
      const share = h('input', { type: 'checkbox', checked: !!(se.data && se.data.share_with_trainer) });
      share.addEventListener('change', async () => { const x = await H.sb.from('body_settings').upsert({ member_id: H.state.user.id, share_with_trainer: share.checked, updated_at: new Date().toISOString() }); H.toast(x.error ? H.errText(x.error) : share.checked ? 'Your trainer can now see your progress.' : 'Your trainer can no longer see your progress.'); });
      box.append(h('label', { class: 'tickrow', style: 'margin-top:12px' }, share, h('span', {}, 'I agree that my current trainer on Hun\u1ECDl\u00E1 can see these numbers. I can switch this off at any time.')),
        h('p', { class: 'mute' }, 'Only you and, if you agree, your trainer can see this. Hun\u1ECDl\u00E1 does not share it with anyone else.'));
      if (rows.length) {
        const t = h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Date', 'Weight', 'Waist', 'Chest', 'Hips', 'BMI', ''].map((c) => h('th', {}, c)))),
          h('tbody', {}, rows.slice().reverse().slice(0, 15).map((r) => h('tr', {}, h('td', {}, H.fmtDate(r.logged_on)), h('td', {}, r.weight_kg || ''), h('td', {}, r.waist_cm || ''), h('td', {}, r.chest_cm || ''), h('td', {}, r.hips_cm || ''), h('td', {}, bmiOf(+r.weight_kg, +r.height_cm)),
            h('td', {}, h('button', { class: 'btn ghost small', onclick: async () => { if (!confirm('Delete this entry?')) return; await H.sb.from('body_logs').delete().eq('id', r.id); draw(); } }, 'Delete')))))));
        box.append(t);
      }
    };
    await draw();
  }

  // The trainer opens one client's progress. The database only answers if the client agreed.
  async function clientProgress(memberId, into) {
    into.replaceChildren(h('span', { class: 'mute' }, 'Loading...'));
    const r = await H.sb.from('body_logs').select('*').eq('member_id', memberId).order('logged_on', { ascending: true });
    if (r.error) return into.replaceChildren(H.note('err', H.errText(r.error)));
    if (!r.data.length) return into.replaceChildren(h('p', { class: 'mute' }, 'Nothing to show. Either this client has not shared their progress with you, or has not added any numbers yet.'));
    const a = r.data[0], b = r.data[r.data.length - 1];
    into.replaceChildren(weightChart(r.data), h('p', { class: 'mute' }, 'Started ' + (a.weight_kg || '-') + ' kg, now ' + (b.weight_kg || '-') + ' kg. Waist ' + (b.waist_cm || '-') + ' cm, chest ' + (b.chest_cm || '-') + ' cm, hips ' + (b.hips_cm || '-') + ' cm. Last entry ' + H.fmtDate(b.logged_on) + '.' + (b.notes ? ' Note, ' + b.notes : '')));
  }


  async function myClients(v, a) {
    const r = await H.sb.from('bookings').select('member_id, customer_name, customer_phone, slot_start, status, artisan_amount').eq('artisan_id', a.id).in('status', ['paid', 'done_pending', 'done']).order('slot_start', { ascending: false });
    if (r.error || !r.data.length) return;
    const now = Date.now(), by = {};
    r.data.forEach((b) => { const c = (by[b.member_id] = by[b.member_id] || { id: b.member_id, name: b.customer_name, phone: b.customer_phone, done: 0, upcoming: 0, next: null, last: null, earned: 0 }); c.earned += b.artisan_amount || 0; const t = new Date(b.slot_start).getTime(); if (t > now) { c.upcoming++; if (!c.next || t < new Date(c.next).getTime()) c.next = b.slot_start; } else { c.done++; if (!c.last) c.last = b.slot_start; } });
    const list = Object.values(by).sort((x, y) => (y.upcoming - x.upcoming) || String(y.last).localeCompare(String(x.last)));
    const card = h('div', { class: 'glass card' }, h('h3', {}, 'My clients (' + list.length + ')'), h('p', { class: 'mute' }, 'People who have paid to train with you.'));
    list.forEach((c) => {
      const slot = h('div');
      card.append(h('div', { class: 'line' }, h('span', {}, h('b', {}, c.name), ' ', h('span', { class: 'mute' }, c.phone)),
        h('span', { class: 'mute' }, c.upcoming ? 'Next ' + H.fmtSlot(c.next) : c.last ? 'Last ' + H.fmtSlot(c.last) : ''), h('b', {}, c.done + ' done, ' + c.upcoming + ' coming'),
        h('button', { class: 'btn ghost small', onclick: () => { if (slot.childNodes.length) slot.replaceChildren(); else clientProgress(c.id, slot); } }, 'Progress')), slot);
    });
    v.append(card);
  }

  async function providerHome(v) {
    const st = H.state;
    if (!st.mine) {
      v.append(h('p', {}, 'Welcome. Let us build your page so clients can find you.'));
      v.append(await H.editor({ display_name: st.profile.full_name || '', door: 'Stylist', status: 'pending', services: [] }, { onSaved: async () => { await H.loadMe(); H.go('#/me'); H.route(); } }));
      return;
    }
    const a = st.mine;
    const full = await H.sb.from('artisans').select('*, services(catalog_id)').eq('id', a.id).single();
    const art = full.data || a;
    v.append(h('div', { class: 'glass card' },
      h('h3', {}, art.display_name + ' ', h('span', { class: 'status s-' + art.status }, art.status === 'approved' ? 'Live' : art.status === 'pending' ? 'Waiting for approval' : art.status)),
      art.status === 'approved' ? h('p', {}, 'Clients can find you and book you.') : h('p', { class: 'mute' }, 'The Hun\u1ECDl\u00E1 team will check your page, certificate and details, then you go live.'),
      h('a', { class: 'btn ghost small', href: '#/pro/' + a.id }, 'See how clients see me'), ' ',
      art.status === 'approved' ? h('button', { class: 'btn ghost small', onclick: async () => { await H.sb.from('artisans').update({ status: 'paused' }).eq('id', a.id); await H.loadMe(); H.route(); } }, 'Pause my page') : null,
      art.status === 'paused' ? h('button', { class: 'btn small', onclick: async () => { await H.sb.from('artisans').update({ status: 'approved' }).eq('id', a.id); await H.loadMe(); H.route(); } }, 'Go live again') : null));
    // wallet
    const w = await H.sb.from('wallet_entries').select('*').eq('artisan_id', a.id).order('created_at', { ascending: false });
    const bal = (w.data || []).reduce((s, x) => s + x.amount, 0);
    const wal = h('div', { class: 'glass card wallet' }, h('h3', {}, 'My wallet'), h('div', { class: 'bal' }, H.money(bal)),
      h('p', { class: 'mute' }, 'Earnings are added when your session ends. Money is paid out every Saturday.'));
    const held = await H.sb.from('bookings').select('artisan_amount').eq('artisan_id', a.id).in('status', ['paid', 'done_pending']);
    const heldAmt = (held.data || []).reduce((x, y) => x + (y.artisan_amount || 0), 0);
    if (heldAmt > 0) wal.append(h('p', { class: 'mute' }, 'Paid by clients, waiting for the sessions to finish ' + H.money(heldAmt)));
    (w.data || []).slice(0, 12).forEach((x) => wal.append(h('div', { class: 'line' }, h('span', {}, x.kind === 'payout' ? 'Paid out' : x.note || 'Session'), h('span', { class: 'mute' }, H.fmtDate(x.created_at)), h('b', { class: x.amount < 0 ? 'neg' : '' }, (x.amount < 0 ? '-' : '+') + H.money(Math.abs(x.amount))))));
    v.append(wal);
    await myClients(v, a);
    if (art.door === 'Fitness') await trainerClasses(v, art);
    // booking requests waiting for my answer
    {
      const reqBox = h('div'); v.append(reqBox);
      const drawReq = async () => {
        reqBox.replaceChildren();
        const rq = await H.sb.from('bookings').select('*').eq('artisan_id', a.id).eq('status', 'requested').order('slot_start');
        if (rq.error || !rq.data.length) return;
        reqBox.append(h('h3', {}, 'Booking requests waiting for you'));
        const groups = {};
        rq.data.forEach((b) => (groups[b.group_id] = groups[b.group_id] || []).push(b));
        Object.values(groups).forEach((g) => {
          const f = g[0], out3 = h('div'), why = h('input', { placeholder: 'For example, I can come to your area at that time' });
          const answer = async (yes) => {
            out3.replaceChildren();
            const x = await H.sb.rpc('respond_booking', { p_group: f.group_id, p_accept: yes, p_note: why.value });
            if (x.error) return out3.append(H.note('err', H.errText(x.error)));
            H.callFn({ kind: 'booking_responded', group_id: f.group_id });
            H.toast(yes ? 'Accepted. The client has been asked to pay.' : 'Declined. The client has been told and can send the booking to someone else.');
            drawReq(); draw();
          };
          reqBox.append(h('div', { class: 'glass card bk' }, h('h4', {}, f.service_name),
            h('p', {}, f.customer_name + ' \u00B7 ', h('a', { href: 'tel:' + f.customer_phone }, f.customer_phone)),
            ...g.map((b) => h('div', { class: 'line' }, h('span', {}, H.fmtSlot(b.slot_start) + (b.programme ? ' \u00B7 ' + b.programme : '')), (a.door === 'Fitness' && H.role() !== 'admin') ? null : h('b', {}, 'You earn ' + H.money(b.artisan_amount)))),
            f.mode === 'home' ? h('p', { class: 'mute' }, f.area) : h('p', { class: 'mute' }, 'Online session'),
            progOf(f.notes).rest ? h('p', { class: 'mute' }, 'Note ' + progOf(f.notes).rest) : null,
            h('p', { class: 'mute' }, 'The client pays only after you accept.'),
            h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => answer(true) }, 'Accept'), h('button', { class: 'btn ghost small', onclick: () => answer(false) }, 'Decline')),
            H.field('Note to the client (optional). Say if you can reach their location, or why you cannot.', why), out3));
        });
      };
      await drawReq();
    }
    // my sessions
    const box = h('div'); v.append(h('h3', {}, a.door === 'Fitness' ? 'My clients and training schedule' : 'My clients and sessions'), box);
    const draw = async () => {
      box.replaceChildren();
      const r = await H.sb.from('bookings').select('*').eq('artisan_id', a.id).not('status', 'in', '(cancelled,awaiting_payment,requested,declined,expired)').order('slot_start');
      if (r.error) return box.append(H.note('err', H.errText(r.error)));
      if (!r.data.length) return box.append(h('p', { class: 'mute' }, 'No paid sessions yet.'));
      const nowMs = Date.now();
      const upcoming = r.data.filter((b) => new Date(b.slot_start).getTime() >= nowMs - 2 * 3600000);
      const earlier = r.data.filter((b) => new Date(b.slot_start).getTime() < nowMs - 2 * 3600000).reverse();
      const hideMoney = a.door === 'Fitness' && H.role() !== 'admin';   // Fitness trainers see their wallet only, not prices
      const drawOne = (b) => {
        const pn = progOf(b.notes);
        if (b.programme) pn.prog = b.programme;
        const card = h('div', { class: 'glass card bk' }, h('h4', {}, H.fmtSlot(b.slot_start) + ' \u00B7 ' + b.service_name),
          h('p', {}, b.customer_name + ' \u00B7 ', h('a', { href: 'tel:' + b.customer_phone }, b.customer_phone)),
          pn.prog ? h('p', {}, 'Programme ' + pn.prog) : null,
          b.mode === 'home' ? h('p', { class: 'mute' }, b.area + ' ') : h('p', { class: 'mute' }, 'Online session'),
          b.lat ? h('a', { href: 'https://www.google.com/maps?q=' + b.lat + ',' + b.lng, target: '_blank', rel: 'noopener' }, 'Open map pin') : null,
          pn.rest ? h('p', { class: 'mute' }, 'Note ' + pn.rest) : null,
          h('div', { class: 'line' }, h('span', { class: 'status s-' + b.status }, label(b.status)), hideMoney ? null : h('b', {}, 'You earn ' + H.money(b.artisan_amount))));
        if (b.mode === 'online') card.append(h('a', { class: 'btn small', href: '#/room/' + b.id }, 'Open live session room'), ' ');
        if (a.door === 'Fitness') card.append(healthPeek(b.member_id), ' ');
        if (b.status === 'paid') card.append(h('button', { class: 'btn small', onclick: async () => { const x = await H.sb.rpc('artisan_mark_done', { p_id: b.id }); if (x.error) H.toast(H.errText(x.error)); else draw(); } }, 'Mark session done'));
        box.append(card);
      };
      if (upcoming.length) box.append(h('h4', {}, 'Coming up, in order of time'));
      upcoming.forEach(drawOne);
      if (earlier.length) box.append(h('h4', {}, 'Earlier sessions'));
      earlier.forEach(drawOne);
    };
    await draw();
    v.append(h('h3', {}, 'My profile'));
    v.append(await H.editor(art, { onSaved: () => { H.route(); } }));
  }
})();
