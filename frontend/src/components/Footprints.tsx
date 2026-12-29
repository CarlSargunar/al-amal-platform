// The trail that stands for the way from a request to a limb. It is drawn from
// a curve, on the server where possible, so no picture has to be downloaded.
type Point = [number, number];
type Curve = [Point, Point, Point, Point];

const TRAILS = {
  wide: {
    width: 1280,
    height: 250,
    count: 20,
    side: 17,
    scale: 1,
    curves: [
      [[1180, 60], [1010, 20], [960, 190], [800, 170]],
      [[800, 170], [640, 150], [620, 30], [450, 60]],
      [[450, 60], [290, 90], [300, 215], [60, 180]],
    ] as Curve[],
  },
  tall: {
    width: 84,
    height: 700,
    count: 12,
    side: 15,
    scale: 0.8,
    curves: [
      [[42, 10], [66, 140], [18, 220], [42, 340]],
      [[42, 340], [66, 450], [18, 560], [42, 690]],
    ] as Curve[],
  },
  short: {
    width: 76,
    height: 440,
    count: 8,
    side: 15,
    scale: 0.8,
    curves: [
      [[38, 10], [56, 90], [20, 150], [38, 220]],
      [[38, 220], [56, 300], [20, 360], [38, 430]],
    ] as Curve[],
  },
};

const at = (c: Curve, t: number): Point => {
  const u = 1 - t;
  const axis = (i: 0 | 1) =>
    u ** 3 * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t ** 3 * c[3][i];
  return [axis(0), axis(1)];
};

function placeSteps({ curves, count, side }: (typeof TRAILS)["wide"]) {
  const points = curves.flatMap((c) => Array.from({ length: 100 }, (_, i) => at(c, i / 100)));
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  return Array.from({ length: count }, (_, n) => {
    const i = Math.max(1, lengths.findIndex((l) => l >= (total * (n + 0.5)) / count));
    const [dx, dy] = [points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]];
    const long = Math.hypot(dx, dy);
    const foot = n % 2 ? 1 : -1;
    return {
      x: (points[i][0] - (dy / long) * side * foot).toFixed(1),
      y: (points[i][1] + (dx / long) * side * foot).toFixed(1),
      angle: ((Math.atan2(dy, dx) * 180) / Math.PI + 90).toFixed(0),
      foot,
    };
  });
}

const colours = {
  done: "fill-green stroke-green",
  now: "fill-blue stroke-blue",
  later: "fill-white stroke-field",
};

export type Stage = keyof typeof colours;

export default function Footprints({
  trail,
  stages,
  plain = false,
  className = "",
}: {
  trail: keyof typeof TRAILS;
  // One colour for each equal part of the way.
  stages: Stage[];
  // Round marks in place of footprints, for someone who asked for an arm or a hand.
  plain?: boolean;
  className?: string;
}) {
  const { width, height, count, scale } = TRAILS[trail];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden className={className} strokeWidth={2}>
      {placeSteps(TRAILS[trail]).map(({ x, y, angle, foot }, i) => (
        <g
          key={i}
          className={colours[stages[Math.floor((i / count) * stages.length)]]}
          transform={`translate(${x} ${y}) rotate(${angle}) scale(${foot * scale} ${scale})`}
        >
          {plain ? (
            <circle r="13" />
          ) : (
            <>
              <path d="M-8-30C2-36 13-27 13-11 13 0 9 6 8 12H-8C-9 4-14-4-14-14-14-22-12-27-8-30Z" />
              <path d="M-8 17H8C9 27 6 34 0 34-6 34-9 27-8 17Z" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
