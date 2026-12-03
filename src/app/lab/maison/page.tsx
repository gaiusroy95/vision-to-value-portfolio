import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { LabIntro } from "@/features/lab/LabIntro";
import { MaisonStore } from "@/features/maison/MaisonStore";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Maison · Storefront demonstration",
  description:
    "A home-goods storefront: catalog filters, product variants, a cart with live pricing and a simulated checkout. Invented products; no payment is ever taken.",
  path: `${routes.lab}/maison`,
});

export default function MaisonLabPage() {
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="maison"
        description="A home-goods storefront: browse, choose a finish and size, build a cart and check out. The products are invented and the checkout is simulated: there are no payment fields."
      />
      <Container>
        <LabJsonLd slug="maison" />
        <MaisonStore />
      </Container>
    </div>
  );
}
