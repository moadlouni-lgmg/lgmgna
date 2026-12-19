"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { page, resource } from "./paths";

import { createBulletinLookup } from "./bulletins.mjs";
import catalog from "../content/sample-bulletins.json";

const { machines, documents } = catalog;
const lookup = createBulletinLookup(
  machines.flatMap(({ serial, references }) =>
    references.map((reference) => ({ serial, reference })),
  ),
);
function BulletinDownload({ reference }: { reference: string }) {
  const doc = documents.find((d) => d.reference === reference);
  return (
    <li>
      <div>
        <strong>{reference}</strong>
        {doc && <span>{doc.title}</span>}
      </div>
      {doc?.pdf ? (
        <a
          className="text-link"
          download
          href={resource(doc.pdf)}
          aria-label={`Download ${reference} PDF`}
        >
          <Icon name="download" size={18} /> Download PDF
        </a>
      ) : (
        <span>PDF unavailable</span>
      )}
    </li>
  );
}

export function Bulletins() {
  const [serial, setSerial] = useState("");
  const [result, setResult] = useState<ReturnType<typeof lookup> | null>(null);
  const machine = result && machines.find((m) => m.serial === result.serial);
  function change(value: string) {
    setSerial(value);
    setResult(null);
  }
  return (
    <div>
      <div className="demo-note">
        <strong>Demo only · Fictional records</strong>
        Use a sample serial number. These PDFs contain no service instructions.
        Never use this demo to make safety or maintenance decisions.
      </div>
      <noscript>Enable JavaScript to try the sample lookup.</noscript>
      <form
        className="demo-form"
        method="dialog"
        autoComplete="off"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setResult(lookup(serial));
        }}
      >
        <label htmlFor="serial">Sample serial number</label>
        <input
          id="serial"
          placeholder="DEMO-001"
          value={serial}
          spellCheck={false}
          required
          aria-invalid={
            result?.status === "empty" || result?.status === "invalid"
          }
          aria-describedby="examples bulletin-result"
          onChange={(e) => change(e.target.value)}
        />
        <div id="examples">
          Try{" "}
          {machines.map(({ serial: id }) => (
            <button type="button" key={id} onClick={() => change(id)}>
              {id}
            </button>
          ))}
        </div>
        <button type="submit" className="btn">
          Find bulletins <Icon name="search" size={20} />
        </button>
      </form>
      <div id="bulletin-result" role="status" aria-atomic="true">
        {result?.status === "empty" && (
          <p className="field-error">Enter a sample serial number.</p>
        )}
        {result?.status === "invalid" && (
          <p className="field-error">
            Use the full sample serial number, including the hyphen.
          </p>
        )}
        {result?.status === "unknown" && (
          <p>
            No matching sample. Check the full serial number. No real machine
            was checked.
          </p>
        )}
        {result?.status === "matched" && (
          <div className="demo-result">
            <h3>
              {result.references.length === 1
                ? "1 sample bulletin"
                : `${result.references.length} sample bulletins`}
            </h3>
            {machine && (
              <p>
                {machine.model} · {machine.serial}
              </p>
            )}
            <ul className="bulletin-downloads">
              {result.references.map((reference) => (
                <BulletinDownload key={reference} reference={reference} />
              ))}
            </ul>
            {machine && (
              <a
                className="text-link"
                href={page("service-request") + "?model=" + machine.model}
              >
                Try a support inquiry <Icon />
              </a>
            )}
          </div>
        )}
      </div>
      <details>
        <summary>
          All sample bulletins <Icon name="plus" />
        </summary>
        <ul className="bulletin-downloads">
          {documents.map((sample) => (
            <BulletinDownload
              key={sample.reference}
              reference={sample.reference}
            />
          ))}
        </ul>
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
  const sample = machines.find((e) => e.model === code);
  return (
    <div>
      <div className="demo-note">
        <strong>Demo only · Sample library</strong>
        Original manuals and parts catalogs are unavailable. Try{" "}
        {machines.map((e) => e.model).join(" or ")} for a fictional listing.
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
                {sample && " · " + sample.references[0]}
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
