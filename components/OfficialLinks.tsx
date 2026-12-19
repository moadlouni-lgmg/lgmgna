import type { ReactNode } from "react";
import { Icon } from "./icons";
import sites from "../content/public-links.json";

type Destination = keyof typeof sites;

// Explicit links only. Never construct a destination from a visitor's input.
export function OfficialLink({
  to,
  children,
  className,
}: {
  to: Destination;
  children: ReactNode;
  className?: string;
}) {
  const href = sites[to];
  const web = href.startsWith("https:");
  return (
    <a
      className={className}
      href={href}
      referrerPolicy="no-referrer"
      rel="noopener noreferrer"
      target={web ? "_blank" : undefined}
    >
      {children}
      {web && (
        <>
          <Icon name="external" size={16} />
          <span className="sr"> (opens in a new tab)</span>
        </>
      )}
    </a>
  );
}
const services: Record<string, [Destination, string]> = {
  "Sales-Inquiry": ["contact", "Contact Sales"],
  contact: ["contact", "Contact Sales"],
  "parts-order": ["parts", "Request parts"],
  "service-request": ["support", "Contact technical support"],
  "service-center-inquiry-form": [
    "center",
    "Request service in North Carolina",
  ],
  "media-contact": ["media", "Contact Media"],
  "warranty-registration": ["registration", "Register a machine"],
  "warranty-claim": ["warranty", "View claim instructions"],
  "newsletter-signup": ["newsletter", "Open the newsletter page"],
  survey: ["survey", "Open the customer survey"],
  "career-interest": ["careers", "View current openings"],
  "brochure-email": ["brochure", "Open the product brochure"],
};
export function OfficialService({ slug }: { slug: string }) {
  const service = services[slug];
  if (!service) return null;
  const [to, label] = service;
  return (
    <section className="official-service">
      <strong>Official {to === "survey" ? "survey" : "LGMG site"}</strong>
      <p>This link leaves staging. Your sample details stay here.</p>
      <OfficialLink to={to} className="text-link">
        {label}
      </OfficialLink>
    </section>
  );
}
export function ClaimInstructions() {
  return (
    <div className="claim-instructions">
      <strong>Filing a real claim</strong>
      <p>
        Complete the U.S. or Canadian claim form. Email it with the required
        supporting documents to{" "}
        <OfficialLink to="warrantyEmail">warranty@lgmgna.com</OfficialLink>.
      </p>
    </div>
  );
}
