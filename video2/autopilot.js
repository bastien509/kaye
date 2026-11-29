// Demo autopilot for recording the Kaye video (local only, never deployed). It drives the real app
// with a visible cursor, one scene per ?scene=... URL. Every AI answer is real; nothing is mocked.
(() => {
  const scene = new URLSearchParams(location.search).get('scene') || '';
  if (!scene) return;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const byText = (sel, text) => [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().includes(text));
  async function waitFor(fn, timeout = 240000) {
    const end = performance.now() + timeout;
    while (performance.now() < end) { const v = fn(); if (v) return v; await sleep(200); }
    throw new Error('timeout');
  }
  const set = (el, st) => Object.assign(el.style, st);
  const cur = document.createElement('div');
  cur.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l16 9-7 1.6L9.6 20z" fill="#fff" stroke="#0b1533" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  set(cur, { position: 'fixed', left: '0', top: '0', zIndex: '99999', pointerEvents: 'none', transition: 'transform .7s cubic-bezier(.3,.8,.3,1)', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.45))' });
  let cx = innerWidth * 0.62, cy = innerHeight * 0.7;
  const place = () => { cur.style.transform = `translate(${cx}px,${cy}px)`; };
  async function moveTo(el, block = 'center') {
    el.scrollIntoView({ block, behavior: 'smooth' });
    await sleep(700);
    const r = el.getBoundingClientRect();
    cx = r.left + Math.min(r.width * 0.5, 80); cy = r.top + r.height * 0.55; place();
    await sleep(800);
  }
  async function click(el, pause = 600) {
    await moveTo(el);
    const rp = document.createElement('div');
    set(rp, { position: 'fixed', left: `${cx - 4}px`, top: `${cy - 4}px`, width: '16px', height: '16px', borderRadius: '50%', border: '3px solid #F5C518', zIndex: '99998', pointerEvents: 'none' });
    document.body.append(rp);
    rp.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(4)', opacity: 0 }], { duration: 600 }).onfinish = () => rp.remove();
    el.click();
    await sleep(pause);
  }
  async function typeInto(el, text) {
    await moveTo(el);
    el.focus();
    for (const ch of text) { el.value += ch; el.dispatchEvent(new Event('input', { bubbles: true })); await sleep(65); }
  }
  async function show(el, block = 'start', wait = 1400) {
    if (!el) return;
    if (block === 'start') window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 84, behavior: 'smooth' });
    else el.scrollIntoView({ block, behavior: 'smooth' });
    await sleep(wait);
  }
  const btn = (t, sel = 'button') => waitFor(() => byText(sel, t), 30000);
  const go = async (r) => { location.hash = `#${r}`; window.scrollTo(0, 0); await sleep(1800); };
  const draft = () => $('.draft');

  async function readSample(label, onConsent) {
    await go('snap');
    await click(await btn(label, '.chipbtn'), 1500);
    await click(await btn('Read this page'), 400);
    // On-device first. If Kaye asks before using the cloud, answer as the scene says.
    const r = await waitFor(() => draft() || ($('#consent')?.open && 'ask'), 300000);
    if (r === 'ask') { await sleep(2500); await click(onConsent === 'yes' ? $('#consent-yes') : $('#consent-no'), 400); await waitFor(draft, 120000); }
    await sleep(400);
    await show(draft(), 'start', 4500);
  }

  const scenes = {
    async start() {
      document.title = 'demo: start 1';
      const tryBtn = await waitFor(() => byText('button', 'Try it now') || byText('h1', 'Welcome'), 60000);
      if (tryBtn.tagName === 'BUTTON') await click(tryBtn, 2500);
      document.title = 'demo: start 2';
      await waitFor(() => byText('h1', 'Welcome'), 60000);
      await sleep(800);
      document.title = 'demo: start 3';
      const ins = [...document.querySelectorAll('.auth-card input:not([type=checkbox])')];
      await typeInto(ins[0], 'Mirlande');
      await typeInto(ins[1], 'Diri ak pwa');
      await typeInto(ins[2], 'Marché Cluny, Cap-Haïtien');
      await click(await btn('Open my notebook'), 300);
      await waitFor(() => $('.kpis'), 60000);
      await sleep(3500);
      await show($('.actions') || $('.kpis'), 'center', 3000);
      await show($('.entries'), 'start', 3500);
    },
    async today() {
      await go('home');
      await waitFor(() => $('.kpis'), 60000);
      await sleep(3500);
      await show($('.actions') || $('.kpis'), 'center', 3000);
      await show($('.entries'), 'start', 3500);
    },
    async snap() { await readSample('Sales page', 'no'); const tr = $('details.trace'); if (tr) { tr.open = true; await show(tr, 'center', 6000); } },
    async mistake() { await readSample('Page with a mistake', 'no'); await sleep(3000); },
    async note() {
      await go('note');
      await click(await btn('HT ·', '.chipbtn'), 1800);
      await click(await btn('Turn into lines'), 400);
      await waitFor(draft, 120000);
      await sleep(400);
      await show(draft(), 'start', 4000);
      const tr = $('details.trace'); if (tr) { tr.open = true; await show(tr, 'center', 5000); }
    },
    async owed() {
      await go('owed');
      await sleep(2000);
      await click(await btn('Polite reminder'), 400);
      await waitFor(() => $('.owed textarea'), 90000).catch(() => {});
      await sleep(5000);
    },
    async month() {
      await go('month');
      await sleep(3000);
      await show(byText('h2', 'Where the AI ran'), 'center', 3500);
      await click(await btn('Write the record'), 400);
      await waitFor(() => $('.summary'), 300000);
      await sleep(400);
      await show($('.summary'), 'center', 6000);
    },
  };

  window.addEventListener('load', async () => {
    document.body.append(cur); place();
    // The app renders after Firebase Auth answers; give it a moment.
    await sleep(1200);
    const fn = scenes[scene];
    if (fn) { try { await fn(); document.title = `demo done: ${scene}`; } catch (e) { document.title = `demo error: ${e.message}`; } }
  });
})();
