import Link from "next/link";

import { categories, workCopy } from "@/content/work";
import { routes } from "@/config/navigation";
import { countByCategory } from "@/lib/content/projects";
import { cn } from "@/lib/utils/cn";
import { type ProjectCategory } from "@/types/content";

export const categoryHref = (category?: ProjectCategory) =>
  category ? `${routes.work}/category/${category}` : routes.work;

/**
 * Category filter as plain links to statically generated pages
 * (/work/category/<id>): shareable URLs, works without JavaScript, and the
 * current filter is announced with aria-current.
 */
export function CategoryFilter({ active }: { active?: ProjectCategory }) {
  const counts = countByCategory();
  const items = [
    { id: undefined, label: workCopy.page.all, count: undefined },
    ...categories.map((category) => ({
      id: category.id,
      label: category.label,
      count: counts[category.id] ?? 0,
    })),
  ];

  return (
    <nav aria-label={workCopy.page.filterLabel}>
      <ul role="list" className="flex flex-wrap gap-2">
        {items.map((item) => {
          const current = item.id === active;
          return (
            <li key={item.label}>
              <Link
                href={categoryHref(item.id)}
                aria-current={current ? "page" : undefined}
                scroll={false}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 font-mono text-label uppercase transition-feedback",
                  current
                    ? "border-fg bg-fg text-bg"
                    : "border-border-strong text-fg-muted is-hover:border-fg is-hover:text-fg",
                )}
              >
                {item.label}
                {item.count !== undefined && (
                  <span className={cn(current ? "text-bg" : "text-fg-subtle")}>{item.count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
