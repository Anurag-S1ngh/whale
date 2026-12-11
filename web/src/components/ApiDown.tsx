import Link from "next/link";
import { MiniCluster } from "@/components/illustrations/Clusters";

export function ApiDown({ message }: { message: string }) {
  return (
    <section className="mx-auto max-w-2xl px-5 py-16 text-center md:px-8">
      <MiniCluster variant={1} className="mx-auto h-40 w-44" />
      <h1 className="heading mt-4 text-[clamp(2rem,5vw,2.75rem)]">The planning service isn&apos;t running</h1>
      <p className="mt-4 text-body">{message}</p>
      <p className="mt-4 text-body">Start it from the repo root:</p>
      <pre className="ui mx-auto mt-3 max-w-xl overflow-x-auto p-4 text-left text-sm">
        cd ml && uv run uvicorn whale_ml.api:app --port 8790
      </pre>
      <p className="mt-6 text-body">
        The{" "}
        <Link href="/impact" className="link">
          Impact
        </Link>{" "}
        page works without it.
      </p>
    </section>
  );
}
