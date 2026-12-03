import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/card";

import Image, { alt as ogAlt, generateStaticParams as ogParams } from "./opengraph-image";

/** Same card for X/Twitter (summary_large_image). */
export const alt = ogAlt;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const generateStaticParams = ogParams;
export default Image;
