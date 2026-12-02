import { PreviewPageIntro, previewPageMetadata } from "@/components/sections/PreviewPageIntro";
import { routes } from "@/config/navigation";

export const metadata = previewPageMetadata(routes.about);

export default function AboutPage() {
  return <PreviewPageIntro path={routes.about} />;
}
