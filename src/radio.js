// Live synthwave from Nightride FM (https://nightride.fm), plus track titles. Falls back to the built-in synth when offline.
const HOST = 'https://stream.nightride.fm/', META = 'https://nightride.fm/meta';
export const STATIONS = [['nightride', 'Nightride FM'], ['chillsynth', 'Chillsynth FM'], ['darksynth', 'Darksynth'], ['datawave', 'Datawave FM'], ['spacesynth', 'Spacesynth FM'], ['ebsm', 'EBSM'], [null, 'Built-in synth']];
export class Radio {
  constructor(music) { this.m = music; this.i = STATIONS.length - 1; this.live = false; this.now = {}; this.onchange = () => {}; this.n = 0; }
  get name() { return STATIONS[this.i][1]; }
  get id() { return STATIONS[this.i][0]; }
  get track() { return this.live ? this.now[this.id] || '' : ''; }
  // text for the car radio and the HUD
  get text() { return this.id ? this.live ? this.track || this.name : `${this.name} · tuning` : this.name; }
  meta() { if (this.es) return; const es = this.es = new EventSource(META); es.onmessage = e => { try { for (const t of JSON.parse(e.data)) this.now[t.station] = [t.artist, t.title].filter(x => typeof x === 'string' && x).join(' – ').slice(0, 120); this.onchange(); } catch { /* keep-alive or a format change: titles are optional */ } }; }
  drop() { this.n++; clearTimeout(this.to); if (this.a) { this.a.pause(); this.a.removeAttribute('src'); this.a.load(); this.src.disconnect(); this.a = this.src = null; } this.live = false; this.m.synth = true; }
  tune(i, auto) {
    this.drop(); this.i = (i + STATIONS.length) % STATIONS.length; const id = this.id, c = this.m.c; if (!id || !c) { this.onchange(); return; } const n = this.n; const fail = () => { if (n !== this.n) return; const was = this.name; this.drop(); this.i = STATIONS.length - 1; this.onchange(auto ? '' : `${was} is not reachable. Playing the built-in synth`); };
    const a = this.a = new Audio(); a.crossOrigin = 'anonymous'; a.preload = 'none'; a.src = `${HOST}${id}.mp3`; this.src = c.createMediaElementSource(a); if (!this.g) { this.g = c.createGain(); this.g.gain.value = 1.15; this.g.connect(this.m.master); } this.src.connect(this.g);
    a.onplaying = () => { if (n !== this.n) return; clearTimeout(this.to); this.live = true; this.m.synth = false; this.onchange(); }; a.onerror = fail; a.onended = fail; a.onstalled = a.onwaiting = () => { if (n === this.n) { clearTimeout(this.to); this.to = setTimeout(fail, 15000); } }; this.to = setTimeout(fail, 12000); this.meta(); a.play().catch(fail); this.onchange(); }
  next() { this.tune(this.i + 1); }
  // a live stream cannot be paused, so muting drops the connection and un-muting tunes in again
  sound(on) { if (on) { if (this.back !== undefined) { this.tune(this.back); this.back = undefined; } } else if (this.id) { this.back = this.i; const i = this.i; this.drop(); this.i = i; } }
}
