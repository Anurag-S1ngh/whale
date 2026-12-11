import type { Metadata } from "next";
import { Archivo_Black, Inter } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const display = Archivo_Black({ variable: "--font-display", subsets: ["latin"], weight: "400" });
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
        <footer className="on-dark bg-forest px-5 py-10 text-sm text-bright md:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <span className="display text-2xl">Proof</span>
            <span className="font-semibold">Arbiter Hacks V1, Rethinking Waste</span>
            <span className="text-bright/90">
              Data: French bakery daily sales (Kaggle, M. Gimbert), Jan 2021 to Sep 2022
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
