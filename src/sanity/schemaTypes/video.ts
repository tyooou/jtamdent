import { defineField, defineType } from "sanity";

export const VIMEO_URL_PATTERN = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/;

export const video = defineType({
  name: "video",
  title: "Videos",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string" }),
    defineField({ name: "description", type: "text" }),
    defineField({
      name: "category",
      type: "string",
      options: {
        list: [
          { title: "Promotional", value: "promotional" },
          { title: "Interview", value: "interview" },
        ],
        layout: "radio",
      },
      initialValue: "promotional",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "vimeoUrl",
      title: "Vimeo URL",
      type: "string",
      validation: (rule) =>
        rule.required().custom((value) =>
          !value || VIMEO_URL_PATTERN.test(value) ? true : "Must be a Vimeo video URL",
        ),
    }),
    defineField({
      name: "aspectRatio",
      title: "Aspect Ratio",
      type: "string",
      options: {
        list: [
          { title: "16:9 (Landscape)", value: "16:9" },
          { title: "9:16 (Portrait)", value: "9:16" },
        ],
        layout: "radio",
      },
      initialValue: "16:9",
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "category" },
  },
});
