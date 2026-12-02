import { WorkIndex } from "@/components/sections/work/WorkIndex";
import { workCopy } from "@/content/work";
import { getRouteStatus, routes } from "@/config/navigation";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Work",
  description: workCopy.page.lede,
  path: routes.work,
  noIndex: getRouteStatus(routes.work) !== "live",
});

export default function WorkPage() {
  return <WorkIndex />;
}
