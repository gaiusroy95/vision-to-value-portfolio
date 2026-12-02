import { EmailLink } from "@/components/layout/ProfileMeta";
import { PreviewPageIntro, previewPageMetadata } from "@/components/sections/PreviewPageIntro";
import { footerCopy } from "@/content/copy";
import { routes } from "@/config/navigation";
import { toMailto } from "@/lib/content/links";
import { getContactEmail } from "@/lib/server/contact";

export const metadata = previewPageMetadata(routes.contact);

export default function ContactPage() {
  const email = getContactEmail();
  return (
    <PreviewPageIntro path={routes.contact}>
      <EmailLink href={toMailto(email)} email={email} label={footerCopy.emailLabel} />
    </PreviewPageIntro>
  );
}
