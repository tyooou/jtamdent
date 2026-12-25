"use client";

import { motion } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Lightbox from "./Lightbox";
import { protectImage } from "../lib/dom";
import { refreshGlass } from "../hooks/useLiquidGlass";

interface Project {
  title: string;
  description: string;
  url: string;
  mimeType?: string;
  filename?: string;
}

export default function RecentWorksSection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  // Index rather than the project itself, so prev/next work even when titles repeat.
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetch("/api/recent-works?limit=10");
        const data: { docs?: Project[] } = await res.json();
        setProjects(data.docs ?? []);
      } catch (err) {
        setProjects([])
        console.error("Error fetching recent works:", err);
      }
    };
    fetchProjects();
  }, []);

  const [cardWidth, setCardWidth] = useState(700);
  const [gap, setGap] = useState(16);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const updateDimensions = () => {
      const width = window.innerWidth;
      let newCardWidth = 700;
      let newGap = 16;
      let mobile = false;
      if (width < 640) {
        newCardWidth = Math.min(width - 100, 280);
        newGap = 12;
        mobile = true;
      } else if (width < 768) {
        newCardWidth = 400;
      } else if (width < 1024) {
        newCardWidth = 500;
      }
      setCardWidth(newCardWidth);
      setGap(newGap);
      setIsMobile(mobile);
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const open = openIndex === null ? null : projects[openIndex];

  const getPadding = () => (isMobile ? 32 : 80);
  const centerOffset = containerWidth && cardWidth
    ? (containerWidth - getPadding()) / 2 - cardWidth / 2
    : 0;

  return (
    <div className="flex flex-col p-4 md:p-6 lg:p-10 overflow-hidden">
      <div className="items-center text-center mb-2 md:mb-2">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 md:mb-2">Recent Work</h2>
        <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Check out some of my recent projects:
        </p>
      </div>

      <div ref={containerRef} className="relative w-full overflow-hidden py-8 md:py-12">
        {/* Carousel navigation arrows */}
        <motion.div
          className="flex select-none"
          style={{ 
            gap: `${gap}px`,
            paddingLeft: isMobile ? '16px' : '40px',
            paddingRight: isMobile ? '16px' : '40px'
          }}
          animate={{ x: -currentIndex * (cardWidth + gap) + centerOffset }}
          // The slide runs off the main thread, so tell the navbar glass to re-photograph it.
          onAnimationComplete={() => refreshGlass(containerRef.current)}
          transition={{ 
            type: "spring", 
            damping: isMobile ? 25 : 20, 
            stiffness: isMobile ? 200 : 300 
          }}
          drag={isMobile ? 'x' : false}
          dragConstraints={{ left: -((projects.length - 1) * (cardWidth + gap)), right: 0 }}
          dragElastic={0.15}
          onDragEnd={(e, info) => {
            if (isMobile) {
              if (info.offset.x < -50 && currentIndex < projects.length - 1) {
                setCurrentIndex(currentIndex + 1);
              } else if (info.offset.x > 50 && currentIndex > 0) {
                setCurrentIndex(currentIndex - 1);
              }
            }
          }}
        >
          {projects.map((project, i) => {
            const isCenter = i === currentIndex;
            const cardHeight = isMobile ? cardWidth * 1.1 : cardWidth * 0.6;
            return (
              <motion.div
                key={i}
                className="flex-shrink-0 relative border rounded-lg md:rounded-xl bg-black shadow-lg hover:shadow-xl transition-shadow cursor-pointer overflow-hidden p-0"
                style={{ 
                  width: cardWidth, 
                  height: cardHeight,
                  minWidth: cardWidth,
                  maxWidth: cardWidth
                }}
                animate={{ 
                  scale: isCenter ? 1 : (isMobile ? 0.98 : 0.85),
                  opacity: isCenter ? 1 : 0.7
                }}
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                whileHover={{ 
                  scale: isCenter ? (isMobile ? 1.01 : 1.05) : (isMobile ? 0.98 : 0.85),
                  opacity: 1
                }}
                whileTap={{ scale: 0.96 }}
                onAnimationComplete={() => refreshGlass(containerRef.current)}
                onClick={() => {
                  if (isCenter) {
                    setOpenIndex(i);
                  } else {
                    setCurrentIndex(i);
                  }
                }}
              >
                {/* Media fills card */}
                {project && project.url && (
                  project.mimeType?.startsWith('video') ? (
                    <video
                      src={project.url}
                      crossOrigin="anonymous"
                      className="absolute inset-0 w-full h-full object-cover"
                      controls={false}
                      muted
                      playsInline
                      preload="metadata"
                      tabIndex={-1}
                      style={{ pointerEvents: 'none' }}
                    />
                  ) : (
                    <Image
                      src={project.url}
                      alt={project.title}
                      fill
                      className="absolute inset-0 w-full h-full object-cover select-none"
                      sizes="(max-width: 768px) 100vw, 700px"
                      priority={i === 0}
                      {...protectImage}
                    />
                  )
                )}
                {/* Overlay for text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10" />
                {/* Title and description overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-6 z-20 text-left">
                  <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 text-white drop-shadow-lg">{project.title}</h3>
                  <p className="text-xs sm:text-sm md:text-base text-white drop-shadow-lg line-clamp-3">{project.description}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Navigation dots and arrows */}
      <div className="flex flex-row items-center space-x-2 w-full justify-center">
        <button
          onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
          className="p-1 rounded-full bg-gray-200 hover:bg-gray-300 text-black disabled:opacity-30 transition-all duration-200 cursor-pointer"
          aria-label="Previous project"
          disabled={currentIndex === 0}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        {projects.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIndex(i)}
            className={`rounded-full transition-all duration-300 mx-1 ${
              i === currentIndex
                ? "bg-black w-4 h-4 md:w-5 md:h-5"
                : "bg-gray-300 hover:bg-gray-400 active:bg-gray-500 cursor-pointer w-3 h-3 md:w-4 md:h-4"
            }`}
            aria-label={`Go to project ${i + 1}`}
          />
        ))}
        <button
          onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, projects.length - 1))}
          className="p-1 rounded-full bg-gray-200 hover:bg-gray-300 text-black disabled:opacity-30 transition-all duration-200 cursor-pointer"
          aria-label="Next project"
          disabled={currentIndex === projects.length - 1}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      {/* View More Buttons - below navigation dots/arrows */}
      <div className="flex flex-row gap-2 mt-6 mb-3 md:mb-0 w-full justify-center">
        <Link
          href="/photography"
          className="flex-1 md:flex-none px-4 py-2 rounded-lg bg-black text-white font-semibold shadow hover:bg-gray-900 transition-colors text-sm md:text-md text-center min-w-[120px]"
        >
          View Photos
        </Link>
        <Link
          href="/videography"
          className="flex-1 md:flex-none px-4 py-2 rounded-lg bg-black text-white font-semibold shadow hover:bg-gray-900 transition-colors text-sm md:text-md text-center min-w-[120px]"
        >
          View Videos
        </Link>
      </div>

      {/* Mobile swipe indicator */}
      <div className="flex justify-center mt-4 md:hidden">
        <p className="text-xs text-gray-500">← Swipe to navigate →</p>
      </div>

      {open && openIndex !== null && (
        <Lightbox
          onClose={() => setOpenIndex(null)}
          onPrev={openIndex > 0 ? () => { setOpenIndex(openIndex - 1); setCurrentIndex(openIndex - 1); } : undefined}
          onNext={
            openIndex < projects.length - 1
              ? () => { setOpenIndex(openIndex + 1); setCurrentIndex(openIndex + 1); }
              : undefined
          }
          title={open.title}
          description={open.description}
        >
          {open.mimeType?.startsWith("video") ? (
            <video
              key={open.url}
              src={open.url}
              crossOrigin="anonymous"
              className="max-h-[85vh] max-w-[90vw] w-auto h-auto object-contain bg-black"
              controls
              autoPlay
              muted
              playsInline
              preload="auto"
            />
          ) : (
            // Natural-size display inside the viewer; next/image would need fixed dimensions.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={open.url}
              alt={open.title}
              crossOrigin="anonymous"
              className="max-h-[85vh] max-w-[90vw] w-auto h-auto object-contain select-none"
              {...protectImage}
            />
          )}
        </Lightbox>
      )}
    </div>
  );
}
