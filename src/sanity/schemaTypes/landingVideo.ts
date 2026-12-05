import { defineField, defineType } from "sanity";

export const landingVideo = defineType({
  name: "landingVideo",
  title: "Landing Videos",
  type: "document",
  fields: [
    defineField({
      name: "label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "type",
      title: "Video Type",
      type: "string",
      options: {
        list: [
          { title: "Desktop", value: "desktop" },
          { title: "Mobile", value: "mobile" },
        ],
        layout: "radio",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "video",
      type: "file",
      options: { accept: "video/*" },
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "label", subtitle: "type" },
  },
});
