import NavigationBar from "../components/NavigationBar";
import Footer from "../components/Footer";
import MediaSection from "../components/MediaSection";
import { pageMetadata } from "../lib/metadata";

export const metadata = pageMetadata(
  "Dental Photography",
  "Our dental photography portfolio: photos for dental practices, brands and educators.",
  "/photography",
);

export default function Photography() {
  return (
    <div className="min-h-screen flex flex-col">
      <NavigationBar />
      <main className="flex-1">
        <MediaSection
          url="/api/photos?limit=50"
          title="Photography"
          description="A collection of our photography work."
          type="photo"
        />
      </main>
      <Footer />
    </div>
  );
}
