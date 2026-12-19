"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type { Field, Workflow } from "./workflows";
import { Icon } from "./icons";
import { page, photo, staging } from "./paths";
import { quotePreview } from "./quote";

import { validate, type Values } from "./validation";
type Model = { code: string; name: string; slug: string };

export function DemoForm({
  slug,
  workflow,
  models,
  children,
}: {
  slug: string;
  workflow: Workflow;
  models: Model[];
  children?: ReactNode;
}) {
  const { fields, title, description, image, action, confirmation } = workflow;
  const [ready, setReady] = useState(false);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Values>({});
  const [complete, setComplete] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const requestId = useRef("");
  const result = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const equipment = models.find((m) => m.code === values.equipment);
  const showQuote = staging && slug === "Sales-Inquiry";
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("model");
    if (code && models.some((m) => m.code === code))
      setValues({ equipment: code });
    setReady(true);
  }, [models]);
  useEffect(() => {
    if (complete) result.current?.focus();
  }, [complete]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const invalid = validate(fields, values, today);
    for (const field of fields) {
      const input = document.getElementById(field.id) as HTMLInputElement;
      if (!invalid[field.id] && !input.validity.valid)
        invalid[field.id] = input.validationMessage;
    }
    setErrors(invalid);
    const [first] = Object.keys(invalid);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    if (process.env.NEXT_PUBLIC_LOCAL_INBOX === "1") {
      setPending(true);
      setFailure("");
      try {
        requestId.current ||= crypto.randomUUID();
        const reply = await fetch(page("api/requests"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: requestId.current,
            workflow: slug,
            values,
          }),
          signal: AbortSignal.timeout(12000),
        });
        const data = await reply.json();
        if (reply.status === 422 && data.errors) {
          setErrors(data.errors);
          return;
        }
        if (!reply.ok || data.id !== requestId.current) throw Error();
      } catch {
        setFailure(
          "Could not confirm the test record. Your entries are still here. Retry to check the same request.",
        );
        return;
      } finally {
        setPending(false);
      }
    }
    if (!showQuote) setValues(equipment ? { equipment: equipment.code } : {});
    setComplete(true);
  }

  function fillSample() {
    requestId.current = "";
    setFailure("");
    const sample = Object.fromEntries(fields.map((f) => [f.id, f.sample]));
    if (equipment) {
      sample.equipment = equipment.code;
      if ("serial" in sample && equipment.code !== "H1056")
        sample.serial =
          equipment.code === "T65J-H" ? "DEMO-002" : "DEMO-EXAMPLE";
    }
    setValues(sample);
    setErrors({});
  }

  function control(f: Field) {
    const value = values[f.id] || "";
    const shared = {
      id: f.id,
      required: !f.optional,
      "aria-invalid": !!errors[f.id],
      "aria-describedby": errors[f.id] ? f.id + "-error" : undefined,
      onChange: (
        event: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => {
        requestId.current = "";
        setFailure("");
        const target = event.currentTarget;
        const next =
          target instanceof HTMLInputElement && target.type === "checkbox"
            ? target.checked
              ? "yes"
              : ""
            : target.value;
        setValues({ ...values, [f.id]: next });
        if (errors[f.id]) setErrors({ ...errors, [f.id]: "" });
      },
    };
    if (f.options)
      return (
        <select {...shared} value={value}>
          <option value="">
            {f.optional && f.id === "equipment"
              ? "Help me choose a model"
              : "Select an option"}
          </option>
          {f.options.map((option) => {
            const model =
              f.id === "equipment" && models.find((m) => m.code === option);
            return (
              <option key={option} value={option}>
                {model ? model.code + " · " + model.name : option}
              </option>
            );
          })}
        </select>
      );
    if (f.type === "checkbox")
      return <input {...shared} type="checkbox" checked={!!value} />;
    if (f.type === "textarea")
      return <textarea {...shared} value={value} rows={3} maxLength={1200} />;
    return (
      <input
        {...shared}
        type={f.allowBareDomain ? "text" : f.type || "text"}
        inputMode={f.allowBareDomain ? "url" : undefined}
        value={value}
        min={f.min}
        step={f.step}
        max={
          !ready
            ? undefined
            : f.id === "year"
              ? now.getFullYear()
              : f.type === "date" && f.id !== "deadline"
                ? today
                : undefined
        }
        maxLength={160}
        placeholder={
          f.type === "email" ||
          f.id === "serial" ||
          (showQuote && f.id === "phone")
            ? f.sample
            : undefined
        }
      />
    );
  }

  return (
    <section className="shell block split inquiry demo-page">
      <div>
        <div className="kicker">LGMG North America</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {complete ? (
          <div className="demo-result" role="status" tabIndex={-1} ref={result}>
            <h2>
              <Icon name="check" />{" "}
              {process.env.NEXT_PUBLIC_LOCAL_INBOX === "1"
                ? "Test request recorded"
                : "Demo complete"}
            </h2>
            {equipment && !showQuote && (
              <p>
                {equipment.code} · {equipment.name}
              </p>
            )}
            {process.env.NEXT_PUBLIC_LOCAL_INBOX === "1" ? (
              <>
                <p>
                  Saved on this Mac only. Nothing was sent to LGMG or any other
                  service.
                </p>
                <p>
                  <a href={page("review-inbox")}>View test inbox</a> ·{" "}
                  {requestId.current.slice(0, 8)}
                </p>
              </>
            ) : (
              <p>{confirmation} Nothing was sent or saved.</p>
            )}
            {showQuote && (
              <div className="quote-preview">
                <h3>Sales inquiry preview</h3>
                <dl>
                  {quotePreview(values).map(({ id, label, value }) => (
                    <div key={id}>
                      <dt>{label}</dt>
                      <dd>{value || <span>Not provided</span>}</dd>
                    </div>
                  ))}
                </dl>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setComplete(false);
                    requestAnimationFrame(() =>
                      form.current?.querySelector("select")?.focus(),
                    );
                  }}
                >
                  Edit request
                </button>
              </div>
            )}
            <button
              type="button"
              className="text-link"
              onClick={() => {
                requestId.current = "";
                if (showQuote)
                  setValues(equipment ? { equipment: equipment.code } : {});
                setComplete(false);
                requestAnimationFrame(() =>
                  form.current
                    ?.querySelector<HTMLElement>("input,select,textarea")
                    ?.focus(),
                );
              }}
            >
              Start again <Icon />
            </button>
          </div>
        ) : (
          <form
            ref={form}
            className="demo-form"
            method="dialog"
            noValidate
            autoComplete="off"
            onSubmit={submit}
            aria-label={title + " demo"}
          >
            <div className="demo-note">
              {process.env.NEXT_PUBLIC_LOCAL_INBOX === "1" ? (
                <>
                  <strong>Local test only</strong> Use fictional details. This
                  form saves a record in the test inbox on this Mac.
                </>
              ) : (
                <>
                  <strong>Demo only</strong> Use fictional details. Nothing is
                  sent or saved.
                </>
              )}
              <button
                type="button"
                className="text-link"
                disabled={!ready || pending}
                onClick={fillSample}
              >
                Use sample data <Icon size={17} />
              </button>
            </div>
            <noscript>Enable JavaScript to try the demo form.</noscript>
            <fieldset disabled={!ready || pending}>
              {fields.map((f) => (
                <Fragment key={f.id}>
                  {f.section && (
                    <h2 className="wide field-heading">{f.section}</h2>
                  )}
                  <div className={f.wide ? "wide" : ""}>
                    {f.type === "checkbox" ? (
                      <label className="demo-check">
                        {control(f)} {f.label}
                      </label>
                    ) : (
                      <>
                        <label htmlFor={f.id}>
                          {f.label}
                          {f.optional && f.id !== "equipment" && (
                            <span> (optional)</span>
                          )}
                        </label>
                        {control(f)}
                      </>
                    )}
                    {errors[f.id] && (
                      <span className="field-error" id={f.id + "-error"}>
                        {errors[f.id]}
                      </span>
                    )}
                  </div>
                </Fragment>
              ))}
              {Object.values(errors).some(Boolean) && (
                <div className="wide field-error" role="alert">
                  Check the highlighted fields to continue.
                </div>
              )}
              <div className="wide">
                {failure && (
                  <p role="alert" className="field-error">
                    {failure}
                  </p>
                )}
                {slug === "Sales-Inquiry" && (
                  <p className="sales-disclosure">
                    The official Sales form may use your information for
                    marketing communications. You can opt out at any time. This
                    demo does not subscribe you. Leave out sensitive
                    information.
                  </p>
                )}
                <button type="submit" className="btn">
                  {pending
                    ? "Recording…"
                    : process.env.NEXT_PUBLIC_LOCAL_INBOX === "1"
                      ? "Save to test inbox"
                      : action}
                  <Icon />
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
      <div className="demo-side">
        {equipment ? (
          <a className="selected-product" href={page(equipment.slug)}>
            <img src={photo(equipment.code)} alt={equipment.code} />
            <span className="text-link">
              View {equipment.code} specifications <Icon />
            </span>
          </a>
        ) : (
          <img src={photo(image)} alt="" />
        )}
        {children}
      </div>
    </section>
  );
}
