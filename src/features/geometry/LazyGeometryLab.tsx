"use client";

import dynamic from "next/dynamic";

import { ExperimentPlaceholder } from "@/features/lab/ExperimentPlaceholder";

/** Lazy-loaded: geometry generation and the canvas renderer load only on this page, after render. */
export const LazyGeometryLab = dynamic(() => import("./GeometryLab"), {
  ssr: false,
  loading: () => <ExperimentPlaceholder label="the geometry renderer" />,
});
