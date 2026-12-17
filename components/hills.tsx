import { useId } from "react";

type Peak = { x: number; y: number; depth: number; half: number; seed: number };

// Peaks of the back and mid ridges (x, crest y). `depth` is how far the snow
// reaches below the crest; taller peaks hold more snow.
const BACK_PEAKS: Peak[] = [
  { x: 140, y: 78, depth: 34, half: 110, seed: 3 },
  { x: 470, y: 124, depth: 20, half: 95, seed: 11 },
  { x: 820, y: 92, depth: 30, half: 110, seed: 7 },
  { x: 1180, y: 128, depth: 18, half: 95, seed: 19 },
  { x: 1440, y: 150, depth: 12, half: 70, seed: 5 },
];
const MID_PEAKS: Peak[] = [
  { x: 240, y: 150, depth: 16, half: 95, seed: 23 },
  { x: 600, y: 148, depth: 18, half: 95, seed: 29 },
  { x: 960, y: 150, depth: 16, half: 95, seed: 31 },
  { x: 1320, y: 156, depth: 13, half: 90, seed: 37 },
];

/** Small deterministic PRNG so the snowline is identical on server and client. */
function rng(seed: number) {
  let t = seed * 9301 + 49297;
  return () => {
    t = (t * 9301 + 49297) % 233280;
    return t / 233280;
  };
}

/**
 * A snow cap for one peak: everything above a ragged snowline. The line is
 * jittered, sags lower near the crest, and dips into occasional gully streaks
 * where snow lingers. Points are joined with smooth curves so the edge reads
 * as drifted snow rather than a zigzag. The shape is clipped to its ridge, so
 * its top edge can simply run off the top of the viewBox.
 */
function capPath({ x, y, depth, half, seed }: Peak) {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let px = x - half; px <= x + half; px += 9) {
    const t = Math.abs(px - x) / half; // 0 at crest, 1 at edge
    let dy = depth * (1 - t * t * 0.9) + (r() - 0.5) * depth * 0.3;
    if (r() > 0.86 && t < 0.8) dy += depth * (0.45 + r() * 0.55); // gully streak
    pts.push([px, y + Math.max(dy, 1.5)]);
  }
  let d = `M${pts[0][0]} 0 L${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += ` Q${x0} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0]} ${last[1].toFixed(1)} L${last[0]} 0 Z`;
}

function Snow({
  peaks,
  clip,
  fill,
  soften,
  opacity,
}: {
  peaks: Peak[];
  clip: string;
  fill: string;
  soften: string;
  opacity: number;
}) {
  return (
    <g clipPath={`url(#${clip})`} opacity={opacity}>
      {peaks.map((p) => (
        <path key={p.x} fill={fill} filter={`url(#${soften})`} d={capPath(p)} />
      ))}
    </g>
  );
}

type HillsProps = {
  className?: string;
  /** Flip vertically so hills hang from the top as a divider. */
  flip?: boolean;
};

/**
 * Layered terraced-hill silhouette — a nod to Kigezi, the land of a
 * thousand hills. A pale, hazy back ridge with uneven peaks (a few rise
 * higher than the rest), a steeper mid ridge, and a gentle, gently-
 * rolling front ridge whose contour lines trace the terraces. Peaks are
 * offset so the ridges interlock. In winter the back and mid peaks carry
 * snow caps. Decorative only; fills its container.
 */
