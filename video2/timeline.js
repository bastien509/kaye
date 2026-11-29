// Kaye demo timeline. window.render(t) draws the frame at time t (seconds) and resolves once every video is seeked.
// Deterministic: the renderer screenshots each frame at 30 fps. Footage is real app recordings (px/*.mp4).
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
  // piecewise-linear map from scene time to source time
  const map = (lt, pts) => {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [ta, sa] = pts[i - 1]; const [tb, sb] = pts[i]; if (lt <= tb) return lerp(sa, sb, (lt - ta) / (tb - ta)); }
    return pts[pts.length - 1][1];
  };
  // eased keyframes: [[lt, value], ...] → smooth move between keyframes, hold outside
  const ease = (lt, pts) => {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [ta, va] = pts[i - 1]; const [tb, vb] = pts[i]; if (lt <= tb) return lerp(va, vb, E.inOut((lt - ta) / (tb - ta))); }
    return pts[pts.length - 1][1];
  };
  // camera on a 1904x910 browser recording: show source from (x0, y0) at zoom s, so app text is large and sharp
  const cam = (id, s, x0, y0, viewH = 790) => { y0 = Math.max(0, Math.min(y0, 910 - viewH / s)); set(id, { width: `${1904 * s}px`, transform: `translate(${-x0 * s}px, ${-y0 * s}px)` }); };
  const vis = (id, t, a, b) => set(id, { opacity: Math.min(p(t, a, a + 0.3), 1 - p(t, b - 0.3, b)) });

  const S = {
    s1: [0, 6.8], s2: [6.4, 19.2], s3: [18.8, 30.4], s4: [30.0, 57.8], s5: [57.4, 79.0],
    s6: [78.6, 94.2], s7: [93.8, 111.4], s8: [111.0, 126.4], s9: [126.0, 142.6], s10: [142.2, 165],
  };
  const FADE = 0.5;
  const END = 165;

  const scenes = {
    s1(t) {
      set('paper', { opacity: p(t, 0, 0.8) });
      set('margin', { transform: `scaleY(${E.out(p(t, 0.2, 1.4))})` });
      const l = E.back(p(t, 0.8, 1.6)); set('logo', { opacity: p(t, 0.8, 1.1), transform: `scale(${0.3 + 0.7 * l}) rotate(${(1 - l) * -12}deg)` });
      rise('word', t, 1.5, 0.8, 60); rise('tag', t, 2.3, 0.9, 30);
      set('s1', { transform: `scale(${1 + 0.05 * E.inOut(p(t, 5.6, 6.8))})` });
    },
    s2(t) {
      const a = 6.4;
      rise(document.querySelector('#s2 .kicker'), t, a + 0.2); rise(document.querySelector('#s2 .title'), t, a + 0.4, 0.9, 50);
      rise('st1', t, a + 1.6, 0.8, 70); rise('st2', t, a + 5.2, 0.8, 70); rise('st3', t, a + 8.6, 0.8, 70);
      $('n1').textContent = (2 * E.out(p(t, a + 1.7, a + 3.2))).toFixed(1).replace('.0', '').replace(/^2$/, '≈ 2');
    },
    s3(t) {
      const a = 18.8;
      rise('s3k', t, a + 0.3); rise('s3t', t, a + 0.5, 0.8, 30);
      slide('s3b', t, a + 0.6, -140); slide('s3p', t, a + 0.9, 140);
      seek('v3b', map(t - a, [[0, 1.0], [11.6, 12.6]]));
      seek('v3p', map(t - a, [[0, 0.3], [11.6, 10.9]]));
    },
    s4(t) {
      const a = 30.0;
      rise('s4k', t, a + 0.2); rise('s4t', t, a + 0.4, 0.8, 30);
      slide('r1', t, a + 3.2, -120); slide('r2', t, a + 7.0, -120); slide('r3', t, a + 11.5, -120);
      const c = E.out(p(t, a + 1.6, a + 2.5)); set('s4code', { opacity: c, transform: `translateY(${(1 - c) * 60}px)` });
      document.querySelectorAll('#s4code .h').forEach((h) => set(h, { background: `rgba(245,197,24,${0.18 + 0.22 * (t > a + 4 ? (0.5 + 0.5 * Math.sin((t - a) * 3)) : 0)})` }));
      const chips = document.querySelectorAll('#s4chips .chip');
      const at = [1.0, 13.6, 17.4, 18.2, 20.6, 22.0];
      chips.forEach((ch, i) => pop(ch, t, a + at[i]));
    },
    s5(t) {
      const a = 57.4, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s5b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v5', map(lt, [[0, 1.0], [5.0, 6.8], [9.0, 98.6], [21.6, 111.2]]));
      cam('v5', 1.5, 470, ease(lt, [[0, 40], [3.6, 40], [4.8, 330], [9.0, 330], [9.8, 200], [14.2, 200], [15.4, 390]]));
      vis('s5speed', lt, 5.0, 9.2);
      rise('s5k', t, a + 0.5); rise('s5t', t, a + 0.7, 0.8, 30);
      rise('s5c1', t, a + 3.5, 0.6, 20); rise('s5c2', t, a + 11.6, 0.6, 20); rise('s5c3', t, a + 14.8, 0.6, 20);
    },
    s6(t) {
      const a = 78.6, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s6b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v6', map(lt, [[0, 6.5], [3.0, 16.0], [7.4, 20.4], [7.5, 21.0], [15.6, 31.0]]));
      cam('v6', 1.5, 470, ease(lt, [[0, 330], [2.6, 330], [3.2, 230], [7.4, 230], [7.9, 200], [11.6, 200], [12.6, 380]]));
      vis('s6speed', lt, 0.2, 3.1);
      rise('s6k', t, a + 0.5); rise('s6t', t, a + 0.7, 0.8, 30);
      rise('s6c1', t, a + 8.0, 0.6, 20); rise('s6c2', t, a + 11.0, 0.6, 20);
    },
    s7(t) {
      const a = 93.8, lt = t - a;
      const ph = E.out(p(t, a, a + 0.9)); set('s7p', { opacity: ph, transform: `translateY(${(1 - ph) * 80}px)` });
      seek('v7', map(lt, [[0, 1.5], [17.6, 35.5]]));
      vis('s7speed', lt, 1.0, 17.2);
      rise('s7k', t, a + 0.4); rise('s7t', t, a + 0.6, 0.8, 30);
      rise('s7c1', t, a + 3.0, 0.6, 20); rise('s7c2', t, a + 8.4, 0.6, 20); rise('s7c3', t, a + 12.2, 0.6, 20);
    },
    s8(t) {
      const a = 111.0, lt = t - a;
      const b8 = E.out(p(t, a, a + 0.8)); set('s8b', { opacity: b8, transform: `scale(${0.97 + 0.03 * b8})` });
      seek('v8', map(lt, [[0, 7.5], [15.4, 22.9]]));
      cam('v8', 1.5, 470, ease(lt, [[0, 0], [6.0, 0], [6.9, 70], [10.4, 70], [11.4, 400]]));
      rise('s8k', t, a + 0.6);
      rise('s8c1', t, a + 4.6, 0.6, 20); rise('s8c2', t, a + 9.6, 0.6, 20); rise('s8c3', t, a + 12.0, 0.6, 20);
    },
    s9(t) {
      const a = 126.0, lt = t - a;
      const b = E.out(p(t, a, a + 0.8)); set('s9b', { opacity: b, transform: `scale(${0.96 + 0.04 * b})` });
      seek('v9a', map(lt, [[0, 5.5], [7.4, 12.9]]));
      seek('v9b', map(lt, [[7.0, 14.0], [16.6, 23.6]]));
      cam('v9a', 1.5, 470, ease(lt, [[0, 90], [3.6, 90], [4.6, 240]]));
      cam('v9b', 1.5, 470, ease(lt, [[7.0, 330], [10.4, 330], [11.4, 150]]));
      const x = p(lt, 7.0, 7.5); set('v9b', { opacity: x }); set('v9a', { opacity: 1 - x });
      $('s9url').textContent = lt < 7.2 ? 'Kaye · Who owes me' : 'Kaye · Month record';
      rise('s9k', t, a + 0.5); rise('s9t', t, a + 0.7, 0.8, 30);
      rise('s9c1', t, a + 2.0, 0.6, 20); rise('s9c2', t, a + 8.4, 0.6, 20); rise('s9c3', t, a + 12.4, 0.6, 20);
    },
    s10(t) {
      const a = 142.2, lt = t - a;
      const d = E.out(p(t, a, a + 1.0));
      const g = E.inOut(p(lt, 7.0, 8.2));
      set('s10b', { opacity: d * (1 - g), transform: `translateX(${(1 - d) * -80 - g * 400}px) scale(${1 - 0.15 * g})` });
      set('s10p', { opacity: d * (1 - g), transform: `translateX(${(1 - d) * 80 + g * 400}px) scale(${1 - 0.15 * g})` });
      seek('v10a', map(lt, [[0, 24], [8.2, 40]])); seek('v10b', map(lt, [[0, 15], [8.2, 24]]));
      const e = E.out(p(lt, 7.8, 8.8)); set('s10end', { opacity: e, transform: `translateY(${(1 - e) * 40}px)` });
    },
  };

  // ---------------- captions (split from the narration, timed by length) ----------------
  const VO = [
    ['v1_hook', 1.2, 17.32, "In the markets of Cap-Haïtien, a vendor's bank is a school notebook. | Sales on one page, credit for the neighbours on another. | Credit gets forgotten, and when a lender asks for a sales record, | there is nothing clean to show. Two billion people work like this."],
    ['v2_meet', 19.4, 9.17, 'Meet Kaye: notebook, in Kreyòl. | It reads the notebook for her, in Chrome and on Android, | and it keeps working with no signal.'],
    ['v3_firebase', 30.8, 22.67, 'Kaye is built on Firebase AI Logic hybrid inference. | Photos run only on the device, with Gemini Nano. | Kreyòl notes go to Gemini in the cloud, | but only after customer names are swapped out on the device. | Remote Config tunes the models and the tolerance live. | Firestore keeps the books offline first, and App Check protects every AI call.'],
    ['v4_nano', 58.2, 17.01, 'Here is Chrome on a laptop with Gemini Nano. | She picks a page of her notebook, and Kaye reads it right on the device: | four lines, with quantities, prices and amounts. | Then it checks every line and the page total. | The numbers add up. Nothing was sent.'],
    ['v5_mistake', 79.4, 13.71, 'Small models make mistakes, so Kaye never trusts one blindly. | On this page, the total is wrong. | The arithmetic check catches it and shows exactly what is off, | and the photo still stays on the device.'],
    ['v6_android', 94.6, 15.88, 'This Android phone has no Gemini Nano, so Kaye asks first. | A photo cannot have names removed, so it is her choice. | With a yes, Gemini in the cloud reads it in about six seconds, | and the same check flags the same error.'],
    ['v7_note', 111.8, 13.48, 'She can also just write it, in Kreyòl. | Before the note leaves the device, Madan Pòl and Jean become C1 and C2. | The cloud turns it into five lines, and the names come back on the device.'],
    ['v8_month', 126.8, 14.52, 'Who owes me keeps track of credit, with a polite reminder. | And at the end of the month, Kaye writes a clean record for a lender, | in her language, from totals only. | It keeps records. It never gives financial advice.'],
    ['v9_close', 143.0, 12.43, 'Kaye. The device first. | The cloud only when it should, with only what it needs. | In Chrome and on Android, built with Firebase. | Try it at petiht.com/kaye.'],
  ];
  const CUES = [];
  VO.forEach(([, start, dur, text]) => {
    const parts = text.split('|').map((s) => s.trim());
    const total = parts.reduce((n, s) => n + s.length, 0);
    let at = start;
    parts.forEach((s) => { const d = (dur * s.length) / total; CUES.push([at, at + d, s]); at += d; });
  });
  window.CUES = CUES; window.VO = VO; window.END = END;

  const CH = [[0, 30.0], [30.0, 57.4], [57.4, 142.2], [142.2, END]];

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
    set('chapters', { opacity: clamp(p(t, 6.6, 7.4)) * (1 - p(t, 149.6, 150.4)) });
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
