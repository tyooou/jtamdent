"use client";

import { useEffect, useState } from "react";

interface CountUpProps {
  target: number;
  duration?: number;
  isPlused?: boolean;
  className?: string;
  shouldStart?: boolean;
}

export default function CountUp({
  target,
  duration = 2000,
  isPlused = false,
  className = "",
  shouldStart = true,
}: CountUpProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!shouldStart) return;

    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easeInOutQuart = (t: number) => {
        return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
      };

      const easedProgress = easeInOutQuart(progress);
      const currentCount = Math.floor(target * easedProgress);

      setCount(currentCount);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [target, duration, shouldStart]);

  return (
    <div className={`${className}`}>
      {(shouldStart ? count : 0).toLocaleString()}
      {isPlused && "+"}
    </div>
  );
}
