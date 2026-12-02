import {
  BASE_ROTATION,
  createLayout,
  DIAMOND,
  facetLight,
  type LayoutOptions,
  projectDiamond,
  type Vec2,
} from "@/features/hero/geometry";
import { cn } from "@/lib/utils/cn";

const r = (n: number) => Math.round(n * 10) / 10;
const pt = (p: Vec2) => `${r(p[0])},${r(p[1])}`;

interface HeroArtStaticProps {
  width: number;
  height: number;
  layout?: LayoutOptions;
  /** SVG alignment in its box. Desktop anchors bottom-left so the seed meets the headline. */
  align?: string;
  className?: string;
}

/**
 * Static "long exposure" of the hero transformation: every Fidelity stage in
 * one frame, earlier stages ghosted, the finished diamond crisp. Server-
 * rendered SVG (~6 KB), zero JavaScript. Used on mobile/tablet, for
 * reduced-motion users and wherever canvas is unavailable.
 */
export function HeroArtStatic({
  width,
  height,
  layout: options,
  align = "xMidYMid meet",
  className,
}: HeroArtStaticProps) {
  const layout = createLayout(width, height, options);
  const { points } = projectDiamond(
    layout.center,
    layout.radius,
    BASE_ROTATION.yaw,
    BASE_ROTATION.pitch,
  );
  const culet = points[DIAMOND.culet]!;
  const node = Math.max(5, layout.radius * 0.07);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={align}
      fill="none"
      aria-hidden="true"
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      {/* F0 · the seed */}
      <circle cx={r(layout.origin[0])} cy={r(layout.origin[1])} r="2.5" fill="var(--fg)" />

      {/* Dust that didn't make it */}
      <g fill="var(--fg-subtle)" opacity="0.45">
        {layout.dust.map((d, i) => (
          <circle key={i} cx={r(d.f1[0])} cy={r(d.f1[1])} r="1" />
        ))}
      </g>

      {/* F1 · structure — ghosted network */}
      <g
        stroke="var(--fg-muted)"
        strokeWidth="0.75"
        opacity="0.16"
        vectorEffect="non-scaling-stroke"
      >
        {DIAMOND.edges.map(([a, b], i) => (
          <line
            key={i}
            x1={r(layout.f1[a]![0])}
            y1={r(layout.f1[a]![1])}
            x2={r(layout.f1[b]![0])}
            y2={r(layout.f1[b]![1])}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      {/* F2 · build — grid-snapped nodes */}
      <g fill="var(--accent-signal)" opacity="0.32">
        {layout.f2.map((p, i) => (
          <rect key={i} x={r(p[0] - 1)} y={r(p[1] - 1)} width="2" height="2" />
        ))}
      </g>

      {/* F3 · value — the cut diamond */}
      <g>
        {DIAMOND.facets.map((facet, i) => (
          <polygon
            key={i}
            points={facet.map((v) => pt(points[v]!)).join(" ")}
            fill="var(--fg)"
            opacity={Math.round((0.015 + facetLight(points, facet) * 0.07) * 1000) / 1000}
          />
        ))}
      </g>
      <g stroke="var(--fg)" strokeWidth="1" opacity="0.9" strokeLinejoin="round">
        {DIAMOND.edges.map(([a, b], i) => (
          <line
            key={i}
            x1={r(points[a]![0])}
            y1={r(points[a]![1])}
            x2={r(points[b]![0])}
            y2={r(points[b]![1])}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <rect
        x={r(culet[0] - node / 2)}
        y={r(culet[1] + node * 0.6)}
        width={r(node)}
        height={r(node)}
        fill="var(--accent-value)"
      />
    </svg>
  );
}
