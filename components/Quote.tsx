"use client";
import { useState, useEffect } from "react";
import { official, page, photo } from "./paths";
import { Icon } from "./icons";
export function Quote({
  models,
}: {
  models: { code: string; name: string; slug: string }[];
}) {
  const [value, setValue] = useState("");
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("model");
    if (code && models.some((m) => m.code === code)) setValue(code);
  }, [models]);
  const current = models.find((m) => m.code === value);
  return (
    <div className="shell block split inquiry">
      <div>
        <div className="kicker">LGMG North America</div>
        <h1>Request a Quote</h1>
        <p>
          Tell our sales team where you work, how many machines you need and
          when you need them.
        </p>
        <label htmlFor="equipment">Equipment model</label>
        <select
          id="equipment"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">Help me choose a model</option>
          {models.map((m) => (
            <option key={m.code} value={m.code}>
              {m.code} · {m.name}
            </option>
          ))}
        </select>
        <div className="actions">
          <a
            className="btn"
            href={
              "mailto:sales@lgmgna.com?subject=" +
              encodeURIComponent(
                "Quote request" + (current ? " for " + value : ""),
              ) +
              "&body=" +
              encodeURIComponent(
                "Please send a quote for " +
                  (current
                    ? current.code + " " + current.name
                    : "LGMG equipment") +
                  ".\n\nQuantity: \nLocation: \nRequired by: \nCompany: \nPhone: ",
              )
            }
          >
            Email sales
            <Icon name="mail" />
          </a>
          <a className="btn outline" href={official + "contact"}>
            Online form
            <Icon name="external" />
          </a>
        </div>
        <p className="note">
          Email opens a draft with your model selection. The online form opens
          on lgmgna.com and requires you to enter your details there.
        </p>
        <a className="text-link" href="tel:+18332885464">
          <Icon name="phone" size={19} />
          833-288-5464
        </a>
      </div>
      {current ? (
        <a className="selected-product" href={page(current.slug)}>
          <img src={photo(value)} alt={value} />
          <span className="text-link">
            View {value} specifications
            <Icon />
          </span>
        </a>
      ) : (
        <img alt="LGMG equipment on display" src={photo("expo")} />
      )}
    </div>
  );
}
