import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { sections } from "@/components/data";
import { OfficialLink } from "@/components/OfficialLinks";
import { base, page, photo, localReview, staging } from "@/components/paths";
import "./global.css";
import "./demo.css";
import localFont from "next/font/local";
const bodyFont = localFont({
  src: "../public/fonts/manrope.woff2",
  weight: "200 800",
  variable: "--body",
});
const displayFont = localFont({
  src: "../public/fonts/barlow.woff2",
  weight: "700",
  variable: "--display",
});
export const metadata: Metadata = {
  title: {
    default: "Aerial Lifts & Telehandlers | LGMG North America",
    template: "%s | LGMG North America",
  },
  description:
    "Explore LGMG North America aerial lifts and telehandlers. Compare models, find specifications and preview parts and service requests.",
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: false, follow: false },
  icons: { icon: base + "/images/icon.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bodyFont.variable + " " + displayFont.variable}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="demo-banner">
          {localReview ? (
            <>
              Local staging · Fictional data only ·{" "}
              <a href={page("review-inbox")}>Test inbox</a>
            </>
          ) : (
            <>
              {process.env.NEXT_PUBLIC_STAGING === "1"
                ? "Staging"
                : "Design demo"}{" "}
              <span>·</span> No live requests or lookups
            </>
          )}
        </div>
        <Header sections={sections} />
        <main id="main">{children}</main>
        <footer className="footer">
          <div className="shell">
            <div className="foot-grid">
              <div className="address">
                <a href={page()}>
                  <img
                    src={photo("logo-white")}
                    alt="LGMG"
                    width="165"
                    loading="lazy"
                  />
                </a>
                <strong>LGMG North America Inc.</strong>
                <p>
                  4105 Live Oak Drive, Suite 100
                  <br />
                  The Colony, TX 75056, USA
                </p>
                {staging ? (
                  <>
                    <OfficialLink to="phone">+1 833-288-5464</OfficialLink>
                    <span>Press 1 for Service or 2 for Parts</span>
                    <OfficialLink to="salesEmail">
                      sales@lgmgna.com
                    </OfficialLink>
                  </>
                ) : (
                  <span>+1 833-288-5464</span>
                )}
                <a href={page("Sales-Inquiry")}>Sales inquiry</a>
                <a href={page("parts-order")}>Parts inquiry</a>
              </div>
              {sections.map((s) => (
                <div key={s.label}>
                  <strong>{s.label}</strong>
                  {s.links.map((l) => (
                    <a key={l.slug} href={page(l.slug)}>
                      {l.title}
                    </a>
                  ))}
                  {s.label === "Company" && (
                    <a href={page("contact")}>Contact us</a>
                  )}
                </div>
              ))}
            </div>
            <div className="social">
              <a href={page("survey")}>Customer survey</a>
              <a href={page("service-request")}>Technical support</a>
              <a href={page("warranty-claim")}>Warranty claim</a>
              {staging ? (
                <>
                  <OfficialLink to="linkedin">LinkedIn</OfficialLink>
                  <OfficialLink to="facebook">Facebook</OfficialLink>
                  <OfficialLink to="instagram">Instagram</OfficialLink>
                  <OfficialLink to="youtube">YouTube</OfficialLink>
                  <OfficialLink to="twitter">X</OfficialLink>
                </>
              ) : (
                <span>Social media links are unavailable in this demo.</span>
              )}
            </div>
            <div className="legal">
              <span>© {new Date().getFullYear()} LGMG North America, Inc.</span>
              <a href={page("privacy-policy")}>Privacy policy</a>
              <a href={page("terms-of-use")}>Terms of use</a>
              <a href={page("terms-conditions")}>Terms and conditions</a>
              <span>Design preview · No live submissions</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
