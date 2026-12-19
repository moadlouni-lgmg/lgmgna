import {
  routeMetadata,
  routeJsonLd,
  serializeJsonLd,
} from "@/components/metadata";
import { Hero } from "@/components/Hero";
import { articles } from "@/components/data";
import { OfficialLink } from "@/components/OfficialLinks";
import { page, photo, staging } from "@/components/paths";
import { Title, Stories, Categories, Callout } from "@/components/Common";
import { Icon } from "@/components/icons";
export const metadata = routeMetadata();
export default function Home() {
  const jsonLd = routeJsonLd();
  return (
    <>
      <Hero />
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}
      <section className="shell equipment">
        <Title slug="products" label="View all models">
          Our Equipment
        </Title>
        <Categories />
      </section>
      <section className="service-band">
        <div className="shell split">
          <img
            loading="lazy"
            src={photo("service")}
            alt="LGMG technician servicing a lift"
          />
          <div>
            <div className="kicker">Parts &amp; Service</div>
            <h2>Support for your fleet</h2>
            <p>
              Find parts, explore service options or try a sample support
              request.
            </p>
            {[
              "Service & technical support",
              "Order parts",
              "Find manuals & bulletins",
              "North Carolina Service Center",
            ].map((s, i) => (
              <a
                key={s}
                className="band-link"
                href={page(
                  [
                    "service",
                    "parts-order",
                    "manuals-parts-bulletins",
                    "service-center",
                  ][i],
                )}
              >
                {s}
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="shell block">
        <Title slug="press" label="All news">
          Latest from LGMG
        </Title>
        <Stories posts={articles.slice(0, 3)} />
      </section>
      <section className="about-band shell split">
        <div>
          <div className="kicker">LGMG North America</div>
          <h2>Built for rental</h2>
          <p>
            From our headquarters in The Colony, Texas, we support rental fleets
            across the United States and Canada with aerial lifts, telehandlers
            and local technical support.
          </p>
          <a className="text-link" href={page("about")}>
            About LGMG <Icon />
          </a>
          <p className="note">
            {staging ? (
              <OfficialLink className="text-link" to="youtube">
                Watch LGMG North America videos
              </OfficialLink>
            ) : (
              "The original video is unavailable in the demo."
            )}
          </p>
        </div>
        <img loading="lazy" src={photo("team")} alt="LGMG North America team" />
      </section>
      <Callout />
    </>
  );
}
