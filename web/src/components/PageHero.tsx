/** Bright-green header band for inner pages: eyebrow, heavy uppercase headline, intro, optional actions. */
export function PageHero({
  eyebrow,
  title,
  children,
  actions,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  align?: "center" | "left";
}) {
  const centred = align === "center";
  return (
    <section className="bg-bright text-forest">
      <div
        className={`mx-auto max-w-7xl px-5 pt-10 pb-14 md:px-8 md:pt-14 md:pb-20 ${centred ? "text-center" : ""}`}
      >
        <p className="eyebrow">{eyebrow}</p>
        <h1 className={`display mt-4 text-balance text-[clamp(2.5rem,6.5vw,4.5rem)] ${centred ? "mx-auto max-w-5xl" : "max-w-5xl"}`}>
          {title}
        </h1>
        {children && (
          <div
            className={`mt-6 text-lg leading-relaxed font-semibold ${centred ? "mx-auto max-w-2xl" : "max-w-2xl"}`}
          >
            {children}
          </div>
        )}
        {actions && (
          <div className={`mt-8 flex flex-wrap gap-3 ${centred ? "justify-center" : ""}`}>{actions}</div>
        )}
      </div>
    </section>
  );
}
