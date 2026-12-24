import CountUp from "./CountUp";

type MetricProps = {
  number: number;
  title: string;
  description: string;
  duration?: number;
  isPlused?: boolean;
  shouldStart?: boolean;
  className?: string;
};

export default function Metric({
  number,
  title,
  description,
  duration = 4000,
  isPlused = false,
  shouldStart = true,
  className = "",
}: MetricProps) {
  return (
    <div
      className={`rounded rounded-2xl border flex flex-col items-left p-4 md:p-6 lg:p-8 transition-transform duration-200 hover:scale-95 ${className}`}
    >
      <CountUp
        target={number}
        duration={duration}
        isPlused={isPlused}
        shouldStart={shouldStart}
        className="text-black font-semibold text-4xl sm:text-5xl md:text-6xl lg:text-7xl mb-2 md:mb-3"
      />
      <h1 className="font-bold text-lg sm:text-xl md:text-2xl mb-1">{title}</h1>
      <p className="text-xs sm:text-sm leading-relaxed">{description}</p>
    </div>
  );
}
