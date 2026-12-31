// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { buildDataset } from "../helpers/fixtures";
import { sanity } from "../helpers/mocks";
import { createRouteFetch } from "../helpers/routeFetch";

vi.mock("@/sanity/lib/client", async () => {
  const { sanity } = await import("../helpers/mocks");
  return { readClient: sanity.client, writeClient: sanity.client };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean; unoptimized?: boolean }) => {
    const imgProps = { ...props };
    delete imgProps.fill;
    delete imgProps.priority;
    delete imgProps.unoptimized;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...imgProps} />;
  },
}));

import AboutSection from "@/app/(frontend)/components/AboutSection";
import LandingVideo from "@/app/(frontend)/components/LandingVideo";
import LandingMetrics from "@/app/(frontend)/components/LandingMetrics";
import RecentWorksSection from "@/app/(frontend)/components/RecentWorksSection";
import TestimonialsSection from "@/app/(frontend)/components/TestimonialsSection";
import ServicesSection from "@/app/(frontend)/components/ServicesSection";
import TeamSection from "@/app/(frontend)/components/TeamSection";
import ContactSection from "@/app/(frontend)/components/ContactSection";
import FaqSection from "@/app/(frontend)/components/FaqSection";
import CompanyCarousel from "@/app/(frontend)/components/CompanyCarousel";
import NavigationBar from "@/app/(frontend)/components/NavigationBar";
import GlassImage from "@/app/(frontend)/components/GlassImage";
import GlassTextReveal from "@/app/(frontend)/components/GlassTextReveal";
import PhotoGrid from "@/app/(frontend)/photography/components/PhotoGrid";
import VideoGrid from "@/app/(frontend)/videography/components/VideoGrid";
import { filterByCategory } from "@/app/(frontend)/hooks/usePagedMedia";
import UnsubscribePage from "@/app/(frontend)/unsubscribe/page";

let routes: Awaited<ReturnType<typeof createRouteFetch>>;

beforeAll(async () => {
  routes = await createRouteFetch();
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  HTMLMediaElement.prototype.pause = vi.fn();
});

