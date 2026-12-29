import type { UrlRule } from "sanity";

/** Validation for an optional LinkedIn profile link: https, on linkedin.com. */
export const linkedinValidation = (rule: UrlRule) =>
  rule.uri({ scheme: ["https"] }).custom((value) => {
    if (!value) return true;
    try {
      const host = new URL(value).hostname;
      return host === "linkedin.com" || host.endsWith(".linkedin.com") || "Must be a linkedin.com link";
    } catch {
      return "Must be a full link starting with https://";
    }
  });
