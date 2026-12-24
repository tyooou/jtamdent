import { defineField, defineType } from "sanity";

export const company = defineType({
  name: "company",
  title: "Companies",
  type: "document",
  fields: [
    defineField({
      name: "name",
      type: "string",
      description: "Shown to screen readers and when the logo can't load.",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "logo",
      type: "image",
      description: "An SVG or a PNG with a transparent background looks best.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "website",
      type: "url",
      description: "Optional. Clicking the logo opens this in a new tab.",
      validation: (rule) => rule.uri({ scheme: ["http", "https"] }),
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
    select: { title: "name", media: "logo", order: "order" },
    prepare: ({ title, media, order }) => ({ title, media, subtitle: `Position ${order}` }),
  },
});
