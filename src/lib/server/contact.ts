import "server-only";

import { serverEnv } from "@/config/env.server";

/**
 * Public contact address, configured by the owner via CONTACT_EMAIL.
 * Returns undefined when unset so the UI can omit it gracefully.
 */
export function getContactEmail(): string | undefined {
  return serverEnv.contactEmail;
}
