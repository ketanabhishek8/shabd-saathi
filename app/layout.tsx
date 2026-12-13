import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "./components/Nav";
import { Footer } from "./components/Footer";
import { RegisterSW } from "./components/RegisterSW";
import { PhoneFrame } from "./components/PhoneFrame";
import { TestingClock } from "./components/TestingClock";
import { PHONE_VIEW } from "@/lib/viewMode";

// Link previews need absolute URLs. On Vercel the production address is provided at build
// time; elsewhere set SITE_URL (see .env.example). Locally it falls back to localhost.
const siteUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "http://localhost:3000";

const title = "Shabd Saathi · शब्द साथी";
const description =
  "स्ट्रोक के बाद शब्द वापस लाने का अभ्यास, घर पर। Daily word practice at home for stroke survivors with aphasia, with a family member, in Hindi, Marathi and English.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s · Shabd Saathi" },
  description,
  applicationName: "Shabd Saathi",
  manifest: "/manifest.webmanifest",
  keywords: ["aphasia", "stroke", "speech therapy", "word finding", "Hindi", "Marathi", "अफ़ेज़िया", "स्ट्रोक", "लकवा"],
  openGraph: {
    type: "website",
    siteName: "Shabd Saathi",
    title,
    description,
    url: "/",
    locale: "hi_IN",
    alternateLocale: ["mr_IN", "en_IN"],
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Shabd Saathi (शब्द साथी): daily word practice at home after a stroke" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
  appleWebApp: { capable: true, title: "शब्द साथी", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f4f1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" data-view={PHONE_VIEW ? "phone" : "laptop"} suppressHydrationWarning>
      <body>
        <PhoneFrame>
          <TestingClock>
            <Nav />
            {children}
            <Footer />
          </TestingClock>
        </PhoneFrame>
        <RegisterSW />
      </body>
    </html>
  );
}
