import Link from "next/link";

export function ApiDown({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="font-serif text-3xl">The planning service isn&apos;t running</h1>
      <p className="mt-4 text-ink-2">{message}</p>
      <p className="mt-4 text-ink-2">Start it from the repo root:</p>
      <pre className="num mt-2 overflow-x-auto rounded-lg border border-line bg-card p-4 text-sm">
        cd ml && uv run uvicorn proof_ml.api:app --port 8790
      </pre>
      <p className="mt-6 text-ink-2">
        The{" "}
        <Link href="/impact" className="underline underline-offset-4">
          Impact
        </Link>{" "}
        page works without it.
      </p>
    </div>
  );
}
