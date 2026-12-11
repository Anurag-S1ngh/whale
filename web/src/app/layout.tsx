import type { Metadata } from "next";
import { DM_Sans, Inter } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const display = DM_Sans({ variable: "--font-display", subsets: ["latin"], weight: ["500"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Proof: bake to demand, not to habit",
  description:
    "Proof tells a bakery how much of each item to bake, and when, so less ends up in the bin. Tested on 21 months of real bakery sales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="flex-1">{children}</main>
        <footer className="mt-24 bg-cream-2 px-5 py-10 md:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 text-[13px] md:flex-row md:items-center md:justify-between">
            <span className="heading text-xl">Proof</span>
            <span>Arbiter Hacks V1, Rethinking Waste</span>
            <span>Data: French bakery daily sales (Kaggle, M. Gimbert), Jan 2021 to Sep 2022</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
