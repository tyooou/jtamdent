"use client";

import { useEffect, useState } from "react";

export type MetricData = {
  id: string;
  title: string;
  description: string;
  number: number;
  isPlused: boolean;
  order: number;
};

const currentYear = new Date().getFullYear();

/** Shown until Sanity's metrics arrive, and kept when it has none. */
export const DEFAULT_METRICS: MetricData[] = [
  {
    id: "hours-of-content",
    title: "Hours of content",
    description: "Capturing compelling visual stories that showcase the artistry of modern dentistry.",
    number: 300 + (currentYear - 2026) * 100, // 300 in 2026, +100 per year
    isPlused: true,
    order: 0,
  },
  {
    id: "projects-completed",
    title: "Projects completed",
    description: "From chairside cases to comprehensive event documentation, each project is client-tailored to tell a unique story.",
    number: 25 + (currentYear - 2026) * 5, // 25 in 2026, +5 per year
    isPlused: true,
    order: 1,
  },
  {
    id: "years-of-experience",
    title: "Years of experience",
    description: "Combining dental industry knowledge with professional photography and videography expertise.",
    number: currentYear - 2018, // 2026 - 2018 = 8
    isPlused: true,
    order: 2,
  },
];

/** The metrics from Sanity (`/api/metrics`), or the defaults when it has none or can't be reached. */
export function useMetrics(): MetricData[] {
  const [metrics, setMetrics] = useState<MetricData[]>(DEFAULT_METRICS);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/metrics?limit=10")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { docs?: MetricData[] } | null) => {
        if (!cancelled && data?.docs && data.docs.length > 0) setMetrics(data.docs);
      })
      .catch((error) => console.error("Error fetching metrics:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  return metrics;
}
