// Kaye story video timeline (Sofia). window.render(t) draws the frame at time t (seconds) and resolves once every video is seeked.
(() => {
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    out: (x) => 1 - Math.pow(1 - x, 3),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  const lerp = (a, b, x) => a + (b - a) * x;
  const set = (el, st) => { if (typeof el === 'string') el = $(el); if (el) Object.assign(el.style, st); };
  const rise = (el, t, a, d = 0.7, dy = 40) => { const x = E.out(p(t, a, a + d)); set(el, { opacity: x, transform: `translateY(${(1 - x) * dy}px)` }); return x; };
  const pop = (el, t, a) => { const x = E.back(p(t, a, a + 0.6)); set(el, { opacity: p(t, a, a + 0.25), transform: `scale(${0.7 + 0.3 * x})` }); };
  const slide = (el, t, a, dx) => { const x = E.out(p(t, a, a + 0.9)); set(el, { opacity: x, transform: `translateX(${(1 - x) * dx}px)` }); };
  const pending = [];
  const seek = (id, time) => {
    const v = $(id); if (!v) return;
    const target = Math.max(0, Math.min(time, (v.duration || 1e9) - 0.04));
    if (Math.abs(v.currentTime - target) < 0.001 && v.readyState >= 2) return;
    pending.push(new Promise((res) => { const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); v.currentTime = target; setTimeout(res, 4000); }));
  };
  const map = (lt, pts) => {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [ta, sa] = pts[i - 1]; const [tb, sb] = pts[i]; if (lt <= tb) return lerp(sa, sb, (lt - ta) / (tb - ta)); }
    return pts[pts.length - 1][1];
  };
  const ease = (lt, pts) => {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [ta, va] = pts[i - 1]; const [tb, vb] = pts[i]; if (lt <= tb) return lerp(va, vb, E.inOut((lt - ta) / (tb - ta))); }
    return pts[pts.length - 1][1];
  };
  // camera on a 1904x910 browser recording, big Chrome view (1800x790)
  const cam = (id, y0, s = 1.5, x0 = 470, viewH = 790) => { y0 = Math.max(0, Math.min(y0, 910 - viewH / s)); set(id, { width: `${1904 * s}px`, transform: `translate(${-x0 * s}px, ${-y0 * s}px)` }); };
  const vis = (id, t, a, b) => set(id, { opacity: Math.min(p(t, a, a + 0.3), 1 - p(t, b - 0.3, b)) });
  // cartoon clip: play the 5 s clip across `play` seconds, then hold; slow push-in the whole scene
  const cartoon = (vid, lt, dur, play) => { seek(vid, map(lt, [[0, 0.05], [play, 4.95]])); set(vid, { transform: `scale(${1 + 0.07 * E.inOut(p(lt, 0, dur))})` }); };

  const S = {
    i1: [0, 21.8], c1: [21.4, 31.0], c2: [30.6, 39.0], c3: [38.6, 52.4], c4: [52.0, 57.6], s5: [57.2, 72.0],
    s6: [71.6, 80.4], s7: [80.0, 90.8], s8: [90.4, 102.0], s9: [101.6, 112.2], c5: [111.8, 120.2], s4: [119.8, 144.2], s10: [143.8, 161],
  };
  const FADE = 0.5;
  const END = 161;

  const scenes = {
    i1(t) {
      set('paper', { opacity: p(t, 0, 0.8) });
      set('margin', { transform: `scaleY(${E.out(p(t, 0.2, 1.4))})` });
      const l = E.back(p(t, 0.6, 1.4)); set('logo', { opacity: p(t, 0.6, 0.9), transform: `scale(${0.3 + 0.7 * l}) rotate(${(1 - l) * -12}deg)` });
      rise('word', t, 1.2, 0.8, 50); rise('i1t', t, 2.0, 0.8, 30);
      document.querySelectorAll('#i1p .pill').forEach((el, i) => pop(el, t, [5.2, 7.4, 9.6][i]));
      rise('i1s', t, 13.6, 0.9, 60);
    },
    c1(t) { const a = 21.4; cartoon('vc1', t - a, 9.6, 8.6); rise('c1w', t, a + 1.0, 0.7, 30); },
    c2(t) { const a = 30.6; cartoon('vc2', t - a, 8.4, 8.0); rise('c2w', t, a + 1.0, 0.7, 30); },
    c3(t) { const a = 38.6; cartoon('vc3', t - a, 13.8, 9.5); rise('c3w', t, a + 4.0, 0.7, 30); },
    c4(t) { const a = 52.0; cartoon('vc4', t - a, 5.6, 5.4); },
    s5(t) {
      const a = 57.2, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s5b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v5', map(lt, [[0, 1.0], [2.0, 6.8], [5.0, 98.6], [14.8, 112.0]]));
      cam('v5', ease(lt, [[0, 40], [1.6, 40], [2.2, 330], [5.0, 330], [5.6, 200], [10.5, 200], [11.5, 390]]));
      vis('s5speed', lt, 2.0, 5.2);
      rise('s5c1', t, a + 1.0, 0.6, 20); rise('s5c2', t, a + 8.6, 0.6, 20); rise('s5c3', t, a + 11.6, 0.6, 20);
    },
    s6(t) {
      const a = 71.6, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s6b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v6', map(lt, [[0, 16.0], [2.6, 20.4], [2.7, 21.0], [8.8, 30.0]]));
      cam('v6', ease(lt, [[0, 230], [2.6, 230], [3.1, 200], [6.5, 200], [7.5, 380]]));
      rise('s6c1', t, a + 3.4, 0.6, 20); rise('s6c2', t, a + 6.0, 0.6, 20);
    },
    s7(t) {
      const a = 80.0, lt = t - a;
      const ph = E.out(p(t, a, a + 0.9)); set('s7p', { opacity: ph, transform: `translateY(${(1 - ph) * 80}px)` });
      seek('v7', map(lt, [[0, 3.5], [10.8, 33.5]]));
      set('s7speed', { textContent: 'Shown 3× faster' }); $('s7speed').textContent = 'Shown 3× faster';
      vis('s7speed', lt, 0.8, 10.4);
      rise('s7k', t, a + 0.4); rise('s7t', t, a + 0.6, 0.8, 30);
      rise('s7c1', t, a + 1.8, 0.6, 20); rise('s7c2', t, a + 5.4, 0.6, 20); rise('s7c3', t, a + 8.2, 0.6, 20);
    },
    s8(t) {
      const a = 90.4, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s8b', { opacity: b, transform: `scale(${0.97 + 0.03 * b})` });
      seek('v8', map(lt, [[0, 9.0], [11.6, 20.6]]));
      cam('v8', ease(lt, [[0, 0], [3.5, 0], [4.4, 70], [8.0, 70], [9.0, 400]]));
      rise('s8c1', t, a + 4.0, 0.6, 20); rise('s8c2', t, a + 6.0, 0.6, 20); rise('s8c3', t, a + 8.6, 0.6, 20);
    },
    s9(t) {
      const a = 101.6, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s9b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v9a', map(lt, [[0, 7.0], [5.4, 12.4]]));
      seek('v9b', map(lt, [[5.0, 15.5], [10.6, 21.1]]));
      cam('v9a', 240);
      cam('v9b', ease(lt, [[5.0, 330], [6.6, 330], [7.4, 150]]));
      const x = p(lt, 5.0, 5.5); set('v9b', { opacity: x }); set('v9a', { opacity: 1 - x });
      $('s9url').textContent = lt < 5.2 ? 'Kaye · Who owes me' : 'Kaye · Month record';
      rise('s9c1', t, a + 1.6, 0.6, 20); rise('s9c2', t, a + 6.4, 0.6, 20); rise('s9c3', t, a + 8.8, 0.6, 20);
    },
    c5(t) { const a = 111.8; cartoon('vc5', t - a, 8.4, 8.0); rise('c5w', t, a + 3.2, 0.7, 30); },
    s4(t) {
      const a = 119.8;
      rise('s4k', t, a + 0.2); rise('s4t', t, a + 0.4, 0.8, 30);
      slide('r1', t, a + 4.0, -120); slide('r2', t, a + 7.2, -120); slide('r3', t, a + 10.4, -120);
      const c = E.out(p(t, a + 1.6, a + 2.5)); set('s4code', { opacity: c, transform: `translateY(${(1 - c) * 60}px)` });
      document.querySelectorAll('#s4code .h').forEach((h) => set(h, { background: `rgba(245,197,24,${0.18 + 0.22 * (t > a + 4 ? (0.5 + 0.5 * Math.sin((t - a) * 3)) : 0)})` }));
      const chips = document.querySelectorAll('#s4chips .chip');
      [1.0, 12.6, 15.4, 16.2, 18.2, 19.8].forEach((s, i) => pop(chips[i], t, a + s));
    },
    s10(t) {
      const a = 143.8, lt = t - a;
      seek('vc6', map(lt, [[0, 0.05], [17, 4.95]]));
      set('vc6', { transform: `scale(${1.05 + 0.05 * p(lt, 0, 17)})` });
      const e = E.out(p(lt, 0.4, 1.4)); set('s10end', { opacity: e, transform: `translateY(${(1 - e) * 40}px)` });
    },
  };

  const VO = [
    ['n1_kaye', 1.5, 17.55, 'This is Kaye: a shop notebook that reads itself. | A market vendor snaps a page of her sales notebook, | and Kaye turns it into clean books, right on her phone, even with no signal. | Two billion people run their business on paper. And paper forgets.'],
    ['n2_sofia', 22.2, 8.36, 'Meet Sofia. She sells rice, beans and oil at the market in Cap-Haïtien. | Every sale goes into a school notebook.'],
    ['n3_before', 31.4, 7.16, 'Neighbours buy on credit. | By the end of the month, nobody remembers who owes what, and the pages don’t add up.'],
    ['n4_loan', 39.4, 12.59, 'When Sofia asks for a small loan to grow her stall, | the officer asks one question: show me your sales. | All she has is a stack of wrinkled pages. The answer is no.'],
    ['n5_snap', 53.0, 18.36, 'Then Sofia starts using Kaye. At the end of the day, she photographs her notebook page. | Gemini Nano reads it right on the device: | rice, beans, oil and sugar, with every amount. | Kaye checks the math. The numbers add up, and the photo never left the device.'],
    ['n6_mistake', 72.2, 7.81, 'One evening, she writes the wrong total. | Kaye catches it and shows exactly what is off, before anything is saved.'],
    ['n7_android', 80.8, 9.64, 'On her Android phone, there is no Gemini Nano. | So Kaye asks before a photo goes to the cloud. | It is her notebook, so it is her choice.'],
    ['n8_note', 91.2, 10.53, 'Sofia can also just write what she sold, in Kreyòl. | Before the note goes to the cloud, her customers’ names are replaced on the device, | and put back when the answer returns.'],
    ['n9_month', 102.4, 9.40, 'Now she knows exactly who owes her, and sends a polite reminder. | At the end of the month, Kaye writes a clean record, from totals only.'],
    ['n10_yes', 112.6, 6.92, 'Sofia goes back to the loan officer, with her record on her phone. | This time, the answer is yes.'],
    ['n11_build', 120.6, 22.99, 'Under the hood, Kaye runs on Firebase AI Logic hybrid inference. | Photos stay on the device with Gemini Nano. | Kreyòl notes reach Gemini in the cloud only without names. | Remote Config tunes the models live, Firestore keeps the notebook offline first, | and App Check protects every AI call. One design, in Chrome and on Android.'],
    ['n12_close', 144.4, 11.15, 'Kaye. The device first, the cloud only when it should. | For Sofia, and for every vendor who keeps her business on paper. | Try it at petiht.com/kaye.'],
  ];
  const CUES = [];
  VO.forEach(([, start, dur, text]) => {
    const parts = text.split('|').map((s) => s.trim());
    const total = parts.reduce((n, s) => n + s.length, 0);
    let at = start;
    parts.forEach((s) => { const d = (dur * s.length) / total; CUES.push([at, at + d, s]); at += d; });
  });
  window.CUES = CUES; window.VO = VO; window.END = END;

  const CH = [[0, 21.6], [21.6, 120.0], [120.0, 144.0], [144.0, END]];

  window.render = async (t) => {
    pending.length = 0;
    for (const [id, [a, b]] of Object.entries(S)) {
      const el = $(id);
      if (!(t >= a && t <= b)) { el.style.opacity = 0; el.style.visibility = 'hidden'; continue; }
      el.style.visibility = 'visible';
      el.style.opacity = a === 0 ? 1 - p(t, b - FADE, b) : Math.min(p(t, a, a + FADE), 1 - p(t, b - FADE, b));
      scenes[id](t);
    }
    const cue = CUES.find(([a, b]) => t >= a && t < b);
    const cap = $('cap');
    if (cue) { cap.textContent = cue[2]; cap.style.opacity = Math.min(1, p(t, cue[0], cue[0] + 0.15), 1 - p(t, cue[1] - 0.1, cue[1])); } else cap.style.opacity = 0;
    set('chapters', { opacity: clamp(p(t, 1.0, 1.8)) * (1 - p(t, 150.0, 150.8)) });
    document.querySelectorAll('#chapters .tr i').forEach((bar, i) => { bar.style.width = `${p(t, CH[i][0], CH[i][1]) * 100}%`; });
    set('fade', { opacity: p(t, END - 1.4, END) });
    await Promise.all(pending);
    return true;
  };
  window.ready = async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('video')].map((v) => (v.readyState >= 1 ? 0 : new Promise((r) => { v.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 8000); }))));
    return true;
  };
})();
