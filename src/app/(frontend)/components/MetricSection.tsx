"use client";

import { useEffect, useRef, useState } from "react";
import Metric from "./Metric";
import ContactForm from "./ContactForm";
import { useMetrics } from "../hooks/useMetrics";

export default function MetricSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const metrics = useMetrics();

  // Start the count-up animations the first time the section scrolls into view.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -50px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div 
      ref={sectionRef}
      className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-5xl mx-auto p-8 md:p-6 lg:p-10"
    >
      {metrics.map((metric, index) => (
        <Metric
          key={metric.id}
          number={metric.number}
          duration={2000 + index * 500}
          isPlused={metric.isPlused}
          shouldStart={isVisible}
          title={metric.title}
          description={metric.description}
        />
      ))}
      <div className="col-span-1 md:col-span-3 rounded-2xl w-full border p-6 md:p-8 lg:p-10 mt-4 md:mt-0 scroll-mt-16 md:scroll-mt-28" id="contact">
        <h1 className="text-2xl md:text-3xl font-bold mb-2 md:mb-1">Interested?</h1>
        <p className="text-base md:text-lg text-gray-600 mb-3 md:mb-2">Let&apos;s chat over coffee.</p>
        <p className="text-sm md:text-base mb-6 md:mb-4 leading-relaxed">
          Have a project or idea in mind? I&apos;d love to chat and see how I can help bring your vision to life.
        </p>
        <ContactForm />
      </div>
    </div>
  );
}
