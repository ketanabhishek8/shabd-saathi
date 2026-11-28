import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "./components/Nav";
import { RegisterSW } from "./components/RegisterSW";

export const metadata: Metadata = {
  title: "Shabd Saathi · शब्द साथी",
  description: "Voice word-practice at home for stroke survivors with aphasia, in Hindi, Marathi and English.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f4f6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi">
      <body>
        <Nav />
        {children}
        <p className="footer">
          A practice tool to use alongside a speech therapist, not a diagnosis or treatment. ·{" "}
          <a href="/about">About, research and credits</a>
        </p>
        <RegisterSW />
      </body>
    </html>
  );
}
