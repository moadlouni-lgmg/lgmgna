"use client";
import { useState, useEffect, useRef } from "react";
import { Icon } from "./icons";
import { page, photo, base, type Entry, type Section } from "./paths";
export function Header({ sections }: { sections: Section[] }) {
  const [menu, setMenu] = useState(""),
    [mobile, setMobile] = useState(false),
    [q, setQ] = useState("");
  const [items, setItems] = useState<Entry[]>([]),
    [failed, setFailed] = useState(false);
  const header = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const close = () => {
    setMenu("");
    setMobile(false);
  };
  useEffect(() => {
    function away(e: Event) {
      if (!header.current?.contains(e.target as Node)) close();
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, []);
  async function openSearch() {
    close();
    setQ("");
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
    if (items.length) return;
    setFailed(false);
    try {
      const r = await fetch(base + "/search.json");
      if (!r.ok) throw Error();
      setItems(await r.json());
    } catch {
      setFailed(true);
    }
  }
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const words = q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
  const results = items
    .filter((i) =>
      words.every((w) =>
        normalize(i.title + " " + i.topic + " " + (i.keywords ?? "")).includes(
          w,
        ),
      ),
    )
    .sort(
      (a, b) =>
        Number(normalize(b.title).startsWith(normalize(q))) -
        Number(normalize(a.title).startsWith(normalize(q))),
    );
  const popular = items.filter((i) =>
    [
      "products",
      "parts-order",
      "service",
      "manuals-parts-bulletins",
      "warranty-registration",
      "brochure",
    ].includes(i.slug),
  );
  const shown = words.length ? results : popular;
  return (
    <header className="site-header" ref={header}>
      <div className="shell nav-row">
        <a href={page()} aria-label="LGMG North America home">
          <img className="logo" alt="LGMG" src={photo("logo")} />
        </a>
        <nav
          aria-label="Main"
          id="nav"
          className={mobile ? "main-nav open" : "main-nav"}
        >
          {sections.map(({ label, links }, i) => (
            <div key={label} className="menu">
              <button
                aria-expanded={menu === label}
                aria-controls={"menu" + i}
                onClick={() => setMenu(menu === label ? "" : label)}
              >
                {label}
                <Icon name="down" size={16} />
              </button>
              <div id={"menu" + i} className="dropdown" hidden={menu !== label}>
                {links.map((l) => (
                  <a key={l.slug} href={page(l.slug)}>
                    {l.title}
                    <Icon size={16} />
                  </a>
                ))}
              </div>
            </div>
          ))}
          <a href={page("contact")}>Contact</a>
        </nav>
        <button
          className="search-btn"
          onClick={openSearch}
          aria-label="Search site"
        >
          <Icon name="search" size={23} />
        </button>
        <a className="btn nav-cta" href={page("Sales-Inquiry")}>
          Request a Quote
          <Icon name="external" />
        </a>
        <button
          className="menu-btn"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-controls="nav"
          aria-expanded={mobile}
          onClick={() => {
            setMobile(!mobile);
            setMenu("");
          }}
        >
          <Icon name={mobile ? "close" : "menu"} size={25} />
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label="Search LGMG"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="search-inner">
          <div className="search-field">
            <Icon name="search" size={26} />
            <input
              type="search"
              aria-label="Search"
              placeholder="Search models, parts and resources"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && shown[0])
                  window.location.assign(page(shown[0].slug));
                if (e.key === "ArrowDown" && shown.length) {
                  e.preventDefault();
                  dialog.current
                    ?.querySelector<HTMLElement>(".results a")
                    ?.focus();
                }
              }}
            />
            <button
              aria-label="Close search"
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <p role="status">
            {failed
              ? "Search is unavailable. Please try again."
              : !items.length
                ? "Loading…"
                : !words.length
                  ? "Quick links"
                  : !results.length
                    ? "No matches. Try a model number or “service”."
                    : results.length +
                      " result" +
                      (results.length === 1 ? "" : "s")}
          </p>
          <div
            className="results"
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const current = e.target as HTMLElement;
              const next =
                e.key === "ArrowDown"
                  ? current.nextElementSibling
                  : current.previousElementSibling;
              if (next instanceof HTMLElement) next.focus();
              else if (e.key === "ArrowUp")
                dialog.current?.querySelector("input")?.focus();
            }}
          >
            {shown.map((i) => (
              <a href={page(i.slug)} key={i.slug}>
                <span>{i.title}</span>
                <small>{i.topic}</small>
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      </dialog>
    </header>
  );
}
