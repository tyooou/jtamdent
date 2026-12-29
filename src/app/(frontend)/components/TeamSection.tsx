"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import AboutSection from "./AboutSection";
import GlassTextReveal from "./GlassTextReveal";
import { protectImage } from "../lib/dom";
import { useLoaded } from "../hooks/useLoaded";

type TeamMember = {
  id: string;
  name: string;
  role: string | null;
  bio: string | null;
  linkedin: string | null;
  photoUrl: string;
  focus: { x: number; y: number } | null;
};

/**
 * The people behind the site (Sanity `teamMember` documents), one white card each, side by side
 * from lg: in each, the profile photo on the left (two thirds) with the name (linking to LinkedIn
 * when set) and role on a frosted glass panel at its foot, and the introduction beside it. On
 * phones the introduction goes under the photo. Until at least one team member with a photo is published, it shows the older
 * single About section instead, so the slot is never empty.
 */
export default function TeamSection() {
  // null while loading.
  const [members, setMembers] = useState<TeamMember[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/team?limit=6")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: TeamMember[] }) => {
        if (!cancelled) setMembers(data.docs ?? []);
      })
      .catch(() => {
        if (!cancelled) setMembers([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (members === null) return <div className="min-h-[480px]" aria-hidden="true" />;
  if (members.length === 0) return <AboutSection />;

  return (
    // In line with the other sections' content (the page Section adds the first 40px).
    <div className="sm:px-20">
      <h2 className="sr-only">About us</h2>
      {/* The Recent Work header's layout: a small line on the left, the large slogan (lit by a
          glint as it scrolls into view) on the right. Stacked on phones, slogan first. */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-10 mb-8 md:mb-10">
        <p className="text-base md:text-lg font-medium leading-snug text-gray-600 sm:max-w-[16rem] md:max-w-xs">
          Meet the team behind jtamdent.
        </p>
        <GlassTextReveal
          text="The people behind the lens."
          className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight max-w-4xl sm:text-right"
          dimColor="rgb(10 10 10 / 0.2)"
          litColor="rgb(10 10 10 / 0.9)"
          glintColor="rgb(226 226 226)"
          edgeColor="rgb(128 128 128)"
        />
      </div>
      {/* Side by side from lg; one under the other below that. */}
      <ul className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        {members.map((member, i) => (
          <li key={member.id}>
            <TeamCard member={member} priority={i < 2} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TeamCard({ member, priority }: { member: TeamMember; priority: boolean }) {
  const position = member.focus ? `${member.focus.x * 100}% ${member.focus.y * 100}%` : "50% 30%";
  // A placeholder until the photo has loaded.
  const { loaded, markLoaded } = useLoaded();
  return (
    <article className="team-card">
      {/* The photo column (two thirds from md), with the name and role on a frosted glass panel
          at its foot. relative and overflow-hidden here, not only in .team-card-photo: the photo
          is `fill`, and without a positioned parent it would cover the nearest one up the page. */}
      <div className="team-card-photo img-skeleton relative overflow-hidden" data-loaded={loaded(member.photoUrl) || undefined}>
        <Image
          src={member.photoUrl}
          alt={member.name}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 66vw, 100vw"
          priority={priority}
          className="object-cover select-none media-fade"
          style={{ objectPosition: position }}
          data-loaded={loaded(member.photoUrl) || undefined}
          onLoad={() => markLoaded(member.photoUrl)}
          onError={() => markLoaded(member.photoUrl)}
          {...protectImage}
        />
        <div className="team-card-glass testimonial-glass">
          <h3 className="text-lg md:text-xl font-bold text-white">
            {member.linkedin ? (
              <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="testimonial-name">
                {member.name}
                <span className="sr-only"> on LinkedIn (opens in a new tab)</span>
              </a>
            ) : (
              member.name
            )}
          </h3>
          {member.role && <p className="text-sm md:text-base text-white/75">{member.role}</p>}
        </div>
      </div>
      {/* The description column. */}
      {member.bio && (
        <div className="px-6 py-6 md:px-6 md:py-7">
          <p className="text-base lg:text-sm leading-relaxed text-zinc-700 whitespace-pre-line">{member.bio}</p>
        </div>
      )}
    </article>
  );
}
