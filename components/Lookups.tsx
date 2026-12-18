"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { page, resource } from "./paths";

const examples = [
  { serial: "DEMO-001", model: "H1056", reference: "SAMPLE-A" },
  { serial: "DEMO-002", model: "T65J-H", reference: "SAMPLE-B" },
];

export function Bulletins() {
  const [serial, setSerial] = useState("");
  const [searched, setSearched] = useState(false);
  const match = examples.find((e) => e.serial === serial.trim().toUpperCase());
  const empty = !serial.trim();
  function change(value: string) {
    setSerial(value);
    setSearched(false);
  }
  return (
    <div>
      <div className="demo-note">
        <strong>Demo only · Fictional records</strong>
        Real bulletins and serial checks are unavailable. Never use these
        examples for maintenance, safety or warranty decisions.
      </div>
      <noscript>Enable JavaScript to try the sample lookup.</noscript>
      <form
        className="demo-form"
        method="dialog"
        autoComplete="off"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(true);
        }}
      >
        <label htmlFor="serial">Sample serial number</label>
        <input
          id="serial"
          placeholder="DEMO-001"
          value={serial}
          maxLength={48}
          required
          aria-invalid={searched && empty}
          aria-describedby="examples bulletin-result"
          onChange={(e) => change(e.target.value)}
        />
        <div id="examples">
          Try{" "}
          {examples.map((e) => (
            <button
              type="button"
              key={e.serial}
              onClick={() => change(e.serial)}
            >
              {e.serial}
            </button>
          ))}
        </div>
        <button type="submit" className="btn">
          Look up sample <Icon name="search" size={20} />
        </button>
      </form>
      <div id="bulletin-result" role="status">
        {searched &&
          (empty ? (
            <p className="field-error">Enter a sample serial number.</p>
          ) : match ? (
            <div className="demo-result">
              <h3>Fictional bulletin example</h3>
              <p>
                {match.reference} · {match.model} · {match.serial}
              </p>
              <p>
                Sample data only. This reference has no technical instructions
                or real machine status. Bulletin PDF unavailable.
              </p>
              <a
                className="text-link"
                href={page("service-request") + "?model=" + match.model}
              >
                Try a support inquiry <Icon />
              </a>
            </div>
          ) : (
            <p>
              No matching sample. Only DEMO-001 and DEMO-002 are included. No
              real machine was checked.
            </p>
          ))}
      </div>
      <details>
        <summary>
          All sample bulletins <Icon name="plus" />
        </summary>
        <p>
          Fictional examples only. Original advisories and downloads are
          unavailable.
        </p>
        {examples.map((e) => (
          <button
            className="text-link sample-row"
            type="button"
            key={e.serial}
            onClick={() => {
              change(e.serial);
              setSearched(true);
              document
                .getElementById("bulletin-result")
                ?.scrollIntoView({ block: "center" });
            }}
          >
            {e.reference} · {e.model} · {e.serial} <Icon size={18} />
          </button>
        ))}
      </details>
    </div>
  );
}

type Model = { code: string; slug: string; pdf: string };
export function Manuals({
  types,
  models,
}: {
  types: string[];
  models: Model[];
}) {
  const [category, setCategory] = useState("");
  const [code, setCode] = useState("");
  const [searched, setSearched] = useState(false);
  const model = models.find((m) => m.code === code);
  const sample = examples.find((e) => e.model === code);
  return (
    <div>
      <div className="demo-note">
        <strong>Demo only · Sample library</strong>
        Original manuals and parts catalogs are unavailable. Try{" "}
        {examples.map((e) => e.model).join(" or ")} for a fictional listing.
        Only model spec sheets are available here.
      </div>
      <noscript>Enable JavaScript to try the sample library.</noscript>
      <form
        className="demo-form"
        method="dialog"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(true);
        }}
      >
        <fieldset>
          <div>
            <label htmlFor="type">Document type</label>
            <select
              id="type"
              value={category}
              required
              aria-invalid={searched && !category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSearched(false);
              }}
            >
              <option value="">Choose a document</option>
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="model">Equipment model</label>
            <select
              id="model"
              value={code}
              required
              aria-invalid={searched && !code}
              onChange={(e) => {
                setCode(e.target.value);
                setSearched(false);
              }}
            >
              <option value="">Choose a model</option>
              {models.map((m) => (
                <option key={m.code}>{m.code}</option>
              ))}
            </select>
          </div>
          <div className="wide">
            <button type="submit" className="btn">
              Search sample library <Icon name="search" size={20} />
            </button>
          </div>
        </fieldset>
      </form>
      <div role="status">
        {searched &&
          (!category || !model ? (
            <p className="field-error">Choose a document type and model.</p>
          ) : (
            <div className="demo-result">
              <h3>{sample ? "Fictional listing" : "No sample listing"}</h3>
              <p>
                {category} · {code}
                {sample && " · " + sample.reference}
              </p>
              <p>
                Document unavailable in this demo. A specification sheet cannot
                replace a manual.
              </p>
              <div className="actions">
                <a className="text-link" href={page(model.slug)}>
                  View {model.code} <Icon />
                </a>
                <a className="text-link" download href={resource(model.pdf)}>
                  Spec sheet (PDF) <Icon name="download" />
                </a>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export function ShareLink() {
  const [link, setLink] = useState("");
  return link ? (
    <label className="share-link">
      Demo page link
      <input
        type="text"
        readOnly
        onFocus={(e) => e.currentTarget.select()}
        value={link}
      />
    </label>
  ) : (
    <button
      type="button"
      className="text-link"
      onClick={() => setLink(new URL(location.pathname, location.origin).href)}
    >
      Show link to share <Icon />
    </button>
  );
}
