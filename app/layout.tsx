import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { sections } from "@/components/data";
import { base, page, photo, official } from "@/components/paths";
import { Icon } from "@/components/icons";
import "./global.css";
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
    "Explore LGMG North America aerial lifts and telehandlers. Compare models, find specifications, and connect with local parts and service teams.",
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
                <a href="tel:+18332885464">+1 833-288-5464</a>
                <a href="mailto:sales@lgmgna.com">sales@lgmgna.com</a>
                <a href="mailto:parts@lgmgna.com">parts@lgmgna.com</a>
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
              {[
                ["LinkedIn", "https://www.linkedin.com/company/lgmgna/"],
                ["Facebook", "https://www.facebook.com/LGMGNorthAmerica"],
                ["Instagram", "https://www.instagram.com/lgmg_na/"],
                ["YouTube", "https://www.youtube.com/@lgmgnorthamerica4181"],
                ["X", "https://twitter.com/LgmgNorth"],
              ].map(([s, l]) => (
                <a key={s} href={l}>
                  {s}
                  <Icon name="external" size={14} />
                </a>
              ))}
            </div>
            <div className="legal">
              <span>© {new Date().getFullYear()} LGMG North America, Inc.</span>
              <a href={page("privacy-policy")}>Privacy policy</a>
              <a href={page("terms-of-use")}>Terms of use</a>
              <a href={page("terms-conditions")}>Terms and conditions</a>
              <a href={official}>
                Design preview · Visit official site{" "}
                <Icon name="external" size={14} />
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
