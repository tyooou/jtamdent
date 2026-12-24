import { defineField, defineType } from "sanity";
import { DEFAULT_ABOUT_CONTENT, DEFAULT_ABOUT_HEADING } from "../defaults";

/** Singleton: the About section copy. */
export const about = defineType({
  name: "about",
  title: "About",
  type: "document",
  fields: [
    defineField({
      name: "heading",
      type: "string",
      initialValue: DEFAULT_ABOUT_HEADING,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "content",
      type: "text",
      rows: 8,
      initialValue: DEFAULT_ABOUT_CONTENT,
      validation: (rule) => rule.required(),
    }),
  ],
});
