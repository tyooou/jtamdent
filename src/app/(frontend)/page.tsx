"use client";

import NavigationBar from "./components/NavigationBar";
import Footer from "./components/Footer";
import Section from "./components/Section";
import ContactSection from "./components/ContactSection";
import FaqSection from "./components/FaqSection";
import RecentWorksSection from "./components/RecentWorksSection";
import TeamSection from "./components/TeamSection";
import CompanyCarousel from "./components/CompanyCarousel";
import TestimonialsSection from "./components/TestimonialsSection";
import ServicesSection from "./components/ServicesSection";
import InstagramSection from "./components/InstagramSection";
import { useEffect } from "react";
import { scrollToSection } from "./lib/dom";

export default function Home() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const sectionId = hash.substring(1);
      if (document.getElementById(sectionId)) {
        setTimeout(() => scrollToSection(sectionId), 100);
      }
    }
  }, []);
  return (
    <div>
      <NavigationBar />
      <Section>
        <RecentWorksSection />
      </Section>
      <CompanyCarousel />
      <TestimonialsSection />
      <ServicesSection />
      <Section>
        <div id="about" className="scroll-mt-16 md:scroll-mt-28">
          <TeamSection />
        </div>
      </Section>
      <ContactSection />
      <FaqSection />
      {/* At the very bottom, just above the footer. */}
      <Section>
        <InstagramSection />
      </Section>
      <Footer />
    </div>
  );
}
