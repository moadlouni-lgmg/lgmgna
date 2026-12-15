"use client";
import { useState } from "react";
import { page, photo } from "./paths";
import { Icon } from "./icons";
const slides = [
  {
    image: "jobsite",
    alt: "H1056 telehandler lifting a load at a construction site at sunset",
    lines: ["Aerial Lifts &", "Telehandlers"],
    description:
      "Explore our full line of electric and diesel equipment, backed by local parts and service support.",
    cta: "Explore Equipment",
    link: "products",
    caption: "H1056 Telehandler",
    detail: "telehandlers/h1056",
  },
  {
    image: "articulating",
    alt: "Articulating boom lift extended over a warehouse yard",
    lines: ["Articulating", "Boom Lifts"],
    description:
      "Reach over obstacles and into tight work areas with electric and diesel boom lifts.",
    cta: "View Boom Lifts",
    link: "products/articulating-boom-lifts",
    caption: "Articulating Boom Lifts",
    detail: "products/articulating-boom-lifts",
  },
  {
    image: "mast",
    alt: "A vertical mast lift next to an industrial building",
    lines: ["Vertical", "Mast Lifts"],
    description:
      "Find a compact electric lift for narrow aisles, warehouses and indoor maintenance.",
    cta: "View Mast Lifts",
    link: "products/vertical-mast-lifts",
    caption: "Vertical Mast Lifts",
    detail: "products/vertical-mast-lifts",
  },
];
export function Hero() {
  const [index, setIndex] = useState(0);
  const s = slides[index];
  function move(by: number) {
    setIndex((i) => (i + by + slides.length) % slides.length);
  }
  return (
    <section
      className={"hero hero-" + s.image}
      aria-label="Featured equipment"
      aria-roledescription="carousel"
    >
      <picture key={s.image}>
        <source media="(max-width: 720px)" srcSet={photo(s.image, true)} />
        <img fetchPriority="high" alt={s.alt} src={photo(s.image)} />
      </picture>
      <div className="shell hero-inner">
        <div className="hero-copy" aria-live="polite" aria-atomic="true">
          <div className="kicker">LGMG North America</div>
          <h1>
            {s.lines[0]}
            <br />
            {s.lines[1]}
          </h1>
          <p>{s.description}</p>
          <a className="btn" href={page(s.link)}>
            {s.cta}
            <Icon />
          </a>
        </div>
        <div className="hero-controls">
          <div
            className="progress"
            aria-label={"Image " + (index + 1) + " of 3"}
          >
            0{index + 1}
            <span>
              <i style={{ transform: "translateX(" + index * 100 + "%)" }} />
            </span>
            03
          </div>
          <a className="caption" href={page(s.detail)}>
            {s.caption}
            <Icon name="external" size={18} />
          </a>
          <button aria-label="Previous slide" onClick={() => move(-1)}>
            <Icon name="left" />
          </button>
          <button aria-label="Next slide" onClick={() => move(1)}>
            <Icon />
          </button>
        </div>
      </div>
    </section>
  );
}
