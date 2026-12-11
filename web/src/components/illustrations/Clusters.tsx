import {
  Bars,
  Baguette,
  Boule,
  Bubble,
  Clock,
  Coin,
  Croissant,
  Cupcake,
  Donut,
  Dot,
  Gear,
  Heart,
  Receipt,
  Sparkle,
  Star,
  Toast,
  Wheat,
} from "./Cast";

/** x/y in % of the cluster box; d = parallax depth in px (how far it drifts with the mouse). */
type Item = { x: number; y: number; node: React.ReactNode; z?: number; d?: number };

/** Absolutely positioned, overlapping pieces that pop in one after another. */
/** Piece size is driven by the CSS variable --cluster-scale, set responsively by the caller. */
function Cluster({ items, className }: { items: Item[]; className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative select-none ${className ?? ""}`}>
      {items.map((it, i) => (
        <div
          key={i}
          className="pop absolute"
          style={{ left: `${it.x}%`, top: `${it.y}%`, zIndex: it.z ?? 1, animationDelay: `${120 + i * 70}ms` }}
        >
          <div className="parallax-layer" style={{ "--depth": it.d ?? 0 } as React.CSSProperties}>
            {/* Each piece grows from its own centre, so the arrangement is kept. */}
            <div style={{ transform: "scale(var(--cluster-scale, 1))" }}>{it.node}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function LeftCluster({ className }: { className?: string }) {
  return (
    <Cluster
      className={className}
      items={[
        { x: 12, y: 14, z: 0, d: 6, node: <Dot size={230} /> },
        { x: 56, y: 58, z: 0, d: 4, node: <Dot size={120} color="var(--blue-soft)" /> },
        { x: 84, y: 2, z: 0, d: 10, node: <Dot size={64} color="var(--yellow-soft)" /> },
        { x: -6, y: 4, d: 34, node: <Clock size={74} m={{ dur: 5.2, delay: 0.4 }} /> },
        { x: 30, y: 1, d: 40, node: <Coin size={46} spin={{ dur: 8, delay: 1.2 }} /> },
        {
          x: 50,
          y: 5,
          z: 2,
          d: 12,
          node: <Baguette size={124} bob={{ dur: 3.4 }} sway={{ dur: 4.4, delay: 0.3 }} blink={{ blink: 5.1 }} />,
        },
        { x: 40, y: 26, d: 46, node: <Sparkle size={26} m={{ dur: 2.4, delay: 0.6 }} /> },
        { x: 82, y: 22, d: 14, node: <Star size={40} m={{ dur: 2.6, delay: 0.5 }} /> },
        { x: 78, y: 38, z: 2, d: 12, node: <Receipt size={56} m={{ dur: 5.4, delay: 0.2 }} /> },
        {
          x: 40,
          y: 38,
          z: 3,
          d: 20,
          node: (
            <Toast
              size={100}
              bob={{ dur: 3.1, delay: 0.8 }}
              sway={{ dur: 4.7, delay: 0.4 }}
              blink={{ blink: 5.6, delay: 0.9 }}
            />
          ),
        },
        {
          x: 2,
          y: 50,
          z: 3,
          d: 18,
          node: (
            <Boule size={148} bob={{ dur: 3.9, delay: 0.6 }} sway={{ dur: 5.2 }} blink={{ blink: 4.2, delay: 1.1 }} />
          ),
        },
        { x: 66, y: 52, z: 2, d: 38, node: <Coin size={62} spin={{ dur: 6.5, delay: 2.4 }} /> },
        { x: 36, y: 80, z: 4, d: 42, node: <Donut size={58} m={{ dur: 6, delay: 0.3 }} /> },
        { x: 54, y: 74, d: 46, node: <Heart size={38} m={{ dur: 2.9, delay: 0.2 }} /> },
        { x: 68, y: 70, d: 28, node: <Wheat size={42} m={{ dur: 4.8, delay: 0.9 }} /> },
        { x: 78, y: 84, z: 2, d: 34, node: <Bars size={62} m={{ dur: 3.8, delay: 0.5 }} /> },
        { x: 16, y: 90, d: 40, node: <Star size={28} color="var(--blue)" m={{ dur: 3.3, delay: 1.4 }} /> },
        { x: 62, y: 93, d: 50, node: <Sparkle size={20} color="var(--red)" m={{ dur: 2.7, delay: 1 }} /> },
      ]}
    />
  );
}

export function RightCluster({ className }: { className?: string }) {
  return (
    <Cluster
      className={className}
      items={[
        { x: 36, y: 30, z: 0, d: 6, node: <Dot size={250} /> },
        { x: 92, y: 58, z: 0, d: 10, node: <Dot size={96} color="var(--blue-soft)" /> },
        { x: 4, y: 80, z: 0, d: 8, node: <Dot size={80} color="var(--green-soft)" /> },
        { x: 16, y: 6, d: 40, node: <Star size={34} color="var(--red)" m={{ dur: 3.1, delay: 0.7 }} /> },
        {
          x: 34,
          y: 3,
          z: 2,
          d: 22,
          node: (
            <Croissant
              size={164}
              bob={{ dur: 3.6, delay: 0.2 }}
              sway={{ dur: 4.9, delay: 0.8 }}
              blink={{ blink: 4.9, delay: 0.5 }}
            />
          ),
        },
        { x: 86, y: 10, d: 36, node: <Coin size={60} spin={{ dur: 7.5, delay: 0.6 }} /> },
        { x: 72, y: 28, z: 3, d: 42, node: <Donut size={64} m={{ dur: 5.6, delay: 0.4 }} /> },
        { x: 10, y: 36, d: 14, node: <Coin size={40} spin={{ dur: 9, delay: 3.1 }} /> },
        { x: 26, y: 42, d: 48, node: <Sparkle size={24} color="var(--blue)" m={{ dur: 2.5, delay: 0.3 }} /> },
        {
          x: 14,
          y: 52,
          z: 3,
          d: 20,
          node: (
            <Cupcake
              size={118}
              bob={{ dur: 3.2, delay: 0.9 }}
              sway={{ dur: 4.2, delay: 0.1 }}
              blink={{ blink: 5.4, delay: 1.6 }}
            />
          ),
        },
        { x: 62, y: 46, z: 2, d: 30, node: <Bubble size={82} m={{ dur: 3.7, delay: 0.4 }} /> },
        { x: 90, y: 40, z: 2, d: 26, node: <Receipt size={54} m={{ dur: 5.1, delay: 1.2 }} /> },
        { x: 42, y: 68, z: 2, d: 34, node: <Bars size={64} m={{ dur: 3.4, delay: 0.7 }} /> },
        { x: 60, y: 84, d: 46, node: <Heart size={32} m={{ dur: 3.4, delay: 1.1 }} /> },
        { x: 78, y: 74, d: 32, node: <Gear size={52} m={{ dur: 6.5 }} /> },
        { x: 30, y: 90, d: 50, node: <Sparkle size={20} m={{ dur: 2.3, delay: 0.8 }} /> },
        { x: 94, y: 88, d: 38, node: <Star size={30} m={{ dur: 2.9, delay: 0.2 }} /> },
      ]}
    />
  );
}

/** Compact cluster for small screens, sitting above the headline. */
export function MobileCluster({ className }: { className?: string }) {
  return (
    <Cluster
      className={className}
      items={[
        { x: 30, y: 6, z: 0, node: <Dot size={150} /> },
        { x: -4, y: 30, node: <Coin size={40} spin={{ dur: 7, delay: 1 }} /> },
        { x: 8, y: 6, z: 2, node: <Baguette size={74} bob={{ dur: 3.4 }} sway={{ dur: 4.4 }} /> },
        {
          x: 30,
          y: 0,
          z: 3,
          node: <Croissant size={110} bob={{ dur: 3.7, delay: 0.3 }} sway={{ dur: 4.8, delay: 0.5 }} />,
        },
        { x: 60, y: 14, z: 2, node: <Boule size={90} bob={{ dur: 3.9, delay: 0.6 }} sway={{ dur: 5 }} /> },
        { x: 82, y: 2, node: <Star size={32} m={{ dur: 2.7 }} /> },
        { x: 84, y: 50, z: 2, node: <Cupcake size={64} bob={{ dur: 3.2, delay: 0.2 }} /> },
        { x: 50, y: 70, node: <Heart size={26} m={{ dur: 3, delay: 0.4 }} /> },
        { x: 4, y: 62, z: 2, node: <Toast size={56} bob={{ dur: 3.1, delay: 0.5 }} /> },
        { x: 22, y: 78, node: <Sparkle size={18} m={{ dur: 2.4 }} /> },
        { x: 70, y: 0, node: <Sparkle size={16} color="var(--blue)" m={{ dur: 2.7, delay: 0.4 }} /> },
      ]}
    />
  );
}

/** A small trio for page headers. */
export function MiniCluster({ variant = 0, className }: { variant?: 0 | 1 | 2 | 3; className?: string }) {
  const sets: Item[][] = [
    [
      { x: 0, y: 30, z: 0, node: <Dot size={110} /> },
      { x: 18, y: 10, z: 2, node: <Croissant size={96} bob={{ dur: 3.6 }} sway={{ dur: 4.6 }} /> },
      { x: 70, y: 0, node: <Clock size={52} m={{ dur: 5 }} /> },
      { x: 62, y: 62, node: <Coin size={38} spin={{ dur: 7, delay: 1 }} /> },
    ],
    [
      { x: 10, y: 26, z: 0, node: <Dot size={110} color="var(--blue-soft)" /> },
      { x: 20, y: 6, z: 2, node: <Boule size={96} bob={{ dur: 3.8 }} sway={{ dur: 5 }} /> },
      { x: 72, y: 4, node: <Star size={34} m={{ dur: 2.8 }} /> },
      { x: 4, y: 70, node: <Heart size={28} m={{ dur: 3.1 }} /> },
    ],
    [
      { x: 8, y: 30, z: 0, node: <Dot size={110} color="var(--yellow-soft)" /> },
      { x: 26, y: 4, z: 2, node: <Cupcake size={86} bob={{ dur: 3.3 }} sway={{ dur: 4.2 }} /> },
      { x: 74, y: 40, node: <Coin size={44} spin={{ dur: 6.5 }} /> },
      { x: 0, y: 4, node: <Gear size={40} /> },
    ],
    [
      { x: 6, y: 28, z: 0, node: <Dot size={110} color="var(--green-soft)" /> },
      { x: 26, y: 0, z: 2, node: <Baguette size={74} bob={{ dur: 3.5 }} sway={{ dur: 4.4 }} /> },
      { x: 68, y: 30, node: <Bubble size={64} m={{ dur: 3.6 }} /> },
      { x: 0, y: 74, node: <Star size={28} color="var(--red)" m={{ dur: 3 }} /> },
    ],
  ];
  return <Cluster items={sets[variant]} className={className} />;
}
