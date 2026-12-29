import { defineField, defineType } from "sanity";

/** Singleton: the photo beside the contact form on the home page. */
export const contact = defineType({
  name: "contact",
  title: "Contact",
  type: "document",
  fields: [
    defineField({
      name: "photo",
      type: "image",
      description:
        "Shown beside the contact form on larger screens, cropped to fit. Set the hotspot. Without one, the newest photo from Photos is used.",
      options: { hotspot: true },
    }),
  ],
  preview: {
    prepare: () => ({ title: "Contact" }),
  },
});
