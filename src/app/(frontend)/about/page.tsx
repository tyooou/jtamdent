import NavigationBar from "../components/NavigationBar";
import Footer from "../components/Footer";
import TeamSection from "../components/TeamSection";
import { pageMetadata } from "../lib/metadata";

export const metadata = pageMetadata(
  "About us",
  "Meet the photographers and videographers behind jtamdent, creating photo and video for dental practices, brands and educators.",
  "/about",
);

/**
 * About us: the team (TeamSection, from Sanity's Team documents), under a title laid out like the
 * Photography and Videography pages.
 */
export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <NavigationBar />
      <main className="flex-1">
        <div className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 lg:py-12 max-w-7xl mx-auto">
          <div className="mb-10 md:mb-14">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-gray-900 mb-3 md:mb-4">
              About us
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-600 max-w-2xl leading-relaxed">
              The photographers and videographers behind jtamdent.
            </p>
          </div>
          <TeamSection />
        </div>
      </main>
      <Footer />
    </div>
  );
}
