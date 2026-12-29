"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import AboutSection from "./AboutSection";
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
 * The people behind the site (Sanity `teamMember` documents), one white card each: profile photo,
 * then name (linking to LinkedIn when set), role and a short introduction. Narrow cards, centred
 * side by side where they fit and stacked otherwise. Until at least one team member with a photo is published, it shows the older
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
    <div>
      <h2 className="sr-only">About us</h2>
      <ul className="flex flex-wrap justify-center gap-5 md:gap-6">
        {members.map((member, i) => (
          <li key={member.id} className="w-full max-w-[320px]">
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
      {/* relative and overflow-hidden here, not only in .team-card-photo: the photo is `fill`, and
          without a positioned parent it covers the nearest one up the page (the landing video). */}
      <div className="team-card-photo img-skeleton relative overflow-hidden" data-loaded={loaded(member.photoUrl) || undefined}>
        <Image
          src={member.photoUrl}
          alt={member.name}
          crossOrigin="anonymous"
          fill
          sizes="320px"
          priority={priority}
          className="object-cover select-none media-fade"
          style={{ objectPosition: position }}
          data-loaded={loaded(member.photoUrl) || undefined}
          onLoad={() => markLoaded(member.photoUrl)}
          onError={() => markLoaded(member.photoUrl)}
          {...protectImage}
        />
      </div>
      <div className="flex flex-col gap-0.5 px-5 pt-4 pb-5">
        <h3 className="text-lg font-bold text-zinc-900">
          {member.linkedin ? (
            <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="testimonial-name">
              {member.name}
              <span className="sr-only"> on LinkedIn (opens in a new tab)</span>
            </a>
          ) : (
            member.name
          )}
        </h3>
        {member.role && <p className="text-sm text-zinc-500">{member.role}</p>}
        {member.bio && (
          <p className="mt-2 text-sm leading-relaxed text-zinc-700 whitespace-pre-line">{member.bio}</p>
        )}
      </div>
    </article>
  );
}
