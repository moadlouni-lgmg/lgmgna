"use client";
import { useState, useRef } from "react";
import { Icon } from "./icons";
import { page, photo, type Choice, type Family } from "./paths";
export function Catalog({
  models,
  families,
  family,
}: {
  models: Choice[];
  families: Family[];
  family?: string;
}) {
  const [power, setPower] = useState(""),
    [type, setType] = useState(""),
    [q, setQ] = useState(""),
    [comp, setComp] = useState<Choice[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const matches = models.filter(
    (m) =>
      (!type || m.family === type) &&
      (!power || m.energy === power) &&
      (m.code + " " + m.name)
        .toLowerCase()
        .replaceAll("-", "")
        .includes(q.trim().toLowerCase().replaceAll("-", "")),
  );
  function reset() {
    setPower("");
    setType("");
    setQ("");
  }
  const keys = Array.from(new Set(comp.flatMap((m) => Object.keys(m.specs))));
  return (
    <>
      <div className="filters">
        <label>
          <Icon name="search" size={21} />
          <input
            aria-label="Search models"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="Search by model"
          />
        </label>
        {!family && (
          <select
            value={type}
            aria-label="Equipment family"
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All equipment</option>
            {families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        )}
        {new Set(models.map((m) => m.energy)).size > 1 && (
          <select
            value={power}
            aria-label="Power source"
            onChange={(e) => setPower(e.target.value)}
          >
            <option value="">All power sources</option>
            <option>Electric</option>
            <option>Diesel</option>
          </select>
        )}
        {(q || power || type) && (
          <button onClick={reset}>
            Reset <Icon name="close" size={17} />
          </button>
        )}
        <span aria-live="polite">
          {matches.length} model{matches.length !== 1 ? "s" : ""}
        </span>
      </div>
      {!matches.length && (
        <div className="empty">
          No models match those filters.{" "}
          <button onClick={reset}>Show all models</button>
        </div>
      )}
      <div className="model-grid">
        {matches.map((m) => {
          const checked = comp.includes(m);
          return (
            <article className="model-card" key={m.code}>
              <a href={page(m.slug)}>
                <div className="model-shot">
                  <img src={photo(m.photo, true)} alt="" loading="lazy" />
                </div>
                <div className="model-head">
                  <h2>{m.code}</h2>
                  <Icon />
                </div>
                <p>{m.name}</p>
                <dl>
                  {Object.entries(m.specs)
                    .filter(([key]) => /Height|Capacity/.test(key))
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
              </a>
              <label>
                <input
                  type="checkbox"
                  disabled={!checked && comp.length === 3}
                  checked={checked}
                  onChange={() =>
                    setComp(
                      checked ? comp.filter((x) => x !== m) : [...comp, m],
                    )
                  }
                />{" "}
                Compare<span className="sr"> {m.code}</span>
              </label>
            </article>
          );
        })}
      </div>
      {comp.length > 0 && (
        <div className="compare-bar">
          <span>{comp.map((m) => m.code).join(" · ")}</span>
          <button onClick={() => setComp([])}>Clear</button>
          <button
            disabled={comp.length < 2}
            className="btn"
            onClick={() => dialog.current?.showModal()}
          >
            {comp.length === 1
              ? "Select another model"
              : "Compare " + comp.length + " models"}
            <Icon />
          </button>
        </div>
      )}
      <dialog className="comparison" aria-label="Model comparison" ref={dialog}>
        <div className="section-title">
          <h2>Compare models</h2>
          <button
            aria-label="Close comparison"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Specifications</th>
                {comp.map((m) => (
                  <th scope="col" key={m.code}>
                    <a href={page(m.slug)}>
                      {m.code}
                      <Icon size={16} />
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  {comp.map((m) => (
                    <td key={m.code}>{m.specs[k] || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Check each model’s spec sheet for full ratings and operating limits.
        </p>
      </dialog>
    </>
  );
}
export function Photos({ ids, code }: { ids: string[]; code: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="product-photos">
      <div>
        <img
          src={photo(ids[active])}
          alt={code + " equipment view " + (active + 1)}
        />
      </div>
      {ids.length > 1 && (
        <div className="thumbnails">
          {ids.map((id, i) => (
            <button
              key={id}
              onClick={() => setActive(i)}
              aria-label={"View photo " + (i + 1)}
              aria-pressed={i === active}
            >
              <img src={photo(id, true)} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
