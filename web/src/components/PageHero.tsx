import { MiniCluster } from "@/components/illustrations/Clusters";

/** Centred page header: eyebrow, round heading, secondary text, optional actions, flanked by small character trios. */
export function PageHero({
  eyebrow,
  title,
  children,
  actions,
  cast = [0, 1],
}: {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  cast?: [0 | 1 | 2 | 3, 0 | 1 | 2 | 3];
}) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center px-5 pt-10 pb-12 md:px-8 md:pt-16 md:pb-16 lg:grid-cols-[1fr_minmax(0,620px)_1fr]">
        <MiniCluster variant={cast[0]} className="hidden h-44 w-44 justify-self-start lg:block" />
        <div className="pop text-center">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="heading mt-3 text-[clamp(2.25rem,5.2vw,3.5rem)] text-balance">{title}</h1>
          {children && <div className="mx-auto mt-4 max-w-[480px] text-[15px] text-body">{children}</div>}
          {actions && <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>}
        </div>
        <MiniCluster variant={cast[1]} className="hidden h-44 w-44 justify-self-end lg:block" />
      </div>
    </section>
  );
}
