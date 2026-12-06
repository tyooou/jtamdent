// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDataset } from "../helpers/fixtures";
import { sanity } from "../helpers/mocks";
import { createRouteFetch } from "../helpers/routeFetch";

vi.mock("@/sanity/lib/client", async () => {
  const { sanity } = await import("../helpers/mocks");
  return { readClient: sanity.client, writeClient: sanity.client };
});

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    const imgProps = { ...props };
    delete imgProps.fill;
    delete imgProps.priority;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...imgProps} />;
  },
}));

import AboutSection from "@/app/(frontend)/components/AboutSection";
import LandingVideo from "@/app/(frontend)/components/LandingVideo";
import MetricSection from "@/app/(frontend)/components/MetricSection";
import RecentWorksSection from "@/app/(frontend)/components/RecentWorksSection";
import PhotoGrid from "@/app/(frontend)/photography/components/PhotoGrid";
import VideoGrid from "@/app/(frontend)/videography/components/VideoGrid";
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
  it("embeds each Vimeo video with its aspect ratio", async () => {
    render(<VideoGrid url="/api/videos?limit=50" />);
    expect(await screen.findByText("Displaying 3 of 3 videos")).toBeInTheDocument();
    const frame = screen.getByTitle("Dr interview") as HTMLIFrameElement;
    expect(frame.src).toContain("https://player.vimeo.com/video/222");
    expect(frame.parentElement).toHaveStyle({ aspectRatio: "9 / 16" });
    expect((screen.getByTitle("Clinic tour") as HTMLIFrameElement).src).toContain("player.vimeo.com/video/111");
  });

  it("filters by category", async () => {
    render(<VideoGrid url="/api/videos?limit=49" selectedCategory="Interview" />);
    expect(await screen.findByText("Displaying 1 of 3 videos")).toBeInTheDocument();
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

describe("MetricSection", () => {
  it("renders metrics from Sanity in display order", async () => {
    render(<MetricSection />);
    await waitFor(() =>
      expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent).slice(0, 3)).toEqual([
        "Hours of content",
        "Projects completed",
        "Years of experience",
      ]),
    );
    expect(screen.getByText("Hours")).toBeInTheDocument(); // description from Sanity, not the default
  });

  it("keeps the default metrics when Sanity has none", async () => {
    sanity.reset([]);
    render(<MetricSection />);
    await waitFor(() => expect(routes.calls).toContain("/api/metrics?limit=10&sort=order"));
    expect(screen.getByText(/Capturing compelling visual stories/)).toBeInTheDocument();
  });
});

describe("RecentWorksSection", () => {
  it("renders videos as <video> and images as <img>", async () => {
    const { container } = render(<RecentWorksSection />);
    expect(await screen.findByText("Newer video work")).toBeInTheDocument();
    expect(container.querySelector("video")).toHaveAttribute("src", "https://cdn.sanity.io/files/test/production/work-video.mp4");
    expect(screen.getByAltText("Older image work")).toHaveAttribute("src", "https://cdn.sanity.io/images/test/production/work-image-1200x800.jpg");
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

  it("loads the mobile video on small screens and drops links cached under old keys", async () => {
    vi.stubGlobal("innerWidth", 390);
    localStorage.setItem("landing-video-url-mobile", "https://old.supabase.co/stale.mp4");
    localStorage.setItem("landing-video-url-v2-mobile", "https://cdn.sanity.io/files/test/production/old-33mb.mp4");
    const { container } = render(<LandingVideo />);
    await waitFor(() => expect(source(container)).toHaveAttribute("src", MOBILE));
    expect(routes.calls).toContain("/api/landing-videos?type=mobile");
    expect(localStorage.getItem("landing-video-url-mobile")).toBeNull();
    expect(localStorage.getItem("landing-video-url-v2-mobile")).toBeNull();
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

  it("keeps playing the cached video if the API is down", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const previous = "https://cdn.sanity.io/files/test/production/previous.mp4";
    localStorage.setItem("landing-video-url-v3-desktop", previous);
    vi.spyOn(sanity.client, "fetch").mockRejectedValueOnce(new Error("sanity down"));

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
