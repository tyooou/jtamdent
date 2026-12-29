// GROQ queries used by the site's API routes. Each projection reshapes Sanity documents into
// the flat JSON the frontend components already consume (id, url, mimeType, ...).

const PHOTO_FILTER = `_type == "photo" && defined(image.asset)`;
export const photosPageQuery = `{
  "docs": *[${PHOTO_FILTER}] | order(_createdAt desc) [$start...$end] {
    "id": _id,
    title,
    description,
    category,
    "url": image.asset->url,
    "width": image.asset->metadata.dimensions.width,
    "height": image.asset->metadata.dimensions.height
  },
  "totalDocs": count(*[${PHOTO_FILTER}])
}`;

const VIDEO_FILTER = `_type == "video" && defined(vimeoUrl)`;
export const videosPageQuery = `{
  "docs": *[${VIDEO_FILTER}] | order(_createdAt desc) [$start...$end] {
    "id": _id,
    title,
    description,
    category,
    vimeoUrl,
    "aspectRatio": coalesce(aspectRatio, "16:9")
  },
  "totalDocs": count(*[${VIDEO_FILTER}])
}`;

export const aboutQuery = `*[_type == "about"] | order(_updatedAt desc) [0] {
  "id": _id,
  heading,
  content
}`;

// The contact singleton's photo, or the newest photo from Photos when it has none.
export const contactPhotoQuery = `coalesce(
  *[_id == "contact" && defined(photo.asset)][0]{ "url": photo.asset->url, "focus": photo.hotspot{x, y} },
  *[${PHOTO_FILTER}] | order(_createdAt desc) [0]{ "url": image.asset->url, "focus": image.hotspot{x, y} }
)`;

export const profileQuery = `*[_type == "profile" && defined(image.asset)] | order(_updatedAt desc) [0] {
  "id": _id,
  "alt": image.alt,
  "filename": image.asset->originalFilename,
  "url": image.asset->url
}`;

export const landingVideosQuery = `*[_type == "landingVideo" && type == $type && defined(video.asset)] | order(_updatedAt desc) {
  "id": _id,
  label,
  type,
  "url": video.asset->url,
  "mimeType": video.asset->mimeType
}`;

export const recentWorksQuery = `*[_type == "recentWork" && defined(media.asset)] | order(_createdAt desc) [0...$limit] {
  "id": _id,
  title,
  description,
  "url": media.asset->url,
  "mimeType": media.asset->mimeType,
  "filename": media.asset->originalFilename
}`;

export const metricsQuery = `*[_type == "metric"] | order(order asc, _createdAt asc) [0...$limit] {
  "id": _id,
  title,
  description,
  number,
  "isPlused": coalesce(isPlused, true),
  order
}`;

// photoUrl is the original upload; TestimonialsSection requests a small resized copy of it.
export const testimonialsQuery = `*[_type == "testimonial" && defined(quote)] | order(order asc, name asc) [0...$limit] {
  "id": _id,
  name,
  "role": coalesce(role, null),
  "linkedin": coalesce(linkedin, null),
  quote,
  "photoUrl": photo.asset->url,
  "imageUrl": image.asset->url,
  "imageFocus": image.hotspot{x, y}
}`;

export const servicesQuery = `*[_type == "service" && defined(title) && defined(image.asset)] | order(order asc, title asc) [0...$limit] {
  "id": _id,
  title,
  "description": coalesce(description, null),
  "url": image.asset->url,
  "width": image.asset->metadata.dimensions.width,
  "height": image.asset->metadata.dimensions.height,
  "focus": image.hotspot{x, y},
  "caption": coalesce(image.caption, null)
}`;

export const faqsQuery = `*[_type == "faq" && defined(question) && defined(answer)] | order(order asc, question asc) [0...$limit] {
  "id": _id,
  question,
  answer
}`;

export const teamQuery = `*[_type == "teamMember" && defined(name) && defined(photo.asset)] | order(order asc, name asc) [0...$limit] {
  "id": _id,
  name,
  "role": coalesce(role, null),
  "bio": coalesce(bio, null),
  "linkedin": coalesce(linkedin, null),
  "photoUrl": photo.asset->url,
  "focus": photo.hotspot{x, y}
}`;

export const companiesQuery = `*[_type == "company" && defined(logo.asset)] | order(order asc, name asc) [0...$limit] {
  "id": _id,
  name,
  website,
  "url": logo.asset->url,
  "width": logo.asset->metadata.dimensions.width,
  "height": logo.asset->metadata.dimensions.height
}`;
