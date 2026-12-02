import { PreviewPageIntro, previewPageMetadata } from "@/components/sections/PreviewPageIntro";
import { routes } from "@/config/navigation";

export const metadata = previewPageMetadata(routes.work);

export default function WorkPage() {
  return <PreviewPageIntro path={routes.work} />;
}
