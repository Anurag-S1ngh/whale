import Link from "next/link";

export function ApiDown({ message }: { message: string }) {
  return (
    <section className="bg-bright text-forest">
      <div className="mx-auto max-w-3xl px-5 py-20 text-center md:px-8">
        <h1 className="display text-[clamp(2.25rem,6vw,4rem)]">The planning service isn&apos;t running</h1>
        <p className="mt-6 text-lg font-semibold">{message}</p>
        <p className="mt-4 font-semibold">Start it from the repo root:</p>
        <pre className="panel mx-auto mt-3 max-w-xl overflow-x-auto p-4 text-left text-sm">
          cd ml && uv run uvicorn proof_ml.api:app --port 8790
        </pre>
        <p className="mt-6 font-semibold">
          The{" "}
          <Link href="/impact" className="link">
            Impact
          </Link>{" "}
          page works without it.
        </p>
      </div>
    </section>
  );
}