beforeEach(() => {
  sanity.reset(buildDataset() as never);
  routes.calls.length = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(routes.fetch as typeof fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
});

afterEach(async () => {
  await routes.idle();
  cleanup();
});

describe("PhotoGrid", () => {
  it("pages through /api/photos until hasNextPage is false", async () => {
    render(<PhotoGrid url="/api/photos?limit=5" />);
    expect(await screen.findByText("Displaying 12 of 12 images")).toBeInTheDocument();
    expect(routes.calls).toEqual(["/api/photos?limit=5&page=1", "/api/photos?limit=5&page=2", "/api/photos?limit=5&page=3"]);
  });

  it("filters by category", async () => {
    render(<PhotoGrid url="/api/photos?limit=50" selectedCategory="Product" />);
    expect(await screen.findByText("Displaying 6 of 12 images")).toBeInTheDocument();
  });

});

describe("VideoGrid", () => {
  it("shows a play button per video and loads the Vimeo player only when clicked", async () => {
    const { container } = render(<VideoGrid url="/api/videos?limit=50" />);
    expect(await screen.findByText("Displaying 3 of 3 videos")).toBeInTheDocument();
    expect(container.querySelector("iframe")).toBeNull();

    const play = screen.getByRole("button", { name: "Play Dr interview" });
    expect(play.parentElement).toHaveStyle({ aspectRatio: "9 / 16" });
    fireEvent.click(play);

    const frame = screen.getByTitle("Dr interview") as HTMLIFrameElement;
    expect(frame.src).toContain("https://player.vimeo.com/video/222");
    expect(frame.src).toContain("autoplay=1");
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
  });

  it("puts each portrait video in a block of its own and stacks landscape videos in pairs", async () => {
    const { container } = render(<VideoGrid url="/api/videos?limit=50" />);
    await screen.findByText("Displaying 3 of 3 videos");
    const blocks = [...container.querySelectorAll(".video-block")].map((block) =>
      [...block.querySelectorAll(".video-cell")].map((cell) => (cell as HTMLElement).style.aspectRatio),
    );
    expect(blocks).toContainEqual(["9 / 16"]);
    expect(blocks).toContainEqual(["16 / 9", "16 / 9"]);
    expect(blocks).toHaveLength(2);
  });

  it("filters by category", async () => {
    render(<VideoGrid url="/api/videos?limit=49" selectedCategory="Interview" />);
    expect(await screen.findByText("Displaying 1 of 3 videos")).toBeInTheDocument();
  });
});

describe("TestimonialsSection", () => {
  it("shows each testimonial's background photo, quote, name, role and photo, with initials when there is no photo", async () => {
    render(<TestimonialsSection />);
    expect((await screen.findAllByText("The photos transformed our website."))[0]).toBeInTheDocument();
    expect(screen.getAllByText("Dr Ava Chen")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Principal Dentist")[0]).toBeInTheDocument();
    const card = screen.getAllByText("The photos transformed our website.")[0].closest("figure")!;
    const [background, avatar] = card.querySelectorAll("img");
    expect(background.getAttribute("src")).toContain("service-1600x2000.jpg");
    expect(background).toHaveStyle({ objectPosition: "40% 20%" });
    expect(avatar.getAttribute("src")).toContain("avatar-a-400x400.jpg?w=160");
    // The quote and the person are each on a glass panel.
    expect(card.querySelectorAll(".testimonial-glass")).toHaveLength(2);
    expect(screen.getAllByText("BL")[0]).toBeInTheDocument();
  });

  it("links a name to the person's LinkedIn when there is one", async () => {
    render(<TestimonialsSection />);
    const link = await screen.findByRole("link", { name: /^Dr Ava Chen\s*on LinkedIn \(opens in a new tab\)$/ });
    expect(link).toHaveAttribute("href", "https://www.linkedin.com/in/ava-chen");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByRole("link", { name: /Dr Ben Lee/ })).toBeNull();
  });

  it("loops: every card twice in a scrolling strip, the copies hidden and out of the tab order", async () => {
    const { container } = render(<TestimonialsSection />);
    await screen.findAllByText("The photos transformed our website.");
    const slides = [...container.querySelectorAll(".testimonial-track > li")];
    expect(slides).toHaveLength(4);
    expect(slides.map((slide) => slide.getAttribute("aria-hidden"))).toEqual([null, null, "true", "true"]);
    expect(slides[2].querySelector("a")).toHaveAttribute("tabindex", "-1");
    expect(container.querySelector(".testimonial-track")).toHaveStyle({ "--testimonial-duration": "48s" });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders nothing without testimonials", async () => {
    sanity.reset([]);
    const { container } = render(<TestimonialsSection />);
    await waitFor(() => expect(routes.calls).toContain("/api/testimonials?limit=20"));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("ServicesSection", () => {
  it("lists every service as a card, the first one open, with a photo for each", async () => {
    render(<ServicesSection />);
    expect(await screen.findByRole("heading", { name: "Clinical photography" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Videography" })).toBeInTheDocument();
    expect(screen.getByText("Cases documented chairside.")).toBeInTheDocument();
    const cards = screen.getAllByRole("button", { expanded: true }).concat(screen.getAllByRole("button", { expanded: false }));
    expect(cards.map((card) => card.textContent)).toEqual(["01Clinical photography", "02Videography"]);
    const photos = document.querySelectorAll<HTMLImageElement>("#services img");
    expect(photos).toHaveLength(2);
    expect(photos[0]).toHaveStyle({ objectPosition: "30% 60%" });
    expect(photos[0].closest(".service-photo")).toHaveClass("is-active");
    // The current photo's caption, from Sanity; the other photos are hidden from screen readers.
    expect(screen.getByText("Dr Ava Chen, Smile Co.")).toHaveClass("service-caption");
    expect(photos[1].closest(".service-photo")).toHaveAttribute("aria-hidden", "true");
  });

  it("opens a card and shows its photo on hover, and keeps it open when the pointer leaves", async () => {
    render(<ServicesSection />);
    const second = (await screen.findByRole("heading", { name: "Videography" })).closest("button")!;
    const photos = document.querySelectorAll<HTMLImageElement>("#services img");
    fireEvent.mouseOver(second.closest("li")!);
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "Clinical photography" }).closest("button")).toHaveAttribute("aria-expanded", "false");
    expect(photos[1].closest(".service-photo")).toHaveClass("is-active");
    expect(photos[0].closest(".service-photo")).not.toHaveClass("is-active");
    fireEvent.mouseOut(second.closest("li")!);
    expect(second).toHaveAttribute("aria-expanded", "true");
  });

  it("renders nothing without services", async () => {
    sanity.reset([]);
    const { container } = render(<ServicesSection />);
    await waitFor(() => expect(routes.calls).toContain("/api/services?limit=12"));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("TeamSection", () => {
  it("shows a card per team member in display order, the name linking to LinkedIn when set", async () => {
    render(<TeamSection />);
    const headings = await screen.findAllByRole("heading", { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual(["Jaidyn Tam on LinkedIn (opens in a new tab)", "Ayaan Ahmad"]);
    expect(screen.getByRole("link", { name: /^Jaidyn Tam\s*on LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/jaidyntam/");
    expect(screen.getByText("Photographer")).toBeInTheDocument();
    expect(screen.getByText("Dental student and photographer.")).toBeInTheDocument();
    expect(screen.getByAltText("Jaidyn Tam")).toHaveStyle({ objectPosition: "50% 25%" });
  });

  it("falls back to the single About section when there's no team yet", async () => {
    sanity.reset([]);
    render(<TeamSection />);
    expect(await screen.findByRole("heading", { name: "Hey, I'm Jaidyn." })).toBeInTheDocument();
  });
});

describe("ContactSection", () => {
  it("shows the slogan heading, the form and the Contact photo beside it", async () => {
    const { container } = render(<ContactSection />);
    expect(screen.getByRole("heading", { level: 2, name: "Interested? Let's chat over coffee." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelector("#contact img")).not.toBeNull());
    expect(container.querySelector("#contact img")?.getAttribute("src")).toContain("team-800x1000.jpg");
  });

  it("asks for name, email, message and location, all required", () => {
    render(<ContactSection />);
    const fields = ["Name", "Email", "Message", "Location"].map((label) => screen.getByLabelText(label));
    fields.forEach((field) => expect(field).toBeRequired());
    // In that order on the page.
    for (let i = 1; i < fields.length; i++) {
      expect(fields[i - 1].compareDocumentPosition(fields[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // Location is a choice of areas, in a custom dropdown.
    const location = screen.getByRole("combobox", { name: "Location" });
    expect(location).toHaveTextContent("Select your location");
    fireEvent.click(location);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Sydney", "Melbourne", "Gold Coast", "Other"]);
    fireEvent.click(screen.getByRole("option", { name: "Gold Coast" }));
    expect(location).toHaveTextContent("Gold Coast");
    expect(location).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector<HTMLInputElement>('input[name="location"]')?.value).toBe("Gold Coast");
  });

  it("works the Location dropdown from the keyboard", () => {
    render(<ContactSection />);
    const location = screen.getByRole("combobox", { name: "Location" });
    fireEvent.keyDown(location, { key: "ArrowDown" });
    expect(location).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(location, { key: "ArrowDown" });
    fireEvent.keyDown(location, { key: "Enter" });
    expect(location).toHaveTextContent("Melbourne");
    // Typing a letter jumps to the next option starting with it.
    fireEvent.keyDown(location, { key: "o" });
    expect(location).toHaveTextContent("Other");
    fireEvent.keyDown(location, { key: " " });
    fireEvent.keyDown(location, { key: "Escape" });
    expect(location).toHaveAttribute("aria-expanded", "false");
    expect(location).toHaveTextContent("Other");
  });
});

describe("CompanyCarousel", () => {
  it("splits the logos between two rows, the second running the other way", async () => {
    const { container } = render(<CompanyCarousel />);
    await screen.findByAltText("Acme Orthodontics");
    const rows = [...container.querySelectorAll(".company-row")];
    expect(rows).toHaveLength(2);
    const names = (row: Element) => [...row.querySelectorAll(".company-set:not([data-clone]) img")].map((img) => img.getAttribute("alt"));
    expect(names(rows[0])).toEqual(["Acme Orthodontics"]);
    expect(names(rows[1])).toEqual(["Beta Dental"]);
    expect(rows[0].querySelector(".company-track")).not.toHaveAttribute("data-reverse");
    expect(rows[1].querySelector(".company-track")).toHaveAttribute("data-reverse");
  });
});

describe("NavigationBar", () => {
  it("shows Testimonials once there are testimonials", async () => {
    render(<NavigationBar />);
    expect(await screen.findAllByRole("button", { name: "Testimonials" })).not.toHaveLength(0);
  });

  it("hides Testimonials when there are none", async () => {
    sanity.reset(buildDataset().filter((doc) => doc._type !== "testimonial") as never);
    render(<NavigationBar />);
    await waitFor(() => expect(routes.calls).toContain("/api/testimonials?limit=20"));
    await routes.idle();
    expect(screen.queryByRole("button", { name: "Testimonials" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Services" })).not.toHaveLength(0);
  });
});

describe("FaqSection", () => {
  it("lists the questions in display order, each opening to its answer", async () => {
    render(<FaqSection />);
    const first = await screen.findByRole("button", { name: "How long does a shoot take?" });
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["How long does a shoot take?", "Do you travel?"]);
    expect(first).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(first.getAttribute("aria-controls")!)).toHaveTextContent("Usually half a day.");
  });

  it("renders nothing without FAQs", async () => {
    sanity.reset([]);
    const { container } = render(<FaqSection />);
    await waitFor(() => expect(routes.calls).toContain("/api/faqs?limit=20"));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("AboutSection", () => {
  it("shows the CMS heading, copy and profile image", async () => {
    render(<AboutSection />);
    expect(await screen.findByRole("heading", { name: "Hello from Sanity" })).toBeInTheDocument();
    const img = await screen.findByAltText("Jaidyn portrait");
    expect(img).toHaveAttribute("src", "https://cdn.sanity.io/images/test/production/portrait-600x600.jpg");
  });

  it("falls back to the built-in copy and local photo when Sanity is empty", async () => {
    sanity.reset([]);
    render(<AboutSection />);
    expect(await screen.findByRole("heading", { name: "Hey, I'm Jaidyn." })).toBeInTheDocument();
    expect(await screen.findByAltText("Jaidyn Tam")).toHaveAttribute("src", "/jaidyn-tam.jpg");
  });
});

describe("LandingMetrics", () => {
  it("lists the first three metrics from Sanity as label and number pairs", async () => {
    render(<LandingMetrics play={false} />);
    await waitFor(() => expect(routes.calls).toContain("/api/metrics?limit=10"));
    await waitFor(() =>
      expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Hours of content", "Projects completed", "Years of experience"]),
    );
    // Not counting yet: it waits for the video.
    expect(screen.getAllByRole("definition").map((d) => d.textContent)).toEqual(["0+", "0", "0+"]);
  });

  it("keeps the default metrics when Sanity has none", async () => {
    sanity.reset([]);
    render(<LandingMetrics play={false} />);
    await waitFor(() => expect(routes.calls).toContain("/api/metrics?limit=10"));
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Hours of content", "Projects completed", "Years of experience"]);
  });
});

describe("RecentWorksSection", () => {
  // Reports every observed element as on screen (the strip's fan-out and video playback both
  // wait for that).
  const allInView = () => {
    const NoopObserver = globalThis.IntersectionObserver;
    onTestFinished(() => {
      vi.stubGlobal("IntersectionObserver", NoopObserver);
    });
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private callback: IntersectionObserverCallback) {}
        observe(target: Element) {
          this.callback([{ isIntersecting: true, target } as unknown as IntersectionObserverEntry], this as never);
        }
        unobserve() {}
        disconnect() {}
      },
    );
  };

  it("renders videos as <video> without controls and images as <img>", async () => {
    const { container } = render(<RecentWorksSection />);
    expect((await screen.findAllByText("Newer video work")).length).toBeGreaterThan(0);
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", "https://cdn.sanity.io/files/test/production/work-video.mp4");
    expect(video.controls).toBe(false);
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    // Only the first card of each work has alt text; the repeats that let it loop are hidden.
    expect(screen.getByAltText("Older image work")).toHaveAttribute("src", "https://cdn.sanity.io/images/test/production/work-image-1200x800.jpg");
  });

  it("repeats a short set to fill the loop and hides the repeats", async () => {
    const { container } = render(<RecentWorksSection />);
    await screen.findAllByText("Newer video work");
    // Two works, repeated to a set of four, held twice.
    const cards = [...container.querySelectorAll(".work-card")];
    expect(cards).toHaveLength(8);
    expect(cards.filter((c) => !c.hasAttribute("aria-hidden"))).toHaveLength(2);
  });

  it("starts stacked and fans out once on screen", async () => {
    const { container: before } = render(<RecentWorksSection />);
    await screen.findAllByText("Newer video work");
    expect(before.querySelector(".work-track")).not.toHaveAttribute("data-fanned");
    cleanup();

    allInView();
    const { container } = render(<RecentWorksSection />);
    await screen.findAllByText("Newer video work");
    await waitFor(() => expect(container.querySelector(".work-track")).toHaveAttribute("data-fanned"));
  });

  it("plays the videos whose cards are on screen", async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    allInView();
    const { container } = render(<RecentWorksSection />);
    await screen.findAllByText("Newer video work");
    const videos = [...container.querySelectorAll("video")];
    expect(videos).toHaveLength(4);
    await waitFor(() => expect(play).toHaveBeenCalledTimes(4));
  });

  it("has previous and next arrows and a dot per work, the first current", async () => {
    allInView();
    render(<RecentWorksSection />);
    await screen.findAllByText("Newer video work");
    expect(screen.getByRole("button", { name: "Previous work" })).toBeInTheDocument();
    const dots = [screen.getByRole("button", { name: "Show Newer video work" }), screen.getByRole("button", { name: "Show Older image work" })];
    expect(dots[0]).toHaveAttribute("aria-current", "true");
    expect(dots[1]).not.toHaveAttribute("aria-current");
    // Without a drift (jsdom runs no CSS animations) they scroll the strip instead; no errors.
    fireEvent.click(screen.getByRole("button", { name: "Next work" }));
    fireEvent.click(dots[1]);
  });

  it("links to the galleries", async () => {
    render(<RecentWorksSection />);
    expect(screen.getByRole("link", { name: "Photography" })).toHaveAttribute("href", "/photography");
    expect(screen.getByRole("link", { name: "Videography" })).toHaveAttribute("href", "/videography");
  });
});

describe("GlassImage", () => {
  it("renders the image with hidden highlight overlays, lit at the bottom centre", () => {
    render(<GlassImage src="/a.jpg" alt="A smile" width={400} height={300} radius={12} className="extra" />);
    const img = screen.getByAltText("A smile");
    const surface = img.parentElement!;
    expect(surface).toHaveClass("glass-surface", "extra");
    expect(surface.style.borderRadius).toBe("12px");
    expect(surface.style.getPropertyValue("--light-x")).toBe("50%");
    expect(surface.style.getPropertyValue("--light-y")).toBe("100%");
    const overlays = surface.querySelectorAll('[aria-hidden="true"]');
    expect([...overlays].map((el) => el.className)).toEqual(["glass-glow", "glass-edge"]);
  });
});

describe("GlassTextReveal", () => {
  it("keeps the tag and plain text, painted by a gradient on an inline span, dim at the start", () => {
    render(<GlassTextReveal as="h2" text="Lit by glass" className="text-5xl" dimColor="red" litColor="blue" />);
    const heading = screen.getByRole("heading", { level: 2, name: "Lit by glass" });
    expect(heading).toHaveClass("text-5xl");
    const span = heading.firstElementChild as HTMLElement;
    expect(span.tagName).toBe("SPAN");
    expect(span).toHaveClass("glass-text-reveal");
    expect(span.children).toHaveLength(0);
    expect(span.style.backgroundImage).toContain("linear-gradient");
    // At 0 the glint sits before the text, so the end of the gradient is the dim colour.
    expect(span.style.backgroundImage).toMatch(/red 100%\)$/);
    expect(span.style.getPropertyValue("--glass-text-lit")).toBe("blue");
  });
});

describe("filterByCategory", () => {
  const items = [{ category: "commercial" }, { category: "product" }, { category: "Commercial, product" }];

  it("keeps everything for All and matches case-insensitively otherwise", () => {
    expect(filterByCategory(items, "All")).toBe(items);
    expect(filterByCategory(items, "Commercial")).toEqual([items[0], items[2]]);
  });
});

describe("LandingVideo", () => {
  const DESKTOP = "https://cdn.sanity.io/files/test/production/desktop.mp4";
  const MOBILE = "https://cdn.sanity.io/files/test/production/mobile.mp4";
  const source = (container: HTMLElement) => container.querySelector("video source");

  it("loads the desktop video from Sanity and caches it", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const { container } = render(<LandingVideo />);
    await waitFor(() => expect(source(container)).toHaveAttribute("src", DESKTOP));
    expect(routes.calls).toContain("/api/landing-videos?type=desktop");
    expect(localStorage.getItem("landing-video-url-v3-desktop")).toBe(DESKTOP);
  });

  it("loads the mobile video on small screens", async () => {
    vi.stubGlobal("innerWidth", 390);
    const { container } = render(<LandingVideo />);
    await waitFor(() => expect(source(container)).toHaveAttribute("src", MOBILE));
    expect(routes.calls).toContain("/api/landing-videos?type=mobile");
  });

  it("plays the cached video instantly and picks up a re-uploaded one for the next visit", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const previous = "https://cdn.sanity.io/files/test/production/previous.mp4";
    localStorage.setItem("landing-video-url-v3-desktop", previous);

    const { container } = render(<LandingVideo />);
    expect(source(container)).toHaveAttribute("src", previous);
    await waitFor(() => expect(localStorage.getItem("landing-video-url-v3-desktop")).toBe(DESKTOP));
    expect(source(container)).toHaveAttribute("src", previous); // no swap mid-visit

    cleanup();
    const next = render(<LandingVideo />);
    expect(source(next.container)).toHaveAttribute("src", DESKTOP);
  });

  it("doesn't fetch or download the video until the home page is shown", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const { container, rerender } = render(<LandingVideo isActive={false} />);
    await routes.idle();
    expect(routes.calls).not.toContain("/api/landing-videos?type=desktop");
    expect(container.querySelector("video")).toBeNull();

    rerender(<LandingVideo isActive />);
    await waitFor(() => expect(source(container)).toHaveAttribute("src", DESKTOP));

    rerender(<LandingVideo isActive={false} />); // leaving home keeps it, paused
    expect(source(container)).toHaveAttribute("src", DESKTOP);
  });

  it("keeps playing the cached video if the API is down", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const previous = "https://cdn.sanity.io/files/test/production/previous.mp4";
    localStorage.setItem("landing-video-url-v3-desktop", previous);
    // Only the landing video query fails (the metrics over the video fetch too).
    const fetch = sanity.client.fetch.bind(sanity.client);
    vi.spyOn(sanity.client, "fetch").mockImplementation(((query: string, ...rest: unknown[]) =>
      query.includes("landingVideo") ? Promise.reject(new Error("sanity down")) : fetch(query, ...(rest as []))) as typeof sanity.client.fetch);

    const { container } = render(<LandingVideo />);
    await waitFor(() => expect(routes.calls).toContain("/api/landing-videos?type=desktop"));
    expect(source(container)).toHaveAttribute("src", previous);
    expect(localStorage.getItem("landing-video-url-v3-desktop")).toBe(previous);
  });
});

describe("Unsubscribe page", () => {
  it("submits to /api/unsubscribe and stores the record", async () => {
    render(<UnsubscribePage />);
    fireEvent.change(screen.getByPlaceholderText("your.email@example.com"), { target: { value: "jane@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Reason (optional)"), { target: { value: "Moving clinics" } });
    fireEvent.click(screen.getByRole("button", { name: "Unsubscribe" }));
    expect(await screen.findByText("You have been successfully unsubscribed from our mailing list.")).toBeInTheDocument();
    expect(sanity.ofType("unsubscribe")).toEqual([expect.objectContaining({ email: "jane@example.com", reason: "Moving clinics" })]);
  });

  it("shows the API error for an address that already unsubscribed", async () => {
    render(<UnsubscribePage />);
    for (let i = 0; i < 2; i++) {
      fireEvent.change(screen.getByPlaceholderText("your.email@example.com"), { target: { value: "jane@example.com" } });
      fireEvent.click(screen.getByRole("button", { name: "Unsubscribe" }));
      if (i === 0) {
        await screen.findByText(/successfully unsubscribed/);
        cleanup();
        render(<UnsubscribePage />);
      }
    }
    expect(await screen.findByText("This email is already unsubscribed.")).toBeInTheDocument();
  });
});
