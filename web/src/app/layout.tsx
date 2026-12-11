import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const display = Fraunces({ variable: "--font-display", subsets: ["latin"], axes: ["opsz"] });
const body = Inter_Tight({ variable: "--font-body", subsets: ["latin"] });
const num = IBM_Plex_Mono({ variable: "--font-num", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Proof: bake to demand, not to habit",
  description:
    "Proof tells a bakery how much of each item to bake, and when, so less ends up in the bin. Tested on 21 months of real bakery sales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${num.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line px-6 py-6 text-sm text-ink-2">
          <div className="mx-auto max-w-6xl flex flex-wrap justify-between gap-2">
            <span>Proof · Arbiter Hacks V1, Rethinking Waste</span>
            <span>
              Data: French bakery daily sales (Kaggle, M. Gimbert), Jan 2021 to Sep 2022
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
