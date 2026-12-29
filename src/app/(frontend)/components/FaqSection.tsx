"use client";

import { useEffect, useId, useState } from "react";

type Faq = { id: string; question: string; answer: string };

/**
 * Frequently asked questions from Sanity (`faq` documents), below the contact form: a plain heading
 * on the left (no animation, and it scrolls with the page) and the questions on the right, each
 * opening to show its answer. Several can be open at once. Renders nothing until there is at least one FAQ.
 */
export default function FaqSection() {
  const [items, setItems] = useState<Faq[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/faqs?limit=20")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: Faq[] }) => {
        if (!cancelled) setItems(data.docs ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      id="faq"
      aria-label="Frequently asked questions"
      // As wide as the other sections' content (120px in from each side; 40px on phones).
      className="px-10 sm:px-[120px] py-10 md:py-16 scroll-mt-16 md:scroll-mt-28"
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-12 lg:gap-16">
        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] tracking-tight text-zinc-900">
          Frequently asked questions
        </h2>
        <ul className="faq-list">
          {items.map((item) => (
            <FaqItem key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function FaqItem({ item }: { item: Faq }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className={`faq-item${open ? " is-open" : ""}`}>
      <h3>
        <button
          type="button"
          className="faq-question"
          aria-expanded={open}
          aria-controls={`${id}-answer`}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{item.question}</span>
          {/* A down arrow that turns to point up when open. */}
          <svg className="faq-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h3>
      {/* Always rendered so its height can animate; inert while closed, so its text isn't read
          out or selectable then. */}
      <div id={`${id}-answer`} className="faq-answer" inert={!open}>
        <p className="min-h-0 overflow-hidden">
          <span className="block pb-5 text-base leading-relaxed text-zinc-600 whitespace-pre-line">{item.answer}</span>
        </p>
      </div>
    </li>
  );
}
