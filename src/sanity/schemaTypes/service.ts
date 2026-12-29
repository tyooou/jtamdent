import { defineField, defineType } from "sanity";

export const service = defineType({
  name: "service",
  title: "Services",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      description: "The service's name, e.g. Clinical photography.",
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: "description",
      type: "text",
      rows: 4,
      description: "A short description. Two or three sentences reads best.",
      validation: (rule) => rule.max(400),
    }),
    defineField({
      name: "image",
      title: "Photo",
      type: "image",
      description: "Shown large beside the description, cropped to fit. Set the hotspot to keep the subject in view.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "caption",
          type: "string",
          description: "Optional. Shown on a small glass card over the photo, e.g. who or where it is.",
          validation: (rule) => rule.max(120),
        }),
      ],
      validation: (rule) => rule.required(),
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
    select: { title: "title", subtitle: "description", media: "image" },
  },
});
