import { createRoot } from "react-dom/client";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { items, keeps, notes, photos, strip } from "./content/card";
import { Art, Detail, Envelope, Photo, Reading } from "./objects";
import {
  normalize,
  load,
  save,
  close,
  type State,
  type Scene,
} from "./progress";
import { hush, rustle } from "./audio";
import { fly, reduced, reveal } from "./motion";
import "@fontsource/great-vibes/400.css";
import "@fontsource/lora/400.css";
import "@fontsource/marck-script/400.css";
import "./style.css";
import { Finale, pouch } from "./Finale";
gsap.registerPlugin(useGSAP);
const gifts = ["letter", "bouquet", "box"] as const;
const labels = ["Письмо", "Букет", "Коробка воспоминаний"];
const initial = load();
const depth = (s: State) =>
  s.scene === "intro" || s.scene === "gifts"
    ? 0
    : s.scene === "reading" || s.active
      ? 2
      : 1;
const locationState = (s: State) => ({
  card: true,
  scene: s.scene,
  active: s.active,
  depth: depth(s),
});
if (!history.state?.card || history.state.depth !== depth(initial)) {
  history.replaceState(
    locationState({
      ...initial,
      scene: depth(initial) ? "gifts" : initial.scene,
      active: null,
    }),
    "",
  );
  if (depth(initial))
    history.pushState(
      locationState({
        ...initial,
        scene: initial.scene === "reading" ? "letter" : initial.scene,
        active: null,
      }),
      "",
    );
  if (depth(initial) === 2) history.pushState(locationState(initial), "");
}
function App() {
  const [s, set] = useState(initial);
  const live = useRef(s),
    prev = useRef<State | null>(null);
  const [opening, show] = useState(false);
  const source = useRef<DOMRect | null>(null);
  const scene = s.scene;
  const active = s.active;
  const done = [s.letterSeen, s.readNotes.length === 6, s.finished];
  function record(p: Partial<State>) {
    live.current = { ...live.current, ...p };
    save(live.current);
  }
  function change(p: Partial<State>, pop = false) {
    const old = live.current;
    prev.current = old;
    record(p);
    const next = live.current;
    if (!pop) {
      const diff = depth(next) - depth(old);
      if (diff > 0) history.pushState(locationState(next), "");
      else if (diff < 0) history.go(diff);
      else history.replaceState(locationState(next), "");
    }
    set(next);
  }
  function sound(kind?: string) {
    if (live.current.sound) rustle(kind);
  }
  function go(to: Scene) {
    if (opening) return;
    sound(to === "box" ? "wax" : "paper");
    source.current =
      document.querySelector(".peek")?.getBoundingClientRect() ?? null;
    change({
      ...close(live.current),
      scene: to,
      opened: live.current.opened || to === "box",
    });
  }
  function open(id: string, el: HTMLElement) {
    if (live.current.active) return;
    source.current = el.getBoundingClientRect();
    sound(scene === "bouquet" && !s.readNotes.includes(id) ? "note" : "paper");
    change({
      active: id,
      step: id === "pouch" && live.current.finished ? 4 : 0,
    });
  }
  function back() {
    if (live.current.active) {
      sound();
      change(close(live.current));
    } else if (depth(live.current))
      go(live.current.scene === "reading" ? "letter" : "gifts");
  }
  useLayoutEffect(() => {
    function pop(e: PopStateEvent) {
      const r = e.state;
      if (!r?.card) return;
      const now = live.current;
      if (now.scene === r.scene && now.active === r.active) return;
      source.current = null;
      change({ ...close(now), scene: r.scene, active: r.active }, true);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") back();
    }
    function skip() {
      gsap.globalTimeline.getChildren().forEach((t) => t.progress(1));
    }
    function hidden() {
      if (document.hidden) {
        hush();
        skip();
      }
    }
    window.addEventListener("popstate", pop);
    window.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", hidden);
    reduced.addEventListener("change", skip);
    window.addEventListener("resize", skip);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", hidden);
      reduced.removeEventListener("change", skip);
      window.removeEventListener("resize", skip);
    };
  }, []);
  useGSAP(
    () => {
      const old = prev.current;
      if (!old) {
        if (active)
          document.querySelector<HTMLElement>(".viewer button")?.focus();
        return;
      }
      if (opening) {
        const tl = reveal();
        tl.eventCallback("onComplete", () => {
          prev.current = null;
          show(false);
        });
        return;
      }
      const focus = (query: string) =>
        document
          .querySelector<HTMLElement>(query)
          ?.focus({ preventScroll: true });
      if (active) {
        focus(".viewer button");
        if (
          active !== "pouch" &&
          active !== "labubu" &&
          !reduced.matches &&
          source.current
        ) {
          fly(document.querySelector(".moving")!, source.current);
          if (scene === "bouquet" && !old.readNotes.includes(active)) {
            gsap.from(".wish i", {
              rotationY: (i) => (i % 2 ? 82 : -82),
              xPercent: (i) => (2.5 - i) * 92,
              rotationX: (i) => (i % 2 ? 38 : -38),
              filter: "brightness(.5)",
              duration: 0.64,
              stagger: 0.025,
              ease: "power2.inOut",
            });
            gsap.from(".wish span", {
              opacity: 0,
              delay: 0.49,
              duration: 0.32,
            });
          }
        }
        return;
      }
      if (old.active && scene === old.scene) {
        const target = document.getElementById(old.active);
        if (target) {
          target.scrollIntoView({ block: "nearest" });
          target.focus({ preventScroll: true });
          if (
            old.active !== "pouch" &&
            old.active !== "labubu" &&
            !reduced.matches
          ) {
            const clone = document.querySelector<HTMLElement>(".landing")!;
            gsap.set(clone, { visibility: "visible" });
            const t = fly(
              clone.querySelector(".moving")!,
              target.getBoundingClientRect(),
              true,
            );
            gsap.from(target, { opacity: 0, duration: 0.14, delay: 0.34 });
            t.eventCallback("onComplete", () => {
              clone.style.visibility = "hidden";
            });
          }
        }
        return;
      }
      focus(
        scene === "gifts"
          ? ".gift." + (old.scene === "reading" ? "letter" : old.scene)
          : "main button,main [tabindex]",
      );
      if (reduced.matches) return;
      const enter = (selector: string, vars: gsap.TweenVars) =>
        gsap.from(selector, {
          opacity: 0,
          duration: 0.62,
          ease: "power3.out",
          ...vars,
        });
      if (scene === "gifts") enter("button.gift", { y: 26, stagger: 0.045 });
      if (scene === "letter") {
        enter(".mail", { y: 110, rotation: -7 });
        enter(".collage .print", { y: -45, stagger: 0.08, rotation: 0 });
      }
      if (scene === "reading") {
        if (source.current)
          fly(document.querySelector(".sheet")!, source.current);
        enter(".strip", { x: 130 });
      }
      if (scene === "bouquet") {
        enter(".bouquet>.flowers", { y: -100, scale: 0.66, duration: 0.8 });
        enter(".note", {
          x: (i) => (i < 3 ? -120 : 120),
          rotation: 55,
          stagger: 0.055,
        });
      }
      if (scene === "box") {
        enter("section.box", { scale: 0.75, y: 40 });
        if (!old.opened)
          gsap.fromTo(
            ".lid",
            {
              xPercent: 78,
              yPercent: 10,
              scale: 1.04,
              rotation: 17,
              z: 45,
              zIndex: 8,
            },
            {
              keyframes: [
                { scale: 1.13, yPercent: -14, duration: 0.22 },
                { xPercent: -18, yPercent: -8, rotation: 0, duration: 0.41 },
                {
                  zIndex: -1,
                  xPercent: 0,
                  yPercent: 0,
                  z: -5,
                  scale: 1,
                  duration: 0.23,
                },
              ],
              delay: 0.3,
            },
          );
      }
    },
    { dependencies: [scene, active, opening], revertOnUpdate: true },
  );
  const remaining = items.filter((id) => !s.placed.includes(id));
  const item = (id: string) => (
    <button
      id={id}
      style={{
        visibility: id === active ? "hidden" : "visible",
      }}
      key={id}
      aria-label={photos[id] || keeps[id].title}
      onClick={(e) => open(id, e.currentTarget)}
    >
      <Photo id={id} />
    </button>
  );
  const controls = (
    <>
      {scene === "gifts" && !opening && (
        <button
          className="restart back control"
          onClick={() => {
            hush();
            source.current = null;
            change({ ...normalize(null), sound: live.current.sound });
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7" />
          </svg>
          Начать сначала
        </button>
      )}
      {depth(s) > 0 && (
        <button className="back control" onClick={() => go("gifts")}>
          <svg viewBox="0 0 24 24">
            <path d="M21 12H3m8-8-8 8 8 8" />
          </svg>
          К подаркам
        </button>
      )}
      <button
        className="sound control"
        aria-label={s.sound ? "Выключить звук" : "Включить звук"}
        onClick={() => {
          hush();
          record({ sound: !live.current.sound });
          set(live.current);
        }}
      >
        <svg viewBox="0 0 24 24">
          <path d="M3 9h4l5-4v14l-5-4H3Z" />
          <path
            d={
              s.sound
                ? "M16 8Q20 12 16 16M19 5Q26 12 19 19"
                : "M16 9l6 6m0-6-6 6"
            }
          />
        </svg>
      </button>
    </>
  );
  const last = prev.current?.active;
  return (
    <div className={"stage " + scene + "BG"}>
      {(scene === "intro" || opening) && <div className="introBG" />}
      <div className="sparkles" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i}>✧</i>
        ))}
      </div>
      {!active && controls}
      <main inert={!!active}>
        {(scene === "intro" || opening) && (
          <section className="intro">
            <h1>С днём рождения!</h1>
            <button
              className="start"
              aria-label="Открыть конверт"
              disabled={opening}
              onClick={() => {
                if (live.current.scene !== "intro") return;
                sound("wax");
                show(!reduced.matches);
                change({ scene: "gifts" });
              }}
            >
              <Envelope />
            </button>
          </section>
        )}
        {scene === "gifts" && (
          <section
            className={"gifts " + (opening ? "flying" : "")}
            inert={opening}
          >
            <h1>Это тебе</h1>
            {gifts.map((g, i) => (
              <button
                key={g}
                className={
                  "gift " + g + (i === done.indexOf(false) ? " hint" : "")
                }
                onClick={() => go(g)}
              >
                <span className="token">
                  {i === 0 ? (
                    <Envelope mini />
                  ) : (
                    <Art name={i === 1 ? "flowers" : "gift"} />
                  )}
                </span>
                <label>
                  {labels[i]}
                  {done[i] && <span aria-label="Просмотрено"> ✦</span>}
                </label>
              </button>
            ))}
          </section>
        )}
        {scene === "letter" && (
          <section className="letter">
            <button
              className="mail"
              aria-label="Прочитать письмо"
              onClick={() => go("reading")}
            >
              <Envelope open />
            </button>
            <div className="collage">
              {strip.slice(0, 4).map((id) => (
                <Photo key={id} id={id} />
              ))}
            </div>
          </section>
        )}
        {scene === "reading" && <Reading s={s} fold={back} record={record} />}
        {scene === "bouquet" && (
          <section className="bouquet">
            <Art name="flowers" />
            {Object.entries(notes).map(([id, text], i) => (
              <button
                key={id}
                id={id}
                style={{ visibility: id === active ? "hidden" : "visible" }}
                className={"note " + (s.readNotes.includes(id) ? "flat" : "")}
                aria-label={
                  "Записка " +
                  (i + 1) +
                  (s.readNotes.includes(id) ? ", прочитана" : "")
                }
                onClick={(e) => open(id, e.currentTarget)}
              >
                {s.readNotes.includes(id) ? (
                  <span>{text}</span>
                ) : (
                  <Art name="ball" />
                )}
              </button>
            ))}
          </section>
        )}
        {scene === "box" && (
          <section className="box">
            <div className="chest">
              <div className="lid">
                <Art name="gift" />
              </div>
              <div className="floor" />
              {!remaining.length ? (
                <button
                  id="pouch"
                  aria-label={
                    s.finished ? "Повторить сюрприз" : "Открыть мешочек"
                  }
                  style={{
                    visibility: active === "pouch" ? "hidden" : "visible",
                  }}
                  onClick={(e) => open("pouch", e.currentTarget)}
                >
                  <img src={pouch} alt="" />
                </button>
              ) : (
                <div className="fan">
                  {items.map((id) =>
                    s.placed.includes(id) ? (
                      <span key={id} aria-hidden />
                    ) : (
                      item(id)
                    ),
                  )}
                </div>
              )}
              <div className="lip" />
            </div>
            <div
              className="collection"
              ref={(el) => {
                if (el && s.collection) el.scrollTop = s.collection;
              }}
              onScroll={(e) =>
                record({ collection: e.currentTarget.scrollTop })
              }
            >
              {s.placed.map(item)}
            </div>
          </section>
        )}
      </main>
      {active === "pouch" ? (
        <Finale
          soundEnabled={s.sound}
          step={s.step}
          origin={source.current}
          close={back}
          advance={() => {
            const step = s.step + 1;
            sound(step === 4 ? "wax" : "paper");
            change({ step, finished: step === 4 });
          }}
          complete={s.letterSeen && s.readNotes.length === 6}
        />
      ) : active ? (
        <div
          className={active === "labubu" ? "viewer still" : "viewer"}
          role="dialog"
          aria-modal="true"
          aria-label={notes[active] ? "Пожелание" : "Воспоминание"}
        >
          <div className="detail">
            <div className="moving">
              <Detail id={active} note={notes[active]} />
            </div>
          </div>
          <button className="dismiss control" onClick={back}>
            {notes[active] || s.placed.includes(active)
              ? "Закрыть"
              : "Положить рядом"}
          </button>
          {controls}
        </div>
      ) : (
        last &&
        last !== "labubu" &&
        last !== "pouch" &&
        scene === prev.current?.scene && (
          <div className="detail landing" aria-hidden>
            <div className="moving">
              <Detail id={last} note={notes[last]} />
            </div>
          </div>
        )
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