export function Hills({ className, flip = false }: HillsProps) {
  const id = useId().replace(/:/g, "");
  const backClip = `hills-back-${id}`;
  const midClip = `hills-mid-${id}`;
  const snowLight = `hills-snow-${id}`;
  const soften = `hills-soften-${id}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 320"
      preserveAspectRatio="none"
      className={className}
      style={flip ? { transform: "scaleY(-1)" } : undefined}
    >
      <defs>
        <clipPath id={backClip}>
          <path d="M0 168 C 63 168 77 78 140 78 C 212 78 228 188 300 188 C 377 188 393 124 470 124 C 551 124 569 192 650 192 C 727 192 743 92 820 92 C 901 92 919 186 1000 186 C 1081 186 1099 128 1180 128 C 1252 128 1268 184 1340 184 C 1385 184 1395 150 1440 150 L1440 320 L0 320 Z" />
        </clipPath>
        <clipPath id={midClip}>
          <path d="M0 200 C 108 200 132 150 240 150 C 321 150 339 224 420 224 C 501 224 519 148 600 148 C 681 148 699 226 780 226 C 861 226 879 150 960 150 C 1041 150 1059 224 1140 224 C 1221 224 1239 156 1320 156 C 1374 156 1386 200 1440 200 L1440 320 L0 320 Z" />
        </clipPath>
        {/* sunlit on the left, cool blue shadow on the lee side */}
        <linearGradient id={snowLight} x1="0" x2="1" y1="0" y2="0.35">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.42" stopColor="#fbfdff" />
          <stop offset="0.62" stopColor="#dde6ef" />
          <stop offset="1" stopColor="#b7c7d7" />
        </linearGradient>
        <filter id={soften} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="0.7" />
        </filter>
      </defs>

      {/* farthest, palest ridge — hazy, with uneven peak heights */}
      <path
        fill="var(--color-sage)"
        fillOpacity="0.55"
        d="M0 168 C 63 168 77 78 140 78 C 212 78 228 188 300 188 C 377 188 393 124 470 124 C 551 124 569 192 650 192 C 727 192 743 92 820 92 C 901 92 919 186 1000 186 C 1081 186 1099 128 1180 128 C 1252 128 1268 184 1340 184 C 1385 184 1395 150 1440 150 L1440 320 L0 320 Z"
      />
      {/* winter snow on the back ridge — hazier, like the ridge itself */}
      <Snow peaks={BACK_PEAKS} clip={backClip} fill={`url(#${snowLight})`} soften={soften} opacity={0.8} />

      {/* mid ridge — steeper, peaks offset to 240/600/960/1320 */}
      <path
        fill="var(--color-moss)"
        d="M0 200 C 108 200 132 150 240 150 C 321 150 339 224 420 224 C 501 224 519 148 600 148 C 681 148 699 226 780 226 C 861 226 879 150 960 150 C 1041 150 1059 224 1140 224 C 1221 224 1239 156 1320 156 C 1374 156 1386 200 1440 200 L1440 320 L0 320 Z"
      />
      {/* snow on the mid ridge — crisper, lit from the left */}
      <Snow peaks={MID_PEAKS} clip={midClip} fill={`url(#${snowLight})`} soften={soften} opacity={1} />

      {/* front ridge — closest, deepest; gentle, low-amplitude swells */}
      <path
        fill="var(--color-forest)"
        d="M0 262 C 99 262 121 244 220 244 C 333 244 357 276 470 276 C 583 276 607 242 720 242 C 837 242 863 278 980 278 C 1093 278 1117 246 1230 246 C 1325 246 1345 266 1440 266 L1440 320 L0 320 Z"
      />
      {/* terrace contour lines tracing the gentle front slope */}
      <g
        stroke="var(--color-forest-deep)"
        strokeOpacity="0.32"
        strokeWidth="1.5"
        fill="none"
      >
        <path d="M0 274 C 99 274 121 256 220 256 C 333 256 357 288 470 288 C 583 288 607 254 720 254 C 837 254 863 290 980 290 C 1093 290 1117 258 1230 258 C 1325 258 1345 278 1440 278" />
        <path d="M0 284 C 99 284 121 266 220 266 C 333 266 357 298 470 298 C 583 298 607 264 720 264 C 837 264 863 300 980 300 C 1093 300 1117 268 1230 268 C 1325 268 1345 288 1440 288" />
      </g>
    </svg>
  );
}
