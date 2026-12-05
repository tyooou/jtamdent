export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2025-02-19";

export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";

// Studio and the build still load without a project ID; requests fail until it is set.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "missing-project-id";
