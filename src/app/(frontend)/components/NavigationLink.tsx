import Link from "next/link";

export default function NavigationLink({
  text,
  href,
  onClick,
  className = "",
  current = false,
  newPage = false,
}: {
  text: string;
  href: string;
  onClick?: () => void;
  className?: string;
  current?: boolean;
  /** Show a diagonal arrow to mark a link that goes to another page, not a section of this one. */
  newPage?: boolean;
}) {
  return (
    <Link href={href} className={className} onClick={onClick} aria-current={current ? "page" : undefined}>
      {text}
      {newPage && <NewPageArrow />}
    </Link>
  );
}

export function NewPageArrow() {
  return (
    <svg
      className="nav-arrow"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4" />
    </svg>
  );
}
