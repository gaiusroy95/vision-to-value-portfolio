import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { TextLink } from "@/components/ui/TextLink";
import { Label } from "@/components/ui/Typography";
import { type ResolvedAvailability } from "@/lib/content/availability";
import { type ResolvedLink } from "@/lib/content/links";
import { cn } from "@/lib/utils/cn";

/**
 * Configurable availability (src/content/profile.ts → availability).
 * Renders nothing when unset, or draft in production.
 */
export function AvailabilityIndicator({
  availability,
  showDate = true,
  className,
}: {
  availability: ResolvedAvailability | null;
  showDate?: boolean;
  className?: string;
}) {
  if (!availability) return null;
  const content = (
    <span className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <StatusIndicator tone={availability.tone} label={availability.label} />
      {showDate && availability.asOf && <Label>Updated {availability.asOf}</Label>}
    </span>
  );
  return availability.isDraft ? (
    <DraftMarker label="Draft availability">{content}</DraftMarker>
  ) : (
    content
  );
}

/**
 * Professional links (src/content/profile.ts → links). Invalid, placeholder or
 * unverified (in production) destinations are already filtered out; renders
 * nothing when the list is empty.
 */
export function ProfessionalLinks({
  links,
  heading,
  headingId,
  className,
}: {
  links: readonly ResolvedLink[];
  heading?: string;
  headingId?: string;
  className?: string;
}) {
  if (links.length === 0) return null;
  return (
    <div className={className}>
      {heading && (
        <Label as="p" id={headingId} className="mb-4">
          {heading}
        </Label>
      )}
      <ul
        className="flex flex-col gap-2"
        role="list"
        aria-labelledby={heading ? headingId : undefined}
      >
        {links.map((link) => {
          const item = (
            <TextLink href={link.href} variant="quiet" external className="text-body-s">
              {link.label}
              {link.handle && (
                <span className="ml-2 text-fg-subtle no-underline">{link.handle}</span>
              )}
            </TextLink>
          );
          return <li key={link.href}>{link.isDraft ? <DraftMarker>{item}</DraftMarker> : item}</li>;
        })}
      </ul>
    </div>
  );
}

/** Direct email link, only when CONTACT_EMAIL is configured. */
export function EmailLink({
  href,
  email,
  label,
  className,
}: {
  href: string | undefined;
  email: string | undefined;
  label?: string;
  className?: string;
}) {
  if (!href || !email) return null;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-1", className)}>
      {label && <Label>{label}</Label>}
      <TextLink href={href} variant="quiet" className="text-body">
        {email}
      </TextLink>
    </p>
  );
}
