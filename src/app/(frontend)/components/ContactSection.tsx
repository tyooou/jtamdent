"use client";

import ContactForm from "./ContactForm";

/** The "Interested?" contact card (id="contact": the navbar's "Talk to Us" scrolls here). */
export default function ContactSection() {
  return (
    <div className="max-w-5xl mx-auto p-8 md:p-6 lg:p-10">
      <div className="rounded-2xl w-full border p-6 md:p-8 lg:p-10 scroll-mt-16 md:scroll-mt-28" id="contact">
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
