import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./theme.css";
import "./globals.css";

const headings = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: "Doppel — Find your brand’s content twin",
  description: "Find creators already making the kind of content your brand wants to be part of.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${headings.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
