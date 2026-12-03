import { routes } from "@/config/navigation";
import { labExperiments } from "@/content/lab";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";

/** Breadcrumb structured data for a Lab exhibit (Home › Lab › Exhibit). */
export function LabJsonLd({ slug }: { slug: string }) {
  const exhibit = labExperiments.find((e) => e.slug === slug && e.published);
  if (!exhibit) return null;
  return (
    <JsonLd
      data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Lab", path: routes.lab },
        { name: exhibit.name, path: `${routes.lab}/${exhibit.slug}` },
      ])}
    />
  );
}
