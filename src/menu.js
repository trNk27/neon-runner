// The menu and the garage. Works with the keyboard, the mouse and a controller.
import { controls } from './controls.js';
const esc = t => String(t).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;'), wrap = (a, n) => ((a % n) + n) % n;
export function buildMenu(A, root) {
  const { S, SPECS, PAINTS, B, pad } = A, el = document.createElement('div'); el.id = 'menu'; el.className = 'hide'; root.append(el);
  let page = null, sel = 0, back = [], rep = 0, was = 0;
  const top = k => Math.max(...SPECS.map(q => q.drive[k])), low = k => Math.min(...SPECS.map(q => q.drive[k])), bar = (t, k) => `<label>${t}<i><u style="width:${30 + 70 * (SPECS[S.car].drive[k] - low(k)) / (top(k) - low(k))}%"></u></i></label>`;
  // the same things as on the right edge, plus the radio. Whatever changes the view closes the menu first
  const all = controls(A).map(r => r.shut ? { ...r, go: () => { close(); r.go(); } } : r), radio = [{ t: 'Radio', v: () => A.radio.name, step: d => A.DO.radio(d) }, { t: 'Music volume', v: () => Math.round(A.music.vol * 100) + '%', step: d => A.music.setVol(A.music.vol + d * .1) }], at = all.findIndex(r => r.id === 'photo'), list = [...all.slice(0, at), ...radio, ...all.slice(at)];
  const PAGES = {
    main: () => ({ h: 'Menu', rows: [{ t: 'Back to driving', go: close }, ...list.filter(r => !r.show || r.show())] }),
    cars: () => { const Q = SPECS[S.car]; return { h: 'Cars', sub: `<b>${Q.jp}</b>${Q.about}<div class="bars">${bar('Top speed', 'vmax')}${bar('Acceleration', 'acc')}${bar('Grip', 'grip')}${bar('Steering', 'steer')}${bar('Weight', 'mass')}</div>`, rows: [{ t: 'Car', v: () => SPECS[S.car].name, step: d => A.choose(wrap(S.car + d, SPECS.length)) }, { t: 'Paint', v: () => PAINTS[S.paint][0], step: d => A.choose(S.car, wrap(S.paint + d, PAINTS.length)) }, { t: 'Done', go: goBack, big: true }] }; },
  };
  let P = null; const draw = () => { P = PAGES[page](); sel = Math.min(sel, P.rows.length - 1); el.dataset.page = page; const y = el.firstChild?.scrollTop || 0; el.innerHTML = `<div><h2>${P.h}</h2>${P.sub ? `<div class="sub">${P.sub}</div>` : ''}<ul>${P.rows.map((r, i) => `<li data-i="${i}" class="${i === sel ? 'on' : ''}${r.big ? ' big' : ''}"><span>${typeof r.t === 'function' ? r.t() : r.t}</span>${r.step ? '<button type="button" tabindex="-1" data-d="-1" aria-label="Previous">◀</button>' : '<s></s>'}<em>${r.v ? esc(r.v()) : ''}</em>${r.step ? '<button type="button" tabindex="-1" data-d="1" aria-label="Next">▶</button>' : '<s></s>'}<small>${r.k ? pad.used ? r.b === undefined ? '' : typeof r.b === 'string' ? r.b : pad.name(r.b) : r.k : ''}</small></li>`).join('')}</ul></div>`; el.firstChild.scrollTop = y; el.querySelector('li.on')?.scrollIntoView({ block: 'nearest' }); };
  function open(p) { if (page) back.push([page, sel]); page = p; sel = 0; draw(); el.classList.remove('hide'); A.menuChanged(); }
  function close() { page = null; back = []; el.classList.add('hide'); A.menuChanged(); }
  function goBack() { const b = back.pop(); if (!b) return close(); [page, sel] = b; draw(); A.menuChanged(); }
  const move = d => { sel = wrap(sel + d, P.rows.length); draw(); }, step = d => { const r = P.rows[sel]; if (r.step) { r.step(d); if (page) draw(); } }, go = () => { const r = P.rows[sel]; if (r.step) return step(1); const p = page; r.go(); if (page === p) draw(); };
  el.onclick = e => { const l = e.target.closest('li'); if (!l) { if (page === 'main' && e.target === el) close(); return; } sel = +l.dataset.i; const d = e.target.dataset.d; if (d) step(+d); else go(); };
  el.onpointermove = e => { const l = e.target.closest('li'); if (l && +l.dataset.i !== sel) { sel = +l.dataset.i; el.querySelectorAll('li').forEach((q, i) => q.classList.toggle('on', i === sel)); } };
  return { el, open, close, get page() { return page; }, draw: () => page && draw(),
    key(c) { ({ ArrowUp: () => move(-1), KeyW: () => move(-1), ArrowDown: () => move(1), KeyS: () => move(1), ArrowLeft: () => step(-1), KeyA: () => step(-1), ArrowRight: () => step(1), KeyD: () => step(1), Enter: go, Space: go, Escape: goBack, Backspace: goBack })[c]?.(); },
    // the stick repeats while it is held, the D-pad does not
    pad(dt) { const h = i => pad.hit(i); if (h(B.UP)) return move(-1); if (h(B.DOWN)) return move(1); if (h(B.LEFT)) return step(-1); if (h(B.RIGHT)) return step(1); if (h(B.A)) return go(); if (h(B.B)) return goBack(); if (h(B.MENU)) return close();
      const x = pad.lx, y = pad.ly, d = Math.abs(y) > .45 && Math.abs(y) > Math.abs(x) ? (y > 0 ? 2 : -2) : Math.abs(x) > .45 ? (x > 0 ? 1 : -1) : 0; if (!d) { was = 0; return; } if (d !== was) rep = .38; else if ((rep -= dt) > 0) return; else rep = .13; was = d; Math.abs(d) === 2 ? move(d / 2) : step(d); } };
}
