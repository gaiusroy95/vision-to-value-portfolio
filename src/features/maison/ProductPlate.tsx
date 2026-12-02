import { type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { type Shape } from "./engine/catalog";

/**
 * Product plate: a flat geometric drawing of the object in its finish color.
 * Stands in for photography (stock imagery is not used). Decorative: the
 * product name and finish are always given as text next to it.
 */
const SHAPES: Record<Shape, ReactNode> = {
  vase: <path d="M42 20h16v7c0 6 13 10 13 27 0 15-9 26-21 26S29 69 29 54c0-17 13-21 13-27z" />,
  bowl: <path d="M16 50h68c0 17-15 29-34 29S16 67 16 50z" />,
  lamp: (
    <>
      <path d="M33 20h34l8 28H25z" />
      <path d="M48 48h4v26h-4z" />
      <path d="M36 74h28v6H36z" />
    </>
  ),
  pendant: (
    <>
      <path d="M49 6h2v28h-2z" />
      <path d="M20 60c0-17 13-26 30-26s30 9 30 26z" />
    </>
  ),
  chair: <path d="M26 26h12v28h34v9h-4v19h-6V63H38v19h-6V63h-6z" />,
  cushion: <path d="M20 30q30-9 60 0 7 20 0 40-30 9-60 0-7-20 0-40z" />,
  throw: (
    <>
      <path d="M18 32h64v12H18z" />
      <path d="M22 47h58v12H22z" />
      <path d="M18 62h64v12H18z" />
    </>
  ),
  mug: (
    <>
      <path d="M28 32h34v36c0 6-4 10-10 10H38c-6 0-10-4-10-10z" />
      <path d="M62 40h6c5 0 8 4 8 9s-3 9-8 9h-6v-5h6c2 0 3-2 3-4s-1-4-3-4h-6z" />
    </>
  ),
  carafe: (
    <path d="M44 16h12v15c10 6 15 14 15 26v17c0 5-4 8-8 8H37c-4 0-8-3-8-8V57c0-12 5-20 15-26z" />
  ),
};

export function ProductPlate({
  shape,
  swatch,
  className,
}: {
  shape: Shape;
  swatch: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("block bg-surface-2", className)}>
      <path d="M10 82h80" className="stroke-border-strong" strokeWidth={0.75} />
      <g style={{ fill: swatch }} className="stroke-fg-subtle" strokeWidth={0.5}>
        {SHAPES[shape]}
      </g>
    </svg>
  );
}
