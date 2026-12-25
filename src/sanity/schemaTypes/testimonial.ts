import { defineField, defineType } from "sanity";

export const testimonial = defineType({
  name: "testimonial",
  title: "Testimonials",
  type: "document",
  fields: [
    defineField({
      name: "name",
      type: "string",
      description: "The person's name, e.g. Dr Jane Smith.",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "role",
      type: "string",
      description: "Optional. Their role and practice, e.g. Principal Dentist, Smile Co.",
      validation: (rule) => rule.max(100),
    }),
    defineField({
      name: "photo",
      title: "Profile picture",
      type: "image",
      description: "Optional. Shown as a small circle; a square photo of their face works best.",
      options: { hotspot: true },
    }),
    defineField({
      name: "quote",
      title: "Testimonial",
      type: "text",
      rows: 5,
      description: "What they said. Around two to four sentences fits the card best.",
      validation: (rule) => rule.required().max(600),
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
