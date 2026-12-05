import { defineField, defineType } from "sanity";

export const recentWork = defineType({
  name: "recentWork",
  title: "Recent Works",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: "description",
      title: "Short Description",
      type: "string",
      validation: (rule) => rule.required().max(240),
    }),
    defineField({
      name: "media",
      title: "Image or video",
      type: "file",
      options: { accept: "image/*,video/*" },
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "description" },
  },
});
