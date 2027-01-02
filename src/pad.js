// Game controllers. Any pad the browser reports in the standard layout works; labels follow the brand of the one in use.
import { WiiU, isWiiU } from './wiiu.js';
import { makeTouch } from './touch.js';
const DROID = /Android/.test(navigator.userAgent); // Android's own driver turns a Wii U Pro Controller into a normal gamepad
const NAMES = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS'] };
export const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
// round dead zone, then a curve that is gentle around the centre
const stick = (x, y) => { const l = Math.hypot(x, y); if (l < .14) return [0, 0]; const k = Math.min(1, (l - .14) / .82), g = (k * .45 + k * k * .55) / l; return [x * g, y * g]; };
export class Pad {
  constructor() { this.was = []; this.now = []; this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0; this.on = false; this.used = false; this.kind = 'xbox'; this.onuse = () => {}; this.quiet = 0; this.wii = new WiiU(); this.touch = makeTouch(B); }
  // reads the pad once per frame; hit(i) is true only on the frame a button goes down
  poll(dt = 1 / 60) {
    const all = [this.wii.g, ...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length >= 10 && (DROID || !isWiiU(g.id))), real = all.find(q => q.mapping === 'standard') || all[0], busy = real && (this.used || real.buttons.some(b => b.pressed) || real.axes.slice(0, 4).some(v => Math.abs(v) > .3)), g = this.g = this.touch.on && !busy ? this.touch.g : real; this.was = this.now; this.on = !!g;
    if (!g) { this.now = []; this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0; return; }
    const v = i => g.buttons[i]?.value || 0; this.now = g.buttons.map(b => b.pressed || b.value > .5); [this.lx, this.ly] = stick(g.axes[0] || 0, g.axes[1] || 0); [this.rx, this.ry] = stick(g.axes[2] || 0, g.axes[3] || 0); const t = x => x < .06 ? 0 : (x - .06) / .94; const L = t(v(6)), R = t(v(7)), soft = (a, b) => g.digital ? a + Math.max(-dt * 7, Math.min(dt * 3.2, b - a)) : b; this.lt = soft(this.lt, L); this.rt = soft(this.rt, R); // on/off triggers are eased in
    if (this.id !== g.id) { this.id = g.id; this.kind = /054c|sony|playstation|dualsense|dualshock/i.test(g.id) ? 'ps' : /057e|nintendo|joy-?con|pro controller/i.test(g.id) ? 'nin' : 'xbox'; this.was = this.now; if (this.used) this.onuse(); }
    if (!this.used && !g.touch && (this.now.some(Boolean) || this.lx || this.ly || this.rx || this.ry)) { this.used = true; this.onuse(); }
  }
  hit(i) { return !!this.now[i] && !this.was[i]; }
  get any() { return this.now.some((b, i) => b && !this.was[i]); }
  down(i) { return !!this.now[i]; }
  idle() { if (this.used) { this.used = false; this.onuse(); } }
  name(i) { return NAMES[this.kind][i] || ['D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'][i - 12]; }
  rumble(strong, weak, ms) { const t = performance.now(); if (!this.used || t < this.quiet) return; this.quiet = t + ms * .8; try { this.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* no motors */ } }
}
