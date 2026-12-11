import { Baguette, Boule, Bubble, Clock, Coin, Croissant, Cupcake, Dot, Gear, Heart, Star, Wheat } from "./Cast";

type Item = { x: number; y: number; node: React.ReactNode; z?: number };

/** Absolutely positioned, overlapping pieces that pop in one after another. */
function Cluster({ items, className }: { items: Item[]; className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative select-none ${className ?? ""}`}>
      {items.map((it, i) => (
        <div
          key={i}
          className="pop absolute"
          style={{ left: `${it.x}%`, top: `${it.y}%`, zIndex: it.z ?? 1, animationDelay: `${120 + i * 70}ms` }}
        >
          {it.node}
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
        { x: 12, y: 14, z: 0, node: <Dot size={230} /> },
        { x: -10, y: 20, node: <Clock size={78} m={{ dur: 5.2, delay: 0.4 }} /> },
        { x: 30, y: 2, node: <Coin size={46} spin={{ dur: 8, delay: 1.2 }} /> },
        { x: 50, y: 6, z: 2, node: <Baguette size={128} bob={{ dur: 3.4 }} sway={{ dur: 4.4, delay: 0.3 }} blink={{ blink: 5.1 }} /> },
        { x: 82, y: 24, node: <Star size={42} m={{ dur: 2.6, delay: 0.5 }} /> },
        { x: 6, y: 47, z: 3, node: <Boule size={150} bob={{ dur: 3.9, delay: 0.6 }} sway={{ dur: 5.2 }} blink={{ blink: 4.2, delay: 1.1 }} /> },
        { x: 64, y: 50, z: 2, node: <Coin size={66} spin={{ dur: 6.5, delay: 2.4 }} /> },
        { x: 44, y: 76, node: <Heart size={40} m={{ dur: 2.9, delay: 0.2 }} /> },
        { x: 70, y: 72, node: <Wheat size={44} m={{ dur: 4.8, delay: 0.9 }} /> },
        { x: 20, y: 88, node: <Star size={30} color="var(--blue)" m={{ dur: 3.3, delay: 1.4 }} /> },
        { x: 88, y: 84, z: 0, node: <Dot size={70} color="var(--yellow-soft)" /> },
      ]}
    />
  );
}

export function RightCluster({ className }: { className?: string }) {
  return (
    <Cluster
      className={className}
      items={[
        { x: 36, y: 30, z: 0, node: <Dot size={250} /> },
        { x: 16, y: 6, node: <Star size={36} color="var(--red)" m={{ dur: 3.1, delay: 0.7 }} /> },
        { x: 34, y: 4, z: 2, node: <Croissant size={168} bob={{ dur: 3.6, delay: 0.2 }} sway={{ dur: 4.9, delay: 0.8 }} blink={{ blink: 4.9, delay: 0.5 }} /> },
        { x: 86, y: 12, node: <Coin size={62} spin={{ dur: 7.5, delay: 0.6 }} /> },
        { x: 4, y: 32, node: <Coin size={40} spin={{ dur: 9, delay: 3.1 }} /> },
        { x: 14, y: 52, z: 3, node: <Cupcake size={122} bob={{ dur: 3.2, delay: 0.9 }} sway={{ dur: 4.2, delay: 0.1 }} blink={{ blink: 5.4, delay: 1.6 }} /> },
        { x: 64, y: 46, z: 2, node: <Bubble size={84} m={{ dur: 3.7, delay: 0.4 }} /> },
        { x: 52, y: 80, node: <Heart size={34} m={{ dur: 3.4, delay: 1.1 }} /> },
        { x: 78, y: 76, node: <Gear size={54} m={{ dur: 6.5 }} /> },
        { x: 92, y: 58, z: 0, node: <Dot size={96} color="var(--blue-soft)" /> },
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
        { x: 30, y: 0, z: 3, node: <Croissant size={110} bob={{ dur: 3.7, delay: 0.3 }} sway={{ dur: 4.8, delay: 0.5 }} /> },
        { x: 60, y: 14, z: 2, node: <Boule size={90} bob={{ dur: 3.9, delay: 0.6 }} sway={{ dur: 5 }} /> },
        { x: 82, y: 2, node: <Star size={32} m={{ dur: 2.7 }} /> },
        { x: 84, y: 50, z: 2, node: <Cupcake size={64} bob={{ dur: 3.2, delay: 0.2 }} /> },
        { x: 50, y: 70, node: <Heart size={26} m={{ dur: 3, delay: 0.4 }} /> },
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
