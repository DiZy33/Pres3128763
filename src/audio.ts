let context: AudioContext | undefined;
let sources: AudioBufferSourceNode[] = [];
export function hush() {
  stopDance();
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

let clip: Promise<AudioBuffer | null> | undefined;
let dance: AudioBufferSourceNode | undefined;
let generation = 0;
function stopDance() {
  generation++;
  dance?.stop();
  dance = undefined;
}
export function prepareDance() {
  try {
    const ac = (context ??= new AudioContext());
    void ac.resume().catch(() => {});
    clip ??= fetch(import.meta.env.BASE_URL + "art/dance.wav")
      .then((response) => response.arrayBuffer())
      .then((data) => ac.decodeAudioData(data))
      .catch(() => {
        clip = undefined;
        return null;
      });
  } catch {
    /* The animation also works without audio support. */
  }
}
export function playDance() {
  stopDance();
  const take = generation;
  const start = performance.now();
  const ac = context;
  if (ac && clip)
    void clip.then((buffer) => {
      if (
        !buffer ||
        take !== generation ||
        document.hidden ||
        ac.state !== "running"
      )
        return;
      const offset = (performance.now() - start) / 1000;
      if (offset >= buffer.duration) return;
      const node = ac.createBufferSource();
      node.buffer = buffer;
      node.connect(ac.destination);
      dance = node;
      node.start(0, offset);
    });
  return stopDance;
}
