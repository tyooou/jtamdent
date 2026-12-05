import { defineField, defineType } from "sanity";

export const photo = defineType({
  name: "photo",
  title: "Photos",
  type: "document",
  fields: [
    defineField({
      name: "image",
      type: "image",
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "title", type: "string" }),
    defineField({ name: "description", type: "text" }),
    defineField({
      name: "category",
      type: "string",
      options: {
        list: [
          { title: "Commercial", value: "commercial" },
          { title: "Product", value: "product" },
        ],
        layout: "radio",
      },
      initialValue: "commercial",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "category", media: "image" },
  },
});
