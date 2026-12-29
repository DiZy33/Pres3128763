let context: AudioContext | undefined;
let sources: AudioBufferSourceNode[] = [];
export function hush() {
  sources.forEach((s) => s.stop());
  sources = [];
}
export function rustle(kind = "paper") {
  try {
    const ac = (context ??= new AudioContext());
    void ac.resume().catch(() => {});
    const rate = ac.sampleRate;
    const duration = kind === "wax" ? 0.17 : kind === "note" ? 0.68 : 0.4;
    const b = ac.createBuffer(1, Math.floor(rate * duration), rate);
    const data = b.getChannelData(0);
    let low = 0,
      gain = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        x = t / duration;
      const noise = Math.random() * 2 - 1;
      low += 0.22 * (noise - low);
      if (i % Math.ceil(rate * 0.009) === 0) gain = Math.random() ** 2;
      data[i] =
        kind === "wax"
          ? (low * 0.52 + Math.sin(820 * t) * 0.16) * Math.exp(-34 * t)
          : low *
            (0.07 + 0.24 * gain) *
            Math.sin(Math.PI * x) *
            (0.7 + 0.3 * Math.sin(t * (kind === "note" ? 52 : 19)));
    }
    const s = ac.createBufferSource();
    s.buffer = b;
    s.connect(ac.destination);
    if (sources.length >= 2) sources.shift()?.stop();
    sources.push(s);
    s.onended = () => {
      sources = sources.filter((x) => x !== s);
    };
    s.start();
  } catch {
    /* Silent playback */
  }
}
