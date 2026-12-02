import { PreviewPageIntro, previewPageMetadata } from "@/components/sections/PreviewPageIntro";
import { routes } from "@/config/navigation";

export const metadata = previewPageMetadata(routes.expertise);

export default function ExpertisePage() {
  return <PreviewPageIntro path={routes.expertise} />;
}
