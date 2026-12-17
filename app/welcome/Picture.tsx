import type { ReactNode } from "react";

// One drawing per question. Part 1, 2 and 3 are the three marking points.
const INK = "#211e17", CARD = "#fffcf5", GOLD = "#f2c14e", TEAL = "#0f4a4e";
const box = { fill: CARD, stroke: INK, strokeWidth: 3, strokeLinejoin: "round" } as const;

const Line = ({ d, c = INK, w = 5 }: { d: string; c?: string; w?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);
const Word = ({ x, y, size = 18, children }: { x: number; y: number; size?: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="800" fill={INK}>{children}</text>
);

export default function Picture({ topic, got, answered, alt }: { topic: number; got: boolean[]; answered: boolean; alt: string }) {
  const line = (i: number) => (got[i] ? INK : TEAL);
  const fill = (i: number) => (got[i] ? GOLD : CARD);
  const part = (i: number, x: number, y: number, children: ReactNode) => (
    <g className="w-part" opacity={answered ? 1 : 0.16}>
      {children}
      <circle cx={x} cy={y} r="15" fill={fill(i)} stroke={INK} strokeWidth="2.5" />
      <Word x={x} y={y + 5} size={15}>{i + 1}</Word>
    </g>
  );
  const shape = (i: number) => ({ ...box, fill: fill(i) });

  return (
    <svg className="w-picture" role="img" aria-label={alt} viewBox="0 0 520 200">
      {topic === 0 && (
        <>
          <Line d="M90 70Q260 92 430 70" w={3} />
          <path d="M210 82l28 6q22 16 44 0l28-6 30 30-22 20-12-10v66h-92v-66l-12 10-22-20z" {...box} />
          {part(0, 396, 82, <>
            <circle cx="440" cy="40" r="22" {...shape(0)} />
            <Line c={line(0)} d="M440 4v-2M440 76v8M404 40h-8M476 40h8M415 15l-6-6M465 65l6 6M415 65l-6 6M465 15l6-6" />
          </>)}
          {part(1, 330, 34, <Line c={line(1)} d="M232 66q-10-12 0-24t0-24M262 70q-10-12 0-24t0-24M292 66q-10-12 0-24t0-24" />)}
          {part(2, 60, 86, <Line c={line(2)} d="M40 120h90q20 0 18-16t-18-10M24 146h136M52 172h82q20 0 18 16t-18 10" />)}
        </>
      )}
      {topic === 1 && (
        <>
          <rect x="90" y="30" width="360" height="150" rx="18" {...box} />
          <path d="M270 40v130" stroke="#8c8675" strokeWidth="2" strokeDasharray="6 8" />
          {part(0, 270, 30, <>
            <Line c={line(0)} w={4} d="M232 70h-18M236 82h-30M296 128h-18M300 140h-30" />
            <circle cx="248" cy="76" r="8" {...shape(0)} />
            <circle cx="314" cy="134" r="8" {...shape(0)} />
          </>)}
          {part(1, 90, 30, [[120,60],[146,52],[172,66],[128,90],[158,86],[186,98],[118,122],[148,116],[176,132],[130,150],[160,156],[188,66]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="8" {...shape(1)} />
          )))}
          {part(2, 450, 30, <>
            {[[330,62],[392,104],[350,152],[420,146]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" {...shape(2)} />)}
            <Line c={line(2)} w={6} d="M206 105h116m-16-14l16 14-16 14" />
          </>)}
        </>
      )}
      {topic === 2 && (
        <>
          <circle cx="130" cy="84" r="24" {...box} />
          <path d="M90 180v-20q0-44 40-44t40 44v20" {...box} />
          {part(0, 296, 24, <>
            <ellipse cx="238" cy="48" rx="44" ry="32" {...shape(0)} />
            <path d="M238 66c-30-18-22-38-8-34 5 1 7 5 8 8 1-3 3-7 8-8 14-4 22 16-8 34z" {...box} strokeWidth={2.5} />
            <circle cx="190" cy="82" r="7" {...shape(0)} />
            <circle cx="172" cy="96" r="4" {...shape(0)} />
          </>)}
          {part(1, 300, 120, [168,152,136,120].map((y) => <ellipse key={y} cx="250" cy={y} rx="34" ry="10" {...shape(1)} />))}
          {part(2, 470, 56, <>
            <path d="M356 60h72l36 36-36 36h-72z" {...shape(2)} />
            <circle cx="428" cy="96" r="7" {...box} />
            <Line d="M374 96h30" w={4} />
            <circle cx="388" cy="162" r="24" {...box} />
            <Line c={line(2)} w={4} d="M388 148v14l12 8" />
          </>)}
        </>
      )}
      {topic === 3 && (
        <>
          <circle cx="120" cy="84" r="46" {...box} />
          <Line d="M120 56v28l20 12" w={4} />
          <Word x={120} y={166}>Time</Word>
          <circle cx="420" cy="62" r="22" {...box} />
          <path d="M382 134q0-42 38-42t38 42z" {...box} />
          <Line d="M400 58h40" w={12} />
          <Word x={420} y={166}>Thief</Word>
          {part(0, 60, 24, <Line c={line(0)} w={3} d="M60 24h120v120H60zM360 24h120v120H360z" />)}
          {part(1, 270, 44, <Line c={line(1)} w={9} d="M236 74h68M236 96h68" />)}
          {part(2, 330, 128, <>
            <rect x="228" y="128" width="84" height="38" rx="19" {...shape(2)} />
            <Word x={270} y={153} size={17}>like</Word>
            <Line d="M222 172l96-50" />
          </>)}
        </>
      )}
      {topic === 4 && (
        <>
          <rect x="60" y="50" width="150" height="100" rx="10" {...box} />
          <Line d="M40 164h190" w={8} />
          <rect x="390" y="34" width="90" height="142" rx="10" {...box} />
          <Line d="M406 66h58M406 96h58M406 126h58" w={4} />
          {part(0, 296, 40, <Line c={line(0)} w={6} d="M232 66h136m-16-12l16 12-16 12" />)}
          {part(1, 296, 164, <>
            <Line c={line(1)} w={6} d="M368 138H232m16-12l-16 12 16 12" />
            <path d="M284 86h24l12 12v26h-36z" {...shape(1)} />
          </>)}
          {part(2, 60, 50, <>
            <rect x="74" y="64" width="122" height="20" rx="4" {...shape(2)} />
            <rect x="74" y="94" width="56" height="42" rx="4" {...shape(2)} />
            <Line c={line(2)} d="M142 100h52M142 116h52M142 132h34" />
          </>)}
        </>
      )}
    </svg>
  );
}
