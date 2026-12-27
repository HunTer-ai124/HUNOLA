/* Hunola main. Router, start up, password reset handling. */
(function () {
  const H = window.H, h = H.h;

  // if someone opens the app from a reset email link, Supabase sends this event
  let recovery = false;

  H.route = async function () {
    if (H._roomTimer) { clearInterval(H._roomTimer); H._roomTimer = null; }
    const v = H.$('#view');
    v.replaceChildren();
    window.scrollTo(0, 0);
    const hash = (location.hash || '#/').replace(/^#\/?/, '');
    const parts = hash.split('/');
    const P = H.pages;
    if (parts[0] !== 'admin') H.track('page', '/' + parts.slice(0, 2).join('/'));
    try {
      // reset link opened, send the person to the new password box and keep them there
      if (recovery) { recovery = false; if (location.hash !== '#/reset') { location.hash = '#/reset'; return; } }
      switch (parts[0]) {
        case '': return await P.home();
        case 'door': return await P.door(decodeURIComponent(parts[1] || ''), parts[2] || '');
        case 'fitness': return await P.fitness(parts[1] || '');
        case 'go': return await P.go(decodeURIComponent(parts[1] || ''));
        case 'pro': { const [pid, qs] = (parts[1] || '').split('?'); return await P.pro(pid, new URLSearchParams(qs || '').get('svc')); }
        case 'login': return P.login();
        case 'signup': return P.signup(decodeURIComponent(parts[1] || ''));
        case 'join': return P.join();
        case 'forgot': return P.forgot();
        case 'reset': return P.reset();
        case 'me': return await P.me();
        case 'community': return await P.community(decodeURIComponent(parts[1] || ''));
        case 'health': return await P.health();
        case 'notifications': return await P.notifications();
        case 'policy': case 'contact': return P.policy();
        case 'class': return await P.class(parts[1] || '');
        case 'room': return await P.room(parts[1] || '');
        case 'admin': return await P.admin();
        case 'preview': return P.preview(parts[1]);
        default: return v.append(H.note('err', 'We could not find that page.'), h('a', { class: 'btn', href: '#/' }, 'Go home'));
      }
    } catch (e) {
      v.append(H.note('err', 'Something went wrong on this page. ' + H.errText(e)));
    }
  };

  H.drawFooter = function () {
    const f = H.$('#socialfoot'); if (!f) return;
    f.replaceChildren();
    const st = H.state.settings;
    const l = H.socialLinks({ instagram: st.social_instagram, x: st.social_x, linkedin: st.social_linkedin, facebook: st.social_facebook, tiktok: st.social_tiktok }, 'socials foot');
    if (l) f.append(l);
    f.append(h('p', { class: 'mute' }, h('a', { href: '#/policy' }, 'Refunds, delivery and contact')));
    if (H.role() === 'guest') f.append(h('p', { class: 'mute' }, h('a', { href: '#/join' }, 'Trainer or stylist? Join Hun\u1ECDl\u00E1')));
  };

  async function start() {
    H.startSlides();
    if (H.needSetup) {
      H.$('#view').append(H.note('err', 'The site is not connected to its database yet. Open site/config.js and paste your Supabase URL and key.'));
      return;
    }
    H.sb.auth.onAuthStateChange(async (event) => {
      if (event === 'PASSWORD_RECOVERY') { recovery = true; await H.loadMe(); H.drawNav(); H.route(); }
      if (event === 'SIGNED_OUT') { await H.loadMe(); H.drawNav(); }
    });
    await H.loadMe();
    try { await H.loadBasics(); } catch (e) { /* the pages show their own errors */ }
    H.drawNav();
    H.drawFooter();
    window.addEventListener('hashchange', H.route);
    H.route();
  }
  document.addEventListener('DOMContentLoaded', start);
})();

// every glass card gets the see through silver look, also the ones drawn later
(function () {
  const mark = () => document.querySelectorAll('.glass:not(.clear)').forEach((e) => e.classList.add('clear'));
  try { new MutationObserver(mark).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* old browser, ignore */ }
  mark();
})();
