// A small Sanity dataset: documents plus the asset documents their references point at.

export const imageAsset = (id: string, width: number, height: number) => ({
  _id: `image-${id}-${width}x${height}-jpg`,
  _type: "sanity.imageAsset",
  url: `https://cdn.sanity.io/images/test/production/${id}-${width}x${height}.jpg`,
  originalFilename: `${id}.jpg`,
  mimeType: "image/jpeg",
  metadata: { dimensions: { width, height, aspectRatio: width / height } },
});

export const fileAsset = (id: string, ext: string, mimeType: string) => ({
  _id: `file-${id}-${ext}`,
  _type: "sanity.fileAsset",
  url: `https://cdn.sanity.io/files/test/production/${id}.${ext}`,
  originalFilename: `${id}.${ext}`,
  mimeType,
});

const ref = (asset: { _id: string }) => ({ asset: { _type: "reference", _ref: asset._id } });

const at = (day: number) => `2026-01-${String(day).padStart(2, "0")}T00:00:00Z`;

export function buildDataset() {
  const photoAssets = Array.from({ length: 12 }, (_, i) => imageAsset(`photo${i + 1}`, 1000 + i, 800));
  const profileAsset = imageAsset("portrait", 600, 600);
  const desktopAsset = fileAsset("desktop", "mp4", "video/mp4");
  const mobileAsset = fileAsset("mobile", "mp4", "video/mp4");
  const workImage = imageAsset("work-image", 1200, 800);
  const workVideo = fileAsset("work-video", "mp4", "video/mp4");
  const logoA = imageAsset("logo-a", 400, 100);
  const logoB = imageAsset("logo-b", 300, 300);
  const avatarA = imageAsset("avatar-a", 400, 400);
  const serviceImage = imageAsset("service", 1600, 2000);
  const teamPhoto = imageAsset("team", 800, 1000);

  const photos = photoAssets.map((asset, i) => ({
    _id: `photo-${i + 1}`,
    _type: "photo",
    _createdAt: at(i + 1),
    _updatedAt: at(i + 1),
    title: `Photo ${i + 1}`,
    category: i % 2 === 0 ? "commercial" : "product",
    image: { _type: "image", ...ref(asset) },
  }));

  return [
    ...photoAssets,
    profileAsset,
    desktopAsset,
    mobileAsset,
    workImage,
    workVideo,
    logoA,
    logoB,
    avatarA,
    serviceImage,
    teamPhoto,
    ...photos,
    // Uploaded without an image yet: must not reach the gallery.
    { _id: "photo-no-image", _type: "photo", _createdAt: at(28), _updatedAt: at(28), title: "Missing image", category: "commercial" },
    // Unpublished edits are never served.
    { ...photos[0], _id: "drafts.photo-1", title: "Draft title" },

    { _id: "video-1", _type: "video", _createdAt: at(1), _updatedAt: at(1), title: "Clinic tour", category: "promotional", vimeoUrl: "https://vimeo.com/111", aspectRatio: "16:9" },
    { _id: "video-2", _type: "video", _createdAt: at(2), _updatedAt: at(2), title: "Dr interview", category: "interview", vimeoUrl: "https://player.vimeo.com/video/222", aspectRatio: "9:16" },
    { _id: "video-3", _type: "video", _createdAt: at(3), _updatedAt: at(3), title: "No ratio", category: "promotional", vimeoUrl: "https://vimeo.com/333" },

    { _id: "about", _type: "about", _createdAt: at(1), _updatedAt: at(5), heading: "Hello from Sanity", content: "Line one.\n\nLine two." },

    { _id: "profile", _type: "profile", _createdAt: at(1), _updatedAt: at(1), image: { _type: "image", alt: "Jaidyn portrait", ...ref(profileAsset) } },

    { _id: "landing-desktop", _type: "landingVideo", _createdAt: at(1), _updatedAt: at(1), label: "Desktop hero", type: "desktop", video: { _type: "file", ...ref(desktopAsset) } },
    { _id: "landing-mobile", _type: "landingVideo", _createdAt: at(1), _updatedAt: at(1), label: "Mobile hero", type: "mobile", video: { _type: "file", ...ref(mobileAsset) } },

    { _id: "work-1", _type: "recentWork", _createdAt: at(1), _updatedAt: at(1), title: "Older image work", description: "An image", media: { _type: "file", ...ref(workImage) } },
    { _id: "work-2", _type: "recentWork", _createdAt: at(2), _updatedAt: at(2), title: "Newer video work", description: "A video", media: { _type: "file", ...ref(workVideo) } },

    { _id: "metric-b", _type: "metric", _createdAt: at(1), _updatedAt: at(1), title: "Projects completed", description: "Projects", number: 30, isPlused: false, order: 1 },
    { _id: "metric-a", _type: "metric", _createdAt: at(2), _updatedAt: at(2), title: "Hours of content", description: "Hours", number: 400, isPlused: true, order: 0 },
    { _id: "company-b", _type: "company", _createdAt: at(1), _updatedAt: at(1), name: "Beta Dental", order: 1, logo: { _type: "image", ...ref(logoB) } },
    { _id: "company-a", _type: "company", _createdAt: at(2), _updatedAt: at(2), name: "Acme Orthodontics", website: "https://acme.example", order: 0, logo: { _type: "image", ...ref(logoA) } },
    { _id: "testimonial-b", _type: "testimonial", _createdAt: at(1), _updatedAt: at(1), name: "Dr Ben Lee", quote: "Easy to work with.", order: 1 },
    { _id: "testimonial-a", _type: "testimonial", _createdAt: at(2), _updatedAt: at(2), name: "Dr Ava Chen", role: "Principal Dentist", linkedin: "https://www.linkedin.com/in/ava-chen", quote: "The photos transformed our website.", order: 0, photo: { _type: "image", ...ref(avatarA) }, image: { _type: "image", ...ref(serviceImage), hotspot: { _type: "sanity.imageHotspot", x: 0.4, y: 0.2, width: 0.5, height: 0.5 } } },
    // No quote yet: must not reach the carousel.
    { _id: "testimonial-empty", _type: "testimonial", _createdAt: at(3), _updatedAt: at(3), name: "Draft person", order: 2 },
    // Unpublished edits are never served.
    { _id: "drafts.testimonial-a", _type: "testimonial", _createdAt: at(4), _updatedAt: at(4), name: "Draft edit", quote: "Unpublished", order: 0 },
    { _id: "service-b", _type: "service", _createdAt: at(1), _updatedAt: at(1), title: "Videography", order: 1, image: { _type: "image", ...ref(serviceImage) } },
    { _id: "service-a", _type: "service", _createdAt: at(2), _updatedAt: at(2), title: "Clinical photography", description: "Cases documented chairside.", order: 0, image: { _type: "image", ...ref(serviceImage), caption: "Dr Ava Chen, Smile Co.", hotspot: { _type: "sanity.imageHotspot", x: 0.3, y: 0.6, width: 0.5, height: 0.5 } } },
    // No photo yet: must not reach the section.
    { _id: "team-b", _type: "teamMember", _createdAt: at(1), _updatedAt: at(1), name: "Ayaan Ahmad", order: 1, photo: { _type: "image", ...ref(teamPhoto) } },
    { _id: "team-a", _type: "teamMember", _createdAt: at(2), _updatedAt: at(2), name: "Jaidyn Tam", role: "Photographer", bio: "Dental student and photographer.", linkedin: "https://www.linkedin.com/in/jaidyntam/", order: 0, photo: { _type: "image", ...ref(teamPhoto), hotspot: { _type: "sanity.imageHotspot", x: 0.5, y: 0.25, width: 0.4, height: 0.4 } } },
    { _id: "contact", _type: "contact", _createdAt: at(1), _updatedAt: at(1), photo: { _type: "image", ...ref(teamPhoto), hotspot: { _type: "sanity.imageHotspot", x: 0.5, y: 0.5, width: 0.4, height: 0.4 } } },
    { _id: "faq-b", _type: "faq", _createdAt: at(1), _updatedAt: at(1), question: "Do you travel?", answer: "Yes, Australia-wide.", order: 1 },
    { _id: "faq-a", _type: "faq", _createdAt: at(2), _updatedAt: at(2), question: "How long does a shoot take?", answer: "Usually half a day.", order: 0 },
    { _id: "faq-no-answer", _type: "faq", _createdAt: at(3), _updatedAt: at(3), question: "Unfinished?", order: 2 },
    { _id: "team-no-photo", _type: "teamMember", _createdAt: at(3), _updatedAt: at(3), name: "No photo yet", order: 2 },
    { _id: "service-no-image", _type: "service", _createdAt: at(3), _updatedAt: at(3), title: "Coming soon", order: 2 },
    // Unpublished edits are never served.
    { _id: "drafts.service-a", _type: "service", _createdAt: at(4), _updatedAt: at(4), title: "Draft edit", order: 0, image: { _type: "image", ...ref(serviceImage) } },
    // No logo uploaded yet: must not reach the carousel.
    { _id: "company-no-logo", _type: "company", _createdAt: at(3), _updatedAt: at(3), name: "No logo", order: 2 },

    { _id: "metric-c", _type: "metric", _createdAt: at(3), _updatedAt: at(3), title: "Years of experience", description: "Years", number: 9, order: 2 },
  ];
}
