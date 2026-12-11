import type { Metadata } from "next";
import { UploadClient } from "./UploadClient";

export const metadata: Metadata = { title: "Your bakery · Proof" };

export default function UploadPage() {
  return <UploadClient />;
}
