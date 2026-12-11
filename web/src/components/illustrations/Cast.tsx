/**
 * Original bakery cast: flat bright characters with dot eyes, small smiles and stick legs, plus props.
 * Decorative only (aria-hidden). Motion comes from the .anim-* classes in globals.css, each piece on
 * its own duration and delay so nothing moves in lockstep.
 */

const INK = "#343433";

type Motion = { dur?: number; delay?: number; blink?: number };
const vars = (m: Motion = {}) =>
  ({
    "--dur": `${m.dur ?? 3.2}s`,
    "--delay": `${m.delay ?? 0}s`,
    "--blink": `${m.blink ?? 4.6}s`,
  }) as React.CSSProperties;

function Eyes({ x1, x2, y, r = 3.2, m }: { x1: number; x2: number; y: number; r?: number; m?: Motion }) {
  return (
    <g className="anim-blink" style={vars(m)}>
      <circle cx={x1} cy={y} r={r} fill={INK} />
      <circle cx={x2} cy={y} r={r} fill={INK} />
    </g>
  );
}

function Smile({ cx, cy, w = 9 }: { cx: number; cy: number; w?: number }) {
  return (
    <path
      d={`M ${cx - w / 2} ${cy} Q ${cx} ${cy + w * 0.55} ${cx + w / 2} ${cy}`}
      fill="none"
      stroke={INK}
      strokeWidth={2.6}
      strokeLinecap="round"
    />
  );
}

function Legs({ x1, x2, y, len = 16 }: { x1: number; x2: number; y: number; len?: number }) {
  return (
    <g stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none">
      <path d={`M ${x1} ${y} L ${x1 - 1} ${y + len} l -5 0`} strokeLinejoin="round" />
      <path d={`M ${x2} ${y} L ${x2 + 1} ${y + len} l 5 0`} strokeLinejoin="round" />
    </g>
  );
}

/** Wraps a piece so it bobs (outer) and sways (inner) on independent loops. */
function Rig({ size, bob, sway, children, viewBox = "0 0 100 120" }: { size: number; bob?: Motion; sway?: Motion; children: React.ReactNode; viewBox?: string }) {
  return (
    <div className="anim-bob" style={{ ...vars(bob), width: size }}>
      <div className={sway ? "anim-sway" : undefined} style={vars(sway)}>
        <svg viewBox={viewBox} width="100%" aria-hidden="true" focusable="false" className="block overflow-visible">
          {children}
        </svg>
      </div>
    </div>
  );
}

export function Baguette({ size = 150, bob, sway, blink }: { size?: number; bob?: Motion; sway?: Motion; blink?: Motion }) {
  return (
    <Rig size={size} bob={bob} sway={sway}>
      <Legs x1={40} x2={60} y={96} />
      <rect x={30} y={4} width={40} height={96} rx={20} fill="var(--blue)" />
      <g stroke="#7fd8ff" strokeWidth={4} strokeLinecap="round">
        <path d="M 40 18 l 14 -6" />
        <path d="M 40 32 l 16 -7" />
      </g>
      <Eyes x1={43} x2={57} y={56} m={blink} />
      <Smile cx={50} cy={66} />
    </Rig>
  );
}

export function Boule({ size = 130, bob, sway, blink }: { size?: number; bob?: Motion; sway?: Motion; blink?: Motion }) {
  return (
    <Rig size={size} bob={bob} sway={sway}>
      <Legs x1={40} x2={60} y={96} />
      <ellipse cx={50} cy={64} rx={44} ry={36} fill="var(--red)" />
      <g stroke="#ff9a73" strokeWidth={4} strokeLinecap="round">
        <path d="M 30 40 q 20 -12 40 0" fill="none" />
        <path d="M 50 30 v 10" />
      </g>
      <Eyes x1={39} x2={61} y={64} r={3.6} m={blink} />
      <Smile cx={50} cy={76} w={11} />
    </Rig>
  );
}

export function Croissant({ size = 150, bob, sway, blink }: { size?: number; bob?: Motion; sway?: Motion; blink?: Motion }) {
  return (
    <Rig size={size} bob={bob} sway={sway}>
      <Legs x1={42} x2={58} y={78} len={18} />
      {/* Crescent: a thick arc with tapered ends and ridges across it. */}
      <path d="M 12 74 Q 50 4 88 74" fill="none" stroke="#f2b84b" strokeWidth={34} strokeLinecap="round" />
      <path d="M 12 70 Q 50 0 88 70" fill="none" stroke="var(--yellow)" strokeWidth={30} strokeLinecap="round" />
      <g stroke="#e9a93a" strokeWidth={3} strokeLinecap="round" fill="none">
        <path d="M 24 44 l 12 10" />
        <path d="M 76 44 l -12 10" />
        <path d="M 14 62 l 12 4" />
        <path d="M 86 62 l -12 4" />
      </g>
      <Eyes x1={43} x2={57} y={34} m={blink} />
      <Smile cx={50} cy={44} />
    </Rig>
  );
}

