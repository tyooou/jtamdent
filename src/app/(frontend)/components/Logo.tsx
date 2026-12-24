import Link from "next/link";
import type { Ref } from "react";

interface LogoProps {
  isScrolled: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

export default function Logo({ isScrolled, ref }: LogoProps) {
  return (
    <Link ref={ref} className={`nav-logo ${isScrolled ? "text-2xl" : "text-3xl"}`} href="/">
      <h1 className="font-bold">jtamdent</h1>
    </Link>
  );
}
