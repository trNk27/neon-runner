// Wii U Pro Controller over WebHID (Chrome, Edge). Browsers do not read this pad as a normal gamepad: it speaks the Wii Remote protocol
// and hides sticks and buttons in the "extension" bytes. Layout and start-up sequence as in Linux drivers/hid/hid-wiimote-*.c.
const VID = 0x057e, PID = 0x0330, FULL = 1000, WIN = /Windows/.test(navigator.userAgent);
// [byte, bit, button in the standard gamepad order]; a cleared bit means pressed
const MAP = [[8, 128, 15], [8, 64, 13], [8, 32, 4], [8, 16, 8], [8, 8, 16], [8, 4, 9], [8, 2, 5], [9, 128, 6], [9, 64, 0], [9, 32, 2], [9, 16, 1], [9, 8, 3], [9, 4, 7], [9, 2, 14], [9, 1, 12], [10, 2, 10], [10, 1, 11]];
export const isWiiU = id => /RVL-CNT|vendor: ?057e product: ?0330|^0?57e-0?330/i.test(id);
export class WiiU {
  constructor() { this.g = null; this.onchange = () => {}; this.can = !!navigator.hid; if (!this.can) return; navigator.hid.addEventListener('connect', e => this.mine(e.device) && this.open(e.device).catch(() => {})); navigator.hid.addEventListener('disconnect', e => { if (e.device === this.d) this.lost(); }); }
  mine(d) { return d.vendorId === VID && d.productId === PID; }
  // a pad that was allowed on an earlier visit needs no click
  async resume() { if (!this.can) return; try { const d = (await navigator.hid.getDevices()).find(q => this.mine(q)); if (d) await this.open(d); } catch { /* asleep or in use: the button in the controls list still works */ } }
  async ask() { const [d] = await navigator.hid.requestDevice({ filters: [{ vendorId: VID, productId: PID }] }); if (!d) return false; await this.open(d); return true; }
  lost() { const had = !!this.g; this.d = this.g = null; if (had) this.onchange(false); }
  // Windows wants every report at full length
  send(id, ...b) { while (WIN && b.length < 21) b.push(0); return this.d.sendReport(id, new Uint8Array(b)); }
  // one byte into a controller register, then wait for its answer (0x22) or a short while
  async write(addr, v) { const b = new Array(21).fill(0); b[0] = 4; b[1] = addr >> 16 & 255; b[2] = addr >> 8 & 255; b[3] = addr & 255; b[4] = 1; b[5] = v; const ack = new Promise(r => { this.ack = r; setTimeout(r, 250); }); await this.send(0x16, ...b); await ack; }
  async open(d) {
    if (this.d === d && this.g) return; this.d = d; this.mid = null; if (!d.opened) await d.open(); d.oninputreport = e => this.read(e.reportId, new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength));
    const got = new Promise(r => { this.first = r; setTimeout(r, 1500); });
    await this.write(0xa400f0, 0x55); await this.write(0xa400fb, 0); await this.mode(); await this.send(0x11, 0x10); await got; if (!this.g) throw new Error('no data');
  }
  mode() { return this.send(0x12, 4, 0x34); }
  read(id, p) {
    if (id === 0x22) { if (p[2] === 0x16) this.ack?.(); return; } if (id === 0x20) { this.mode().catch(() => {}); return; } // a status report stops the data until the mode is set again
    const x = id === 0x34 ? p.subarray(2) : id === 0x3d ? p : null; if (!x || x.length < 11 || (x[1] | x[3] | x[5] | x[7]) & 0xf0) return;
    const s = i => (x[i] | x[i + 1] << 8) - 2048, raw = [s(0), -s(4), s(2), -s(6)]; this.mid ||= raw.map(v => Math.abs(v) < 500 ? v : 0); const fresh = !this.g;
    if (fresh) { const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); this.g = { id: 'Nintendo Wii U Pro Controller', connected: true, mapping: 'standard', digital: true, axes: [0, 0, 0, 0], buttons, vibrationActuator: { playEffect: (_, o) => this.rumble(o.duration) } }; }
    for (let i = 0; i < 4; i++) this.g.axes[i] = Math.max(-1, Math.min(1, (raw[i] - this.mid[i]) / FULL)); for (const [b, m, k] of MAP) { const on = !(x[b] & m), q = this.g.buttons[k]; q.pressed = on; q.value = on ? 1 : 0; }
    if (fresh) { this.first?.(); this.onchange(true); }
  }
  async rumble(ms) { clearTimeout(this.rt); const off = () => this.d && this.send(0x10, 0).catch(() => {}); await this.send(0x10, 1); this.rt = setTimeout(off, ms); }
}
