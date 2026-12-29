import { defineField, defineType } from "sanity";
import { linkedinValidation } from "./linkedin";

export const teamMember = defineType({
  name: "teamMember",
  title: "Team",
  type: "document",
  fields: [
    defineField({
      name: "name",
      type: "string",
      description: "Their full name, e.g. Jaidyn Tam.",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "role",
      type: "string",
      description: "Optional. Their role, e.g. Photographer and videographer.",
      validation: (rule) => rule.max(80),
    }),
    defineField({
      name: "photo",
      title: "Profile photo",
      type: "image",
      description: "Shown at the top of their card, cropped to fit. Set the hotspot on their face.",
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bio",
      title: "About them",
      type: "text",
      rows: 6,
      description: "A short introduction, shown under their name. Two short paragraphs at most.",
      validation: (rule) => rule.max(700),
    }),
    defineField({
      name: "linkedin",
      title: "LinkedIn",
      type: "url",
      description: "Optional. A link to their LinkedIn profile. Their name becomes clickable.",
      validation: linkedinValidation,
    }),
    defineField({
      name: "order",
      title: "Display order",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [{ title: "Display order", name: "orderAsc", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "name", subtitle: "role", media: "photo" },
  },
});
