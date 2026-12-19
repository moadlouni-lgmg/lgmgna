import { Catalog, Photos } from "./Catalog";
import { Icon } from "./icons";
import { families, models, choice, category } from "./data";
import { OfficialLink } from "./OfficialLinks";
import { page, photo, resource, staging } from "./paths";
import { Body, Crumbs, Callout, Intro, Title } from "./Common";
export function Listing({ family }: { family?: (typeof families)[number] }) {
  const list = family ? models.filter((m) => m.family === family.id) : models;
  return (
    <>
      <Crumbs
        trail={
          family ? [["Equipment", "products"], [family.name]] : [["Equipment"]]
        }
      />
      <Intro
        title={family?.name || "All Equipment"}
        image={family?.cover}
        description={
          family?.description ||
          "Browse all 27 models or compare up to three machines side by side."
        }
      />
      <div className="shell catalog">
        <Catalog
          models={list.map(choice)}
          families={families.map(({ id, name, image, slug }) => ({
            id,
            name,
            image,
            slug,
          }))}
          family={family?.id}
        />
        <p className="note">
          Images are for illustration. Operate equipment in accordance with all
          manuals and safety requirements.
        </p>
        {family && (
          <div className="faq">
            <Title>Frequently asked questions</Title>
            {family.faq.map((f) => (
              <details key={f.question}>
                <summary>
                  {f.question}
                  <Icon name="plus" />
                </summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        )}
      </div>
      <Callout />
    </>
  );
}
export function Product({ m }: { m: (typeof models)[number] }) {
  const family = category(m.family);
  const others = models.filter(
    (x) => x.family === m.family && x.code !== m.code,
  );
  return (
    <>
      <Crumbs
        trail={[
          ["Equipment", "products"],
          [family.name, family.slug],
          [m.code],
        ]}
      />
      <section className="shell product">
        <Photos ids={m.photos} code={m.code} />
        <div>
          <div className="kicker">{m.energy}</div>
          <h1>{m.code}</h1>
          <p className="subtitle">{m.name}</p>
          <dl>
            {Object.entries(m.specs).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <a
              className="btn"
              href={page("Sales-Inquiry") + "?model=" + m.code}
            >
              Request a Quote
              <Icon name="external" />
            </a>
            <a className="btn outline" href={resource(m.pdf)} download>
              Spec Sheet
              <Icon name="download" size={19} />
            </a>
          </div>
          <a className="text-link" href={page("brochure")}>
            Full product brochure
            <Icon size={18} />
          </a>
          {staging && m.code === "SS1932ER" && (
            <div className="model-parts">
              <OfficialLink className="text-link" to="microVideo">
                Watch the product video
              </OfficialLink>
            </div>
          )}
          <div className="model-parts">
            <a
              className="text-link"
              href={page("parts-order") + "?model=" + m.code}
            >
              Request parts for {m.code}
              <Icon size={18} />
            </a>
          </div>
        </div>
      </section>
      <section className="features">
        <div className="shell">
          <Title>Key features</Title>
          <div>
            {m.features.map((s, i) => (
              <p key={i}>
                <Icon name="check" />
                <span>{s}</span>
              </p>
            ))}
          </div>
        </div>
      </section>
      {m.detail.length > 0 && (
        <section className="shell block">
          <Body blocks={m.detail} />
        </section>
      )}
      <section className="shell block">
        <Title slug={family.slug} label="View family">
          Related models
        </Title>
        <div className="related">
          {others.slice(0, 3).map((o) => (
            <a key={o.code} href={page(o.slug)}>
              <img
                width="96"
                height="115"
                src={photo(o.code, true)}
                alt=""
                loading="lazy"
              />
              <div>
                <h3>{o.code}</h3>
                <p>{o.name}</p>
              </div>
              <Icon />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
