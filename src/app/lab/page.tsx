import { PreviewPageIntro, previewPageMetadata } from "@/components/sections/PreviewPageIntro";
import { routes } from "@/config/navigation";

export const metadata = previewPageMetadata(routes.lab);

export default function LabPage() {
  return <PreviewPageIntro path={routes.lab} />;
}
