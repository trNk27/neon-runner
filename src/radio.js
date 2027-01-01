// Live synthwave from Nightride FM (https://nightride.fm), plus track titles. The built-in synth is a station of its own and only plays when it is selected.
const HOST = 'https://stream.nightride.fm/', META = 'https://nightride.fm/meta';
export const STATIONS = [['nightride', 'Nightride FM'], ['chillsynth', 'Chillsynth FM'], ['darksynth', 'Darksynth'], ['datawave', 'Datawave FM'], ['spacesynth', 'Spacesynth FM'], ['ebsm', 'EBSM'], [null, 'Built-in synth']];
export class Radio {
  constructor(music) { this.m = music; this.i = STATIONS.length - 1; this.live = this.lost = false; this.now = {}; this.onchange = () => {}; this.n = 0; }
  get name() { return STATIONS[this.i][1]; }
  get id() { return STATIONS[this.i][0]; }
  get track() { return this.live ? this.now[this.id] || '' : ''; }
  // text for the car radio and the HUD
  get text() { return this.id ? this.live ? this.track || this.name : `${this.name} · ${this.lost ? 'no signal' : 'tuning'}` : this.name; }
  meta() { if (this.es) return; const es = this.es = new EventSource(META); es.onmessage = e => { try { for (const t of JSON.parse(e.data)) this.now[t.station] = [t.artist, t.title].filter(x => typeof x === 'string' && x).join(' – ').slice(0, 120); this.onchange(); } catch { /* keep-alive or a format change: titles are optional */ } }; }
  // let go of the current stream: it fades out, and whatever comes next starts from silence
  drop() { this.n++; clearTimeout(this.to); const { a, src, g, live } = this; this.a = this.src = this.g = null; this.live = false; if (!a) return; const end = () => { a.pause(); a.removeAttribute('src'); a.load(); src.disconnect(); g.disconnect(); }; if (!live) { end(); return; } g.gain.setTargetAtTime(0, this.m.c.currentTime, .12); setTimeout(end, 700); }
  tune(i, again) {
    this.drop(); this.back = undefined; this.i = (i + STATIONS.length) % STATIONS.length; if (!again) this.lost = false; const id = this.id, c = this.m.c; this.m.play(!id); if (!id || !c) { this.onchange(); return; }
    // an unreachable station stays selected and silent, and is tried again every now and then
    const n = this.n, fail = () => { if (n !== this.n) return; this.drop(); this.lost = true; this.to = setTimeout(() => this.tune(this.i, true), 15000); this.onchange(again ? '' : `${this.name} is not reachable right now. Trying again`); };
    const a = this.a = new Audio(); a.crossOrigin = 'anonymous'; a.preload = 'none'; a.src = `${HOST}${id}.mp3`; this.src = c.createMediaElementSource(a); const g = this.g = c.createGain(); g.gain.value = 0; this.src.connect(g).connect(this.m.master);
    a.onplaying = () => { if (n !== this.n) return; clearTimeout(this.to); this.live = true; this.lost = false; g.gain.setTargetAtTime(1.15, c.currentTime, .5); this.onchange(); }; a.onerror = fail; a.onended = fail; a.onstalled = a.onwaiting = () => { if (n === this.n) { clearTimeout(this.to); this.to = setTimeout(fail, 15000); } }; this.to = setTimeout(fail, 12000); this.meta(); a.play().catch(fail); this.onchange(); }
  next() { this.tune(this.i + 1); }
  // a live stream cannot be paused, so muting drops the connection and un-muting tunes in again
  sound(on) { if (on) { if (this.back !== undefined) this.tune(this.back); } else if (this.id) { this.back = this.i; this.drop(); } }
}
