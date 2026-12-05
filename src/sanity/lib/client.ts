import { createClient, type SanityClient } from "@sanity/client";
import { apiVersion, dataset, projectId } from "../env";

const readToken = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_WRITE_TOKEN;

/**
 * Server-side client for published content. When a token is configured (needed if the
 * dataset is private) it bypasses the CDN, since authenticated requests can't be cached there.
 */
export const readClient: SanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  perspective: "published",
  useCdn: !readToken,
  token: readToken,
});

/** Server-side client for mutations (subscriber and unsubscribe records). Never import from client components. */
export const writeClient: SanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  token: process.env.SANITY_API_WRITE_TOKEN,
});
