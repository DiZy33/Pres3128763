import gsap from "gsap";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function reveal() {
  const line = gsap.timeline();
  line
    .to(".intro .seal", { scale: 0.88, duration: 0.11 })
    .to(".intro .seal", {
      scale: 1.13,
      rotation: 14,
      opacity: 0,
      duration: 0.23,
    })
    .to(".intro h1", { opacity: 0, y: -16, duration: 0.34 }, 0.12)
    .to(
      ".intro .hinge",
      { rotationX: 180, duration: 0.56, ease: "power2.inOut" },
      0.23,
    )
    .to(".intro .envelope", { yPercent: 23, duration: 0.57 }, 0.23)
    .to(
      ".flying",
      {
        clipPath: "polygon(0 0,100% 0,100% 100%,50% 110%,0 100%)",
        duration: 0.43,
      },
      0.95,
    )
    .to(".introBG", { opacity: 0, duration: 0.72 }, 0.5)
    .to(".intro .envelope", { yPercent: 105, opacity: 0, duration: 0.48 }, 1)
    .from(".gifts h1", { y: 15, opacity: 0, duration: 0.48 }, 1.06)
    .from(
      ".gift label",
      { opacity: 0, y: 8, stagger: 0.07, duration: 0.35 },
      1.31,
    );
  const env = document
    .querySelector(".intro .envelope")!
    .getBoundingClientRect();
  gsap.utils.toArray<HTMLElement>("button.gift").forEach((el, i) => {
    const r = el.querySelector(".token")!.getBoundingClientRect();
    const x = innerWidth / 2 - r.left - r.width / 2,
      y = env.top + env.height * 0.88 - r.top - r.height / 2;
    const at = 0.6 + i * 0.085;
    line
      .fromTo(
        el,
        { x, y, scale: 0.32, rotation: (i - 1) * 12, autoAlpha: 0 },
        {
          autoAlpha: 1,
          y: y - env.height * 0.59,
          rotation: (i - 1) * 17,
          duration: 0.33,
          ease: "power1.in",
        },
        at,
      )
      .to(
        el,
        {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          ease: "back.out(1.35)",
          duration: 0.64,
        },
        at + 0.33,
      );
  });
  return line;
}
export function fly(el: HTMLElement, from: DOMRect, back = false) {
  const r = el.getBoundingClientRect();
  const tiny = {
    x: from.x + from.width / 2 - r.x - r.width / 2,
    y: from.y + from.height / 2 - r.y - r.height / 2,
    scale: Math.min(from.width / r.width, from.height / r.height),
    rotation: back ? 7 : -10,
  };
  const full = { x: 0, y: 0, rotation: 0, scale: 1 };
  return gsap.fromTo(el, back ? full : tiny, {
    ...(back ? tiny : full),
    duration: back ? 0.46 : 0.57,
    ease: back ? "power2.inOut" : "power3.out",
  });
}
