import { notFound } from "next/navigation";
import { articles, pages, links, models, directory } from "./data";
import {
  OfficialService,
  OfficialLink,
  ClaimInstructions,
} from "./OfficialLinks";
import { page, photo, resource, staging, localReview } from "./paths";
import { Icon } from "./icons";
import {
  Body,
  Callout,
  Title,
  Stories,
  LinkList,
  Intro,
  Crumbs,
} from "./Common";
import { Archive } from "./Archive";
import { DemoForm } from "./DemoForm";
import { workflows } from "./workflows";
import { Bulletins, Manuals, ShareLink } from "./Lookups";
const manufacturerManualLinks = [
  {
    label: "Maintenance Manuals",
    href: "https://www.lgmglifts.com/support/maintenance-manual-search1.htm",
  },
  {
    label: "Operator Manuals",
    href: "https://www.lgmglifts.com/support/operation-manual-search1.htm",
  },
  {
    label: "Service & Repair Manuals",
    href: "https://www.lgmglifts.com/support/repair-manual-search1.htm",
  },
  {
    label: "Parts Manuals",
    href: "https://www.lgmglifts.com/support/pic-search1.htm",
  },
  {
    label: "Parts Catalogs",
    href: "https://www.lgmglifts.com/support/hot-search1.htm",
  },
] as const;
const manufacturerBulletinLinks = [
  {
    label: "Manufacturer service bulletin search",
    href: "https://www.lgmglifts.com/support/service-advisories.htm",
  },
] as const;
function ManufacturerDirectory({
  id,
  heading,
  note,
  items,
}: {
  id: string;
  heading: string;
  note: string;
  items: readonly { label: string; href: string }[];
}) {
  return (
    <section className="local-directory" aria-labelledby={id}>
      <div className="local-kicker">
        {localReview ? "Local review only · " : ""}External manufacturer site
      </div>
      <h2 id={id}>{heading}</h2>
      <p>{note}</p>
      <ul className="link-list">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
            >
              <span>{item.label}</span>
              <small>
                lgmglifts.com
                <span className="sr"> (opens external site in a new tab)</span>
                <Icon name="external" size={16} />
              </small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
const images: Record<string, string> = {
  about: "team",
  "why-work-with-lgmg": "expo",
  "company-overview": "office",
  service: "service",
  "service-center": "workshop",
};
const gallery = [
  ["jobsite", "H1056 telehandler"],
  ["warehouse", "Vertical lift in a warehouse"],
  ["articulating", "Articulating boom lift"],
  ["race", "Rough terrain scissor lift at Eldora Speedway"],
  ["workshop", "North Carolina Service Center"],
  ["indoor", "Electric scissor lift"],
  ["mast", "Vertical mast lift"],
  ["telescopic", "Telescopic boom lift"],
  ["team", "LGMG North America team"],
];
function ContactDetails() {
  return (
    <>
      <h3>LGMG North America</h3>
      <p>
        4105 Live Oak Drive, Suite 100
        <br />
        The Colony, TX 75056, USA
        <br />
        {staging ? (
          <OfficialLink className="real-contact" to="phone">
            833-288-5464
          </OfficialLink>
        ) : (
          "833-288-5464"
        )}
      </p>
      <a className="text-link" href={page("survey")}>
        Take the customer survey <Icon />
      </a>
      <LinkList
        items={[
          ["Request a Quote", "Sales-Inquiry"],
          ["Parts orders", "parts-order"],
          ["Service & technical support", "service-request"],
          ["North Carolina Service Center", "service-center"],
          ["Warranty registration", "warranty-registration"],
          ["Media inquiries", "media-contact"],
        ].map(([label, path]) => ({ label, url: "/" + path }))}
      />
    </>
  );
}
function Article({ post }: { post: (typeof articles)[number] }) {
  const yearInReview =
    post.slug ===
    "lgmg-na-2026-year-in-review-new-machines-national-awards-and-stronger-support";
  const category = post.blog ? "Blog" : "News & press";
  return (
    <>
      <Crumbs
        trail={[[category, post.blog ? "blog" : "press"], [post.title]]}
      />
      <article className="shell article">
        <div className="kicker">{category}</div>
        <h1>{post.title}</h1>
        <p className="byline">
          {post.author && post.author + " · "}
          {post.date}
        </p>
        <img
          className={
            yearInReview ? "article-photo year-review" : "article-photo"
          }
          src={photo(post.image)}
          alt={
            yearInReview
              ? "2026 by the numbers. The following article lists the year’s milestones."
              : post.title
          }
        />
        <Body blocks={post.body} />
        {staging && yearInReview && (
          <div className="external-videos">
            <OfficialLink to="reviewVideo1" className="text-link">
              2026 trade show highlights
            </OfficialLink>
            <OfficialLink to="reviewVideo2" className="text-link">
              Eldora Speedway highlights
            </OfficialLink>
          </div>
        )}
        <div className="actions">
          <ShareLink />
        </div>
      </article>
      <section className="shell block">
        <Title slug="press" label="All news">
          More from LGMG
        </Title>
        <Stories posts={articles.filter((a) => a !== post).slice(0, 3)} />
      </section>
    </>
  );
}
function CenterDetails() {
  const blocks = pages["service-center"].slice(1);
  const start = blocks.findIndex(
    (b) => b.text === "Complex repairs that support uptime",
  );
  const regional = blocks.findIndex(
    (b) => b.text === "Why regional service access matters",
  );
  const end = blocks.findIndex(
    (b) => b.text === "Supporting internal service teams",
  );
  if (start < 0 || regional <= start || end <= regional)
    return <Body blocks={blocks} />;
  return (
    <div>
      <Body blocks={blocks.slice(0, start)} />
      <div className="center-details">
        {[
          [start, regional],
          [regional, end],
        ].map(([from, to]) => (
          <details key={from}>
            <summary>
              {blocks[from].text} <Icon name="plus" />
            </summary>
            <Body blocks={blocks.slice(from + 1, to)} />
          </details>
        ))}
      </div>
      <Body blocks={blocks.slice(end)} />
    </div>
  );
}
function About({ slug, title }: { slug: keyof typeof pages; title: string }) {
  const service = slug === "service",
    center = slug === "service-center",
    image = images[slug];
  if (!image)
    return (
      <section className="shell legal-page">
        <h1>{title}</h1>
        <p className="demo-note">
          Reference copy from the original site.{" "}
          {localReview
            ? "This staging build stores test requests locally."
            : "The demo does not collect form submissions."}
        </p>
        <Body blocks={pages[slug]} />
      </section>
    );
  return (
    <>
      <section className="shell about split">
        <div>
          <div className="kicker">
            {service || center ? "Parts & Service" : "Company"}
          </div>
          <h1>{title}</h1>
          <p>{pages[slug][0].text}</p>
          {service ? (
            <div className="actions">
              <a className="btn" href={page("service-request")}>
                Request technical support <Icon />
              </a>
              <a className="text-link" href={page("service-bulletins")}>
                Service bulletins <Icon />
              </a>
            </div>
          ) : center ? (
            <div className="actions">
              <a className="btn" href={page("service-center-inquiry-form")}>
                Request Service
                <Icon />
              </a>
              {staging ? (
                <OfficialLink className="real-contact" to="centerPhone">
                  704-396-6262
                </OfficialLink>
              ) : (
                <span>704-396-6262</span>
              )}
            </div>
          ) : (
            <a className="btn" href={page("products")}>
              Explore Equipment
              <Icon />
            </a>
          )}
        </div>
        <img src={photo(image)} alt={title} />
      </section>
      <section className="shell editorial">
        {center ? <CenterDetails /> : <Body blocks={pages[slug].slice(1)} />}
        <aside>
          {center ? (
            <>
              <h3>Visit the service center</h3>
              <p>
                1431 Delta Drive
                <br />
                Gastonia, NC 28052
              </p>
              <p className="note">
                {staging ? (
                  <OfficialLink className="text-link" to="map">
                    Get directions
                  </OfficialLink>
                ) : (
                  "Live directions are unavailable in the demo."
                )}
              </p>
              <a
                className="text-link"
                href={page("service-center-inquiry-form")}
              >
                Service center inquiry <Icon />
              </a>
            </>
          ) : (
            <h3>{service ? "Support resources" : "Explore LGMG"}</h3>
          )}
          <LinkList
            items={(service || center
              ? [
                  ["Order parts", "parts-order"],
                  ["Manuals & bulletins", "manuals-parts-bulletins"],
                  ["Product warranty", "warranty"],
                  [
                    center
                      ? "Service & support"
                      : "North Carolina Service Center",
                    center ? "service" : "service-center",
                  ],
                ]
              : [
                  ["About LGMG", "about"],
                  ["Why work with us?", "why-work-with-lgmg"],
                  ["Company overview", "company-overview"],
                  ["Careers", "careers"],
                  ["Contact us", "contact"],
                ]
            )
              .filter(([, s]) => s !== slug)
              .map(([label, s]) => ({ label, url: "/" + s }))}
          />
        </aside>
      </section>
      {service && (
        <section className="shell block">
          <Title>Regional support</Title>
          <div className="regions">
            {["support-map", "support-team"].map((s, i) => (
              <a key={s} href={photo(s)}>
                <img
                  loading="lazy"
                  alt={
                    i
                      ? "Regional product support contact directory"
                      : "North American service regions map"
                  }
                  src={photo(s)}
                />
                <span className="text-link">
                  View {i ? "contacts" : "map"} full size{" "}
                  <Icon name="external" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
      <Callout />
    </>
  );
}
export function PageContent({ slug }: { slug: string }) {
  const post = articles.find((a) => a.slug === slug);
  if (post) return <Article post={post} />;
  const entry = directory.find((e) => e.slug === slug);
  if (!entry) return notFound();
  const { title } = entry;
  const crumbs = <Crumbs trail={[[title]]} />;
  if (Object.hasOwn(pages, slug))
    return (
      <>
        {crumbs}
        <About slug={slug as keyof typeof pages} title={title} />
      </>
    );
  if (Object.hasOwn(workflows, slug)) {
    const workflow = workflows[slug];
    const equipment = workflow.fields.some((f) => f.id === "equipment");
    return (
      <>
        {crumbs}
        <DemoForm
          slug={slug}
          workflow={workflow}
          models={
            equipment
              ? models.map(({ code, name, slug }) => ({ code, name, slug }))
              : []
          }
        >
          {staging && <OfficialService slug={slug} />}
          {staging && slug === "warranty-claim" && <ClaimInstructions />}
          {slug === "contact" && <ContactDetails />}
          {slug === "brochure-email" && (
            <LinkList
              items={[{ label: "View brochure page", url: "/brochure" }]}
            />
          )}
          {slug === "parts-order" && (
            <LinkList
              items={[
                {
                  label: "Parts manuals and catalogs",
                  url: "/manuals-parts-bulletins",
                },
              ]}
            />
          )}
          {slug.startsWith("warranty-") && (
            <LinkList
              items={[
                { label: "Warranty documents and forms", url: "/warranty" },
              ]}
            />
          )}
          {slug === "service-request" && (
            <LinkList
              items={[
                { label: "Regional support and resources", url: "/service" },
              ]}
            />
          )}
        </DemoForm>
      </>
    );
  }
  if (slug === "service-bulletins")
    return (
      <>
        {crumbs}
        <section className="shell split block inquiry demo-page">
          <div>
            <div className="kicker">Parts &amp; Service</div>
            <h1>Service bulletins</h1>
            <p>
              Enter a sample serial number to find and download its bulletins.
            </p>
            <Bulletins />
            {(localReview || staging) && (
              <ManufacturerDirectory
                id="manufacturer-bulletins"
                heading="Manufacturer service bulletin search"
                note="Open LGMG’s global search in a new tab. Your sample serial stays here. The North American serial lookup is not yet verified."
                items={manufacturerBulletinLinks}
              />
            )}
          </div>
          <div className="demo-side">
            <img src={photo("warehouse")} alt="" />
            <LinkList
              items={[
                {
                  label: "Manuals and parts catalogs",
                  url: "/manuals-parts-bulletins",
                },
                { label: "Technical support", url: "/service-request" },
              ]}
            />
          </div>
        </section>
      </>
    );
  if (slug === "press" || slug === "blog")
    return (
      <>
        {crumbs}
        <Intro
          title={title}
          description={
            slug === "press"
              ? "Company announcements, product launches and field stories."
              : "Ideas and practical advice for equipment rental fleets."
          }
        />
        <section className="shell block">
          <a
            className="text-link archive-switch"
            href={page(slug === "press" ? "blog" : "press")}
          >
            {slug === "press" ? "Visit the blog" : "View news & press"}{" "}
            <Icon size={18} />
          </a>
          <Archive
            posts={articles
              .filter((a) => (slug === "press" ? !a.blog : a.blog))
              .map(({ slug, title, author, blog, date, image }) => ({
                slug,
                title,
                author,
                blog,
                date,
                image,
              }))}
          />
        </section>
      </>
    );
  if (slug === "gallery")
    return (
      <>
        {crumbs}
        <Intro title={title} />
        <div className="shell gallery block">
          {gallery.map(([id, name]) => (
            <a key={id} href={photo(id)}>
              <img src={photo(id)} alt={name} loading="lazy" />
              <strong>
                {name}
                <Icon name="external" size={18} />
              </strong>
            </a>
          ))}
        </div>
      </>
    );
  if (slug === "careers")
    return (
      <>
        {crumbs}
        <Intro
          title="Careers"
          image="team"
          description="Browse sample roles and original job descriptions. Current availability is unknown."
        >
          <a className="btn" href={page("career-interest")}>
            Try a demo application <Icon />
          </a>
        </Intro>
        <section className="shell block">
          <Title>Job descriptions</Title>
          {staging && (
            <p>
              Check current openings on the{" "}
              <OfficialLink to="careers" className="real-contact">
                careers page
              </OfficialLink>
              . To apply, email your resume to{" "}
              <OfficialLink to="careersEmail" className="real-contact">
                hr@lgmgna.com
              </OfficialLink>
              .
            </p>
          )}
          <LinkList
            items={links.jobs.map((j) => ({
              label: j.role + " · " + j.location,
              url: j.url,
            }))}
          />
          <p>LGMG North America is an equal opportunity employer.</p>
        </section>
      </>
    );
  if (slug === "brochure")
    return (
      <>
        {crumbs}
        <section className="shell split block inquiry">
          <div>
            <div className="kicker">Equipment</div>
            <h1>Product brochure</h1>
            <p>
              Explore our North American product line. Open the local PDF to
              print or save a copy.
            </p>
            <p className="note">64 pages · 58 MB</p>
            <div className="actions">
              <a className="btn" href={resource(links.brochure)}>
                View brochure <Icon name="file" />
              </a>
              <a
                className="btn outline"
                download="brochure.pdf"
                href={resource(links.brochure)}
              >
                Download PDF <Icon name="download" />
              </a>
            </div>
            <div className="actions">
              <a className="text-link" href={page("brochure-email")}>
                Try demo email <Icon name="mail" />
              </a>
              <ShareLink />
            </div>
          </div>
          <img src={photo("expo")} alt="LGMG equipment lineup" />
        </section>
      </>
    );
  if (slug === "manuals-parts-bulletins")
    return (
      <>
        {crumbs}
        <Intro
          title={title}
          description={
            staging
              ? "Open LGMG’s manufacturer searches for manuals and parts, or try a sample lookup."
              : "Explore the sample document search or look up a fictional serial number."
          }
        />
        <section className="shell block resources">
          <div>
            {(localReview || staging) && (
              <ManufacturerDirectory
                id="manufacturer-manuals"
                heading="Manufacturer manual directory"
                note="These links open LGMG’s global catalog in a new tab. Select your model there and check the regional edition before use."
                items={manufacturerManualLinks}
              />
            )}
            <Manuals
              types={links.manuals}
              models={models.map(({ slug, code, pdf }) => ({
                slug,
                code,
                pdf,
              }))}
            />
          </div>
          <aside>
            <h3>Service bulletins</h3>
            <p>See how bulletins are matched to a sample machine.</p>
            <LinkList
              items={[
                { label: "Serial number lookup", url: "/service-bulletins" },
                { label: "Order parts", url: "/parts-order" },
                {
                  label: "Annual inspection forms",
                  url: "/annual-inspection-forms",
                },
              ]}
            />
          </aside>
        </section>
      </>
    );
  if (slug === "warranty" || slug === "annual-inspection-forms") {
    const warranty = slug === "warranty";
    return (
      <>
        {crumbs}
        <Intro
          title={title}
          description={
            warranty
              ? "Review the original PDFs or try a demo form. This preview cannot verify coverage, register a machine or file a claim."
              : "Download the original pre-delivery or annual inspection forms. The demo does not conduct or record inspections."
          }
        />
        <section className="shell block resources">
          <LinkList items={warranty ? links.warranty : links.inspection} />
          <aside>
            <h3>{warranty ? "Warranty questions" : "Need help?"}</h3>
            {warranty && staging && <ClaimInstructions />}
            <p>
              These documents are reference copies. Use fictional details in the
              demo.
            </p>
            {warranty && (
              <a className="btn" href={page("warranty-claim")}>
                Try a demo claim <Icon />
              </a>
            )}
            <LinkList
              items={[
                { label: "Service & support", url: "/service" },
                { label: "Contact us", url: "/contact" },
              ]}
            />
          </aside>
        </section>
      </>
    );
  }
  notFound();
}
