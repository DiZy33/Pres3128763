import { useLayoutEffect, useRef } from "react";
import { letter } from "./content/letter";
import { photos, keeps, strip } from "./content/card";
import type { State } from "./progress";
const base = import.meta.env.BASE_URL;
export function Art({ name }: { name: string }) {
  return (
    <img
      draggable="false"
      alt=""
      className={name}
      src={base + "art/" + name + ".webp"}
    />
  );
}
function Sprig() {
  return (
    <svg
      className="sprig"
      viewBox="0 0 120 60"
      fill="none"
      stroke="currentColor"
      strokeWidth=".9"
    >
      <path d="M5 5Q39 36 109 52M32 24Q46 25 65 18M53 34Q64 46 79 48M81 44Q93 41 99 30M19 16L25 5" />
      {[
        [11, 11],
        [26, 20],
        [39, 27],
        [54, 33],
        [67, 39],
        [80, 44],
        [97, 49],
        [44, 23],
        [58, 20],
        [89, 40],
        [65, 43],
      ].map(([x, y], i) => (
        <g
          key={i}
          transform={
            "translate(" + x + " " + y + ") rotate(" + (i % 2 ? 34 : -14) + ")"
          }
        >
          <path
            fill="currentColor"
            d="M0 0Q-8 -3 -7 -10Q0 -7 0 0M0 0Q-6 6 -12 3Q-7 -1 0 0"
          />
        </g>
      ))}
      <circle cx="67" cy="17" r="2" />
      <circle cx="100" cy="29" r="2" />
      <circle cx="25" cy="4" r="2" />
    </svg>
  );
}
export function Envelope({ open = false, mini = false }) {
  return (
    <span
      className={"envelope " + (mini ? "mini" : "") + (open ? " open" : "")}
    >
      <span className="hinge">
        <span className="flap">
          <Sprig />
          <Sprig />
        </span>
      </span>
      {open && (
        <span className="peek">
          {letter[0].text}
          <Sprig />
        </span>
      )}
      <span className="pocket">
        <span className="bottom" />
        {open && <Sprig />}
      </span>
      {!open && <Art name="seal" />}
    </span>
  );
}
export function Photo({ id, full = false }: { id: string; full?: boolean }) {
  if (id === "labubu" && !full)
    return <span className="labubuCard">Лабубу ♡</span>;
  return photos[id] ? (
    <span className="print">
      <img
        className={["p01", "p03", "p04"].includes(id) ? "wide" : "tall"}
        draggable="false"
        src={base + "photos/" + id + (full ? "" : "-sm") + ".webp"}
        alt={photos[id]}
        style={{
          objectPosition:
            id === "p04" ? "80% top" : id === "p01" ? "40% center" : "center",
        }}
      />
    </span>
  ) : (
    <Art name={id} />
  );
}
export function Reading({
  s,
  record,
  fold,
}: {
  s: State;
  record: (patch: Partial<State>) => void;
  fold: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ribbon = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!,
      rail = ribbon.current!;
    let anchor = s.paragraph,
      fraction = s.fraction;
    const paras = Array.from(el.querySelectorAll("p"));
    function capture() {
      const p =
        paras.filter((p) => p.offsetTop <= el.scrollTop + 1).pop() ?? paras[0];
      anchor = p.id;
      fraction = Math.max(0, (el.scrollTop - p.offsetTop) / p.offsetHeight);
      record({
        paragraph: anchor,
        fraction,
        ...(el.scrollHeight - el.scrollTop - el.clientHeight < 3
          ? { letterSeen: true }
          : {}),
      });
    }
    function restore() {
      const p = paras.find((p) => p.id === anchor) ?? paras[0];
      el.scrollTop = p.offsetTop + fraction * p.offsetHeight;
      capture();
    }
    rail.scrollTop = rail.scrollLeft = s.strip;
    let disposed = false;
    const observer = new ResizeObserver(restore);
    const p = paras.find((p) => p.id === anchor) ?? paras[0];
    el.scrollTop = p.offsetTop + fraction * p.offsetHeight;
    document.fonts.ready.then(() => {
      if (disposed) return;
      restore();
      observer.observe(el);
      observer.observe(paras[0]);
      el.addEventListener("scroll", capture);
    });
    return () => {
      disposed = true;
      observer.disconnect();
      el.removeEventListener("scroll", capture);
    };
  }, []);
  return (
    <>
      <article className="sheet">
        <div className="prose" ref={ref} tabIndex={0}>
          {letter.map((p) => (
            <p key={p.id} id={p.id}>
              {p.text}
            </p>
          ))}
        </div>
        <button onClick={fold}>Свернуть письмо</button>
      </article>
      <div
        className="strip"
        ref={ribbon}
        tabIndex={0}
        onScroll={(e) =>
          record({
            strip: e.currentTarget.scrollTop + e.currentTarget.scrollLeft,
          })
        }
      >
        {strip.map((id) => (
          <Photo key={id} id={id} />
        ))}
      </div>
    </>
  );
}
export function Detail({ id, note }: { id: string; note?: string }) {
  if (note)
    return (
      <div className="wish">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} />
        ))}
        <span>{note}</span>
      </div>
    );
  return (
    <>
      <Photo id={id} full />
      {keeps[id] && <div className="tag">{keeps[id].wish}</div>}
    </>
  );
}
