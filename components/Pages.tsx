import { notFound } from "next/navigation";
import { articles, pages, links, models, directory } from "./data";
import { page, photo, official } from "./paths";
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
import { Quote } from "./Quote";
const formPages: Record<string, [string, string, string, string, string?]> = {
  "parts-order": [
    "Order parts",
    "Have your model and serial number ready so the parts team can identify the correct components. Call 833-288-5464 and press 2, or send your request online.",
    "Open parts form",
    "service",
    "parts@lgmgna.com",
  ],
  "media-contact": [
    "Media inquiries",
    "For press information, product photography or interview requests, contact the North American team. Include your publication and deadline.",
    "Contact media team",
    "show",
  ],
  "service-center-inquiry-form": [
    "Service center inquiry",
    "Tell the North Carolina team which machines need service, what work is required and where your fleet is located. Call 704-396-6262 to discuss your repair.",
    "Open service form",
    "workshop",
    "ServiceCenter.NC@lgmgna.com",
  ],
  "newsletter-signup": [
    "LGMG newsletter",
    "Get new product announcements, company news and service updates from LGMG North America.",
    "Sign up for news",
    "race",
  ],
  "warranty-registration": [
    "Register your machine",
    "Register each machine separately within 10 days of a change of ownership. Have the machine and engine serial numbers, purchase date, hour meter reading and ownership details available.",
    "Open registration form",
    "technician",
    "warranty@lgmgna.com",
  ],
  "service-bulletins": [
    "Service bulletins",
    "Use your machine’s serial number to find applicable service bulletins. You’ll find it on the machine’s identification plate.",
    "Look up a serial number",
    "warehouse",
  ],
};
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
function Contact() {
  return (
    <>
      <Intro
        title="Contact us"
        description="Our North American team is based in The Colony, Texas."
      />
      <section className="shell block split contact">
        <div>
          <h2>LGMG North America</h2>
          <p>
            4105 Live Oak Drive, Suite 100
            <br />
            The Colony, TX 75056, USA
          </p>
          <a className="text-link" href="tel:+18332885464">
            <Icon name="phone" />
            833-288-5464
          </a>
          <p>Press 1 for service or 2 for parts.</p>
          <div className="actions">
            <a className="btn" href={page("Sales-Inquiry")}>
              Request a Quote
              <Icon />
            </a>
            <a className="btn outline" href={official + "contact"}>
              Contact form
              <Icon name="external" />
            </a>
          </div>
          <LinkList
            items={[
              ["Sales", "Sales-Inquiry"],
              ["Parts orders", "parts-order"],
              ["Service & technical support", "service"],
              ["North Carolina Service Center", "service-center"],
              ["Warranty registration", "warranty-registration"],
              ["Media inquiries", "media-contact"],
            ].map(([label, path]) => ({ label, url: "/" + path }))}
          />
        </div>
        <div>
          <img alt="LGMG North America office" src={photo("office")} />
          <h3>How was your experience?</h3>
          <p>Share your feedback with our team.</p>
          <a className="text-link" href={links.survey}>
            Take the customer survey <Icon name="external" />
          </a>
        </div>
      </section>
    </>
  );
}
function Article({ post }: { post: (typeof articles)[number] }) {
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
          className="article-photo"
          src={photo(post.image)}
          alt={post.title}
        />
        <Body blocks={post.body} />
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
function About({ slug, title }: { slug: keyof typeof pages; title: string }) {
  const service = slug === "service",
    center = slug === "service-center",
    image = images[slug];
  if (!image)
    return (
      <section className="shell legal-page">
        <h1>{title}</h1>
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
              <a href="tel:+18332885464" className="btn">
                833-288-5464 · Press 1<Icon name="phone" />
              </a>
              <a className="text-link" href={official + "service"}>
                Service form
                <Icon name="external" />
              </a>
            </div>
          ) : center ? (
            <div className="actions">
              <a className="btn" href={page("service-center-inquiry-form")}>
                Request Service
                <Icon />
              </a>
              <a className="text-link" href="tel:+17043966262">
                704-396-6262
              </a>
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
        <Body blocks={pages[slug].slice(1)} />
        <aside>
          {center ? (
            <>
              <h3>Visit the service center</h3>
              <p>
                1431 Delta Drive
                <br />
                Gastonia, NC 28052
              </p>
              <a
                className="text-link"
                href="https://www.google.com/maps/search/?api=1&query=1431+Delta+Drive+Gastonia+NC+28052"
              >
                Get directions <Icon name="external" size={17} />
              </a>
              <p>
                <a href="mailto:ServiceCenter.NC@lgmgna.com">
                  ServiceCenter.NC@lgmgna.com
                </a>
              </p>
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
  if (slug === "contact")
    return (
      <>
        {crumbs}
        <Contact />
      </>
    );
  if (slug === "Sales-Inquiry")
    return (
      <>
        {crumbs}
        <Quote
          models={models.map(({ slug, code, name }) => ({ slug, code, name }))}
        />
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
          <Stories posts={articles.filter((a) => slug === "press" || a.blog)} />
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
          description="Explore openings across North America. To apply, email your resume to hr@lgmgna.com."
        >
          <a className="btn" href="mailto:hr@lgmgna.com">
            Email your resume
            <Icon name="mail" />
          </a>
        </Intro>
        <section className="shell block">
          <Title>Current openings</Title>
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
              Explore our complete North American product line. Open the PDF to
              print a copy or save it for later.
            </p>
            <div className="actions">
              <a className="btn" href={links.brochure}>
                View brochure
                <Icon name="download" />
              </a>
              <a
                className="text-link"
                href={
                  "mailto:?subject=LGMG%20Product%20Brochure&body=" +
                  encodeURIComponent(official + "brochure")
                }
              >
                Share by email
                <Icon name="mail" />
              </a>
            </div>
          </div>
          <img src={photo("expo")} alt="LGMG equipment lineup" />
        </section>
      </>
    );
  if (Object.hasOwn(formPages, slug)) {
    const [heading, description, label, image, email] = formPages[slug];
    return (
      <>
        {crumbs}
        <section className="shell split block inquiry">
          <div>
            <div className="kicker">{entry.topic}</div>
            <h1>{heading}</h1>
            <p>{description}</p>
            <div className="actions">
              <a className="btn" href={official + slug}>
                {label}
                <Icon name="external" />
              </a>
            </div>
            <p className="note">
              Continue on lgmgna.com to use the live{" "}
              {slug === "service-bulletins" ? "lookup" : "form"}.
            </p>
            {email && (
              <a className="text-link" href={"mailto:" + email}>
                <Icon name="mail" size={19} />
                {email}
              </a>
            )}
            {slug === "warranty-registration" && (
              <p>
                <a className="text-link" href={page("warranty")}>
                  Warranty claim forms
                  <Icon />
                </a>
              </p>
            )}
            {slug === "parts-order" && (
              <p>
                <a className="text-link" href={page("manuals-parts-bulletins")}>
                  Parts manuals and catalogs
                  <Icon />
                </a>
              </p>
            )}
            {slug === "service-bulletins" && (
              <p>
                <a className="text-link" href={links.manuals[5].url}>
                  All service advisories <Icon name="external" />
                </a>
              </p>
            )}
          </div>
          <img src={photo(image)} alt="" />
        </section>
      </>
    );
  }
  if (
    ["warranty", "manuals-parts-bulletins", "annual-inspection-forms"].includes(
      slug,
    )
  ) {
    const warranty = slug === "warranty",
      manuals = slug === "manuals-parts-bulletins";
    return (
      <>
        {crumbs}
        <Intro
          title={title}
          description={
            warranty
              ? "For a warranty claim, email the completed form and supporting documents to warranty@lgmgna.com."
              : manuals
                ? "Search LGMG’s library for your model. To order parts, call 833-288-5464 and press 2."
                : "Download the pre-delivery inspection checklist or annual MEWP inspection form."
          }
        />
        <section className="shell block resources">
          <LinkList
            items={
              warranty
                ? links.warranty
                : manuals
                  ? [
                      ...links.manuals,
                      {
                        label: "Serial number lookup",
                        url: "/service-bulletins",
                      },
                    ]
                  : links.inspection
            }
          />
          <aside>
            <h3>{warranty ? "Warranty questions" : "Need help?"}</h3>
            <p>For technical support, call 833-288-5464 and press 1.</p>
            <a
              className="text-link"
              href={warranty ? "mailto:warranty@lgmgna.com" : page("service")}
            >
              {warranty ? "Email warranty team" : "Service & support"}
              <Icon />
            </a>
          </aside>
        </section>
      </>
    );
  }
  notFound();
}
