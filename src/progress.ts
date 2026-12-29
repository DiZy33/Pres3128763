import { items, notes } from "./content/card.ts";
import { letter } from "./content/letter.ts";
export const key = "Pres3128763:progress:v1";
const scenes = [
  "intro",
  "gifts",
  "letter",
  "reading",
  "bouquet",
  "box",
] as const;
export type Scene = (typeof scenes)[number];
export function normalize(raw: any) {
  const r = raw?.version === 1 ? raw : {};
  const scene: Scene = scenes.includes(r.scene) ? r.scene : "intro";
  const valid = (xs: unknown, ids: string[]) =>
    Array.isArray(xs)
      ? Array.from(new Set<string>(xs.filter((x) => ids.includes(x))))
      : [];
  const placed = valid(r.placed, items);
  const unlocked = placed.length === items.length;
  const allowed =
    scene === "bouquet"
      ? Object.keys(notes)
      : scene === "box"
        ? unlocked
          ? [...items, "pouch"]
          : items
        : [];
  const active: string | null = allowed.includes(r.active) ? r.active : null;
  const number = (n: unknown) =>
    typeof n === "number" && Number.isFinite(n) ? Math.max(0, n) : 0;
  return {
    version: 1,
    scene,
    active,
    readNotes: valid(r.readNotes, Object.keys(notes)),
    placed,
    step: active === "pouch" ? Math.min(4, Math.floor(number(r.step))) : 0,
    finished:
      unlocked && (r.finished === true || (active === "pouch" && r.step === 4)),
    sound: r.sound !== false,
    letterSeen: r.letterSeen === true,
    paragraph: letter.find((p) => p.id === r.paragraph)?.id ?? letter[0].id,
    fraction: Math.min(1, number(r.fraction)),
    strip: number(r.strip),
    collection: number(r.collection),
    opened: r.opened === true,
  };
}
export type State = ReturnType<typeof normalize>;
export function close(s: State): State {
  if (!s.active) return s;
  if (s.active === "pouch") return { ...s, active: null, step: 0 };
  const list = s.scene === "box" ? "placed" : "readNotes";
  return { ...s, active: null, [list]: [...new Set([...s[list], s.active])] };
}
export function load() {
  try {
    return normalize(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return normalize(null);
  }
}
export function save(s: State) {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* In-memory state remains available */
  }
}