export function Cupcake({ size = 120, bob, sway, blink }: { size?: number; bob?: Motion; sway?: Motion; blink?: Motion }) {
  return (
    <Rig size={size} bob={bob} sway={sway}>
      <Legs x1={40} x2={60} y={98} len={14} />
      <path d="M 20 56 L 80 56 L 72 100 L 28 100 Z" fill="var(--green)" />
      <g stroke="#5fd3a3" strokeWidth={3} strokeLinecap="round">
        <path d="M 38 60 l 2 36" />
        <path d="M 50 60 v 36" />
        <path d="M 62 60 l -2 36" />
      </g>
      <path d="M 14 58 C 10 30 30 14 50 14 C 70 14 90 30 86 58 Z" fill="var(--beige)" />
      <circle cx={50} cy={10} r={7} fill="var(--red)" />
      <Eyes x1={41} x2={59} y={38} m={blink} />
      <Smile cx={50} cy={47} />
    </Rig>
  );
}

/* ---------- Props ---------- */

export function Coin({ size = 56, spin }: { size?: number; spin?: Motion }) {
  return (
    <div style={{ width: size, perspective: 400 }}>
      <div className="anim-spin" style={vars({ dur: 7, ...spin })}>
        <svg viewBox="0 0 60 60" width="100%" aria-hidden="true" focusable="false" className="block">
          <circle cx={30} cy={30} r={28} fill="#f5b83d" />
          <circle cx={30} cy={30} r={21} fill="var(--yellow)" />
          <text x={30} y={39} textAnchor="middle" fontSize={24} fontWeight={700} fill="#c98a12" fontFamily="system-ui">
            €
          </text>
        </svg>
      </div>
    </div>
  );
}

export function Star({ size = 40, color = "var(--yellow)", m }: { size?: number; color?: string; m?: Motion }) {
  return (
    <div className="anim-twinkle" style={{ ...vars(m), width: size }}>
      <svg viewBox="0 0 40 40" width="100%" aria-hidden="true" focusable="false" className="block">
        <path
          d="M20 2 L24.7 14.2 L37.6 14.9 L27.6 23.1 L30.9 35.6 L20 28.6 L9.1 35.6 L12.4 23.1 L2.4 14.9 L15.3 14.2 Z"
          fill={color}
          stroke={color}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function Heart({ size = 40, m }: { size?: number; m?: Motion }) {
  return (
    <div className="anim-bob" style={{ ...vars(m), width: size }}>
      <svg viewBox="0 0 40 36" width="100%" aria-hidden="true" focusable="false" className="block">
        <path d="M20 34 C 4 22 0 14 4 8 C 8 2 16 2 20 9 C 24 2 32 2 36 8 C 40 14 36 22 20 34 Z" fill="var(--red)" />
      </svg>
    </div>
  );
}

export function Clock({ size = 70, m }: { size?: number; m?: Motion }) {
  return (
    <div className="anim-sway" style={{ ...vars(m), width: size }}>
      <svg viewBox="0 0 60 60" width="100%" aria-hidden="true" focusable="false" className="block">
        <circle cx={30} cy={30} r={27} fill="#fff" stroke={INK} strokeWidth={3} />
        {/* 11:00 — Proof's first check */}
        <path d="M30 30 L 30 12" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d="M30 30 L 24 20" stroke="var(--red)" strokeWidth={4} strokeLinecap="round" />
        <circle cx={30} cy={30} r={3} fill={INK} />
      </svg>
    </div>
  );
}

export function Bubble({ size = 78, text = "+3", m }: { size?: number; text?: string; m?: Motion }) {
  return (
    <div className="anim-bob" style={{ ...vars(m), width: size }}>
      <svg viewBox="0 0 80 64" width="100%" aria-hidden="true" focusable="false" className="block overflow-visible">
        <path d="M10 4 H70 a8 8 0 0 1 8 8 V40 a8 8 0 0 1 -8 8 H32 L18 60 L20 48 H10 a8 8 0 0 1 -8 -8 V12 a8 8 0 0 1 8 -8 Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <text x={40} y={34} textAnchor="middle" fontSize={20} fontWeight={600} fill={INK} fontFamily="system-ui">
          {text}
        </text>
      </svg>
    </div>
  );
}

export function Wheat({ size = 46, m }: { size?: number; m?: Motion }) {
  return (
    <div className="anim-sway" style={{ ...vars(m), width: size }}>
      <svg viewBox="0 0 40 90" width="100%" aria-hidden="true" focusable="false" className="block">
        <path d="M20 88 V 20" stroke="var(--green)" strokeWidth={3} strokeLinecap="round" />
        {[24, 38, 52].map((y) => (
          <g key={y} fill="var(--yellow)">
            <ellipse cx={13} cy={y} rx={6} ry={10} transform={`rotate(-30 13 ${y})`} />
            <ellipse cx={27} cy={y} rx={6} ry={10} transform={`rotate(30 27 ${y})`} />
          </g>
        ))}
        <ellipse cx={20} cy={12} rx={6} ry={10} fill="var(--yellow)" />
      </svg>
    </div>
  );
}

export function Gear({ size = 54, color = "var(--blue)", m }: { size?: number; color?: string; m?: Motion }) {
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <div className="anim-twinkle" style={{ ...vars({ dur: 6, ...m }), width: size }}>
      <svg viewBox="0 0 60 60" width="100%" aria-hidden="true" focusable="false" className="block">
        {teeth.map((a) => (
          <rect key={a} x={26} y={2} width={8} height={12} rx={2} fill={color} transform={`rotate(${a} 30 30)`} />
        ))}
        <circle cx={30} cy={30} r={19} fill={color} />
        <circle cx={30} cy={30} r={7} fill="#fff" />
      </svg>
    </div>
  );
}

export function Dot({ size = 120, color = "var(--beige)" }: { size?: number; color?: string }) {
  return <div className="rounded-full" style={{ width: size, height: size, background: color }} />;
}
