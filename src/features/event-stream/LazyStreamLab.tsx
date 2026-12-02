"use client";

import dynamic from "next/dynamic";

import { ExperimentPlaceholder } from "@/features/lab/ExperimentPlaceholder";

/** Lazy-loaded: the stream engine and canvas renderer load only on this page, after render. */
export const LazyStreamLab = dynamic(() => import("./StreamLab"), {
  ssr: false,
  loading: () => <ExperimentPlaceholder label="the event stream" />,
});
