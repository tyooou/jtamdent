import { Inter_Tight } from "next/font/google";

/**
 * Fallback for devices without SF Pro (Windows, Android). The site's font stack is --font-sans in
 * globals.css, which tries the Apple system font first.
 */
export const interTight = Inter_Tight({
  subsets: ["latin"],
  // The weights the site uses after globals.css shifts everything one step lighter.
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter-tight",
});
