import { Fragment, type ReactNode } from "react";
import { Icon } from "./icons";
import { page, photo } from "./paths";
import { articles, families } from "./data";
export function Title({
  children,
  slug,
  label,
}: {
  children: ReactNode;
  slug?: string;
  label?: string;
}) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {slug && (
        <a className="text-link" href={page(slug)}>
          {label}
          <Icon />
        </a>
      )}
    </div>
  );
}
export function Crumbs({ trail }: { trail: string[][] }) {
  return (
    <nav aria-label="Breadcrumb" className="shell crumbs">
      <a href={page()}>Home</a>
      {trail.map(([name, path], i) => (
        <Fragment key={i}>
          <span aria-hidden="true">/</span>
          {path ? (
            <a href={page(path)}>{name}</a>
          ) : (
            <span aria-current="page">{name}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
export function Intro({
  title,
  description,
  image,
  children,
}: {
  title: string;
  description?: string;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <div className={"intro" + (image ? " illustrated" : "")}>
      {image && <img src={photo(image)} alt="" />}
      <div className="shell">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {children}
      </div>
    </div>
  );
}
export function Categories() {
  return (
    <div className="category-grid">
      {families.map((f) => (
        <a key={f.id} href={page(f.slug)}>
          <img
            src={photo(f.image, true)}
            alt=""
            width="170"
            height="152"
            loading="lazy"
          />
          <span>{f.name}</span>
        </a>
      ))}
    </div>
  );
}
export function Stories({ posts }: { posts: typeof articles }) {
  return (
    <div className="stories">
      {posts.map((a) => (
        <a key={a.slug} href={page(a.slug)}>
          <div
            className={
              "story-img " + (Number(a.image.split("-")[1]) >= 17 ? "fit" : "")
            }
          >
            <img src={photo(a.image, true)} alt="" loading="lazy" />
          </div>
          <small>
            {a.blog ? "Blog" : "Press"}
            <span />
            {a.date}
          </small>
          <h3>{a.title}</h3>
        </a>
      ))}
    </div>
  );
}
export function Callout() {
  return (
    <section className="quote">
      <div className="shell">
        <h2>Find the right equipment for your fleet.</h2>
        <a className="btn light" href={page("Sales-Inquiry")}>
          Request a Quote
          <Icon name="external" />
        </a>
      </div>
    </section>
  );
}
export function LinkList({
  items,
}: {
  items: { label: string; url: string }[];
}) {
  return (
    <div className="link-list">
      {items.map(({ label, url }) => (
        <a key={url} href={url.startsWith("/") ? page(url.slice(1)) : url}>
          {label}
          {url.endsWith(".pdf") ? (
            <small>
              PDF
              <Icon name="download" size={19} />
            </small>
          ) : (
            <Icon name={url.startsWith("/") ? "right" : "external"} />
          )}
        </a>
      ))}
    </div>
  );
}
type Block = {
  kind: string;
  text: string;
  links?: { label: string; url: string }[];
};
function linked(b: Block) {
  const nodes: ReactNode[] = [];
  let rest = b.text;
  for (const { label, url } of b.links ?? []) {
    const pos = rest.indexOf(label);
    if (pos < 0) continue;
    const path = url.replace(/^https?:\/\/(www\.)?lgmgna\.com\//i, "/");
    nodes.push(
      rest.slice(0, pos),
      <a
        key={nodes.length}
        href={path.startsWith("/") ? page(path.slice(1)) : path}
      >
        {label}
      </a>,
    );
    rest = rest.slice(pos + label.length);
  }
  return [...nodes, rest];
}
export function Body({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose">
      {blocks.map((b, i) =>
        b.kind === "heading" ? (
          <h2 key={i}>{linked(b)}</h2>
        ) : (
          <p className={b.kind === "item" ? "bullet" : ""} key={i}>
            {linked(b)}
          </p>
        ),
      )}
    </div>
  );
}
