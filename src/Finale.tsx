import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { reduced } from "./motion";
import "./finale.css";
import { prepareDance, playDance } from "./audio";

const art = import.meta.env.BASE_URL + "art/";
export const pouch = art + "pouch.svg";
const questions = [
  "Ты хочешь его открыть?",
  "Точно хочешь?",
  "Точно-точно?",
  "Последний раз спрашиваю… Открываем?",
];

export function Finale({
  soundEnabled,
  step,
  origin,
  close,
  advance,
  complete,
}: {
  soundEnabled: boolean;
  step: number;
  origin: DOMRect | null;
  close: () => void;
  advance: () => void;
  complete: boolean;
}) {
  const bag = useRef<HTMLImageElement>(null);
  const [play, setPlay] = useState(0);
  const final = step === 4;
  const [ready, setReady] = useState(-1);
  const animated = !reduced.matches || play > 0;
  useLayoutEffect(() => {
    if (soundEnabled && animated) prepareDance();
  }, [soundEnabled, animated, play, step]);
  useLayoutEffect(() => {
    if (soundEnabled && animated && final && ready === play) return playDance();
  }, [soundEnabled, animated, final, ready, play]);
  useLayoutEffect(() => {
    const el = bag.current!;
    if (reduced.matches) return;
    const ctx = gsap.context(() => {
      if (step === 0 && origin) {
        const r = el.getBoundingClientRect();
        gsap.from(el, {
          x: origin.left + origin.width / 2 - r.left - r.width / 2,
          y: origin.top + origin.height / 2 - r.top - r.height / 2,
          scale: origin.width / r.width,
          rotation: -14,
          duration: 0.52,
          ease: "power3.out",
        });
      } else if (!final) {
        gsap.from(el, {
          rotation: step * 5,
          y: -step * 6,
          duration: 0.55,
          ease: "elastic.out(1,.35)",
        });
      }
    });
    return () => ctx.revert();
  }, [step, origin, final]);
  return (
    <div
      className="viewer surprise"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question"
    >
      <img
        ref={bag}
        className={final ? "sack opened" : "sack"}
        src={final ? pouch + "#open" : pouch}
        alt=""
      />
      {!final ? (
        <>
          {!reduced.matches && (
            <link rel="preload" as="image" href={art + "dance.webp?take=0"} />
          )}
          <h2 id="question" aria-live="polite" key={step}>
            {questions[step]}
          </h2>
          <div className="choices">
            <button className="control yes" onClick={advance}>
              {["Да", "Точно", "Точно-точно", "Открываем!"][step]}
            </button>
            <button className="control cancel" onClick={close}>
              Пока нет
            </button>
          </div>
        </>
      ) : (
        <>
          <div
            className={ready === play ? "burst" : "burst waiting"}
            key={play}
          >
            <img
              className="dancer"
              onLoad={() => setReady(play)}
              src={art + (!animated ? "peek.webp" : "dance.webp?take=" + play)}
              alt="Хомяк посылает воздушный поцелуй"
            />
            {Array.from({ length: 16 }, (_, i) => (
              <i aria-hidden key={i} style={{ rotate: i * 22.5 + "deg" }}>
                ✦
              </i>
            ))}
          </div>
          <h2 id="question">
            {complete ? "С днём рождения!" : "Лови поцелуй!"}
          </h2>
          <div className="choices">
            <button className="control finish" onClick={close}>
              В коробку
            </button>
            <button
              className="control replay"
              onClick={() => setPlay(play + 1)}
            >
              Ещё раз
            </button>
          </div>
        </>
      )}
    </div>
  );
}
