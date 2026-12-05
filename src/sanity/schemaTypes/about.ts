import { defineField, defineType } from "sanity";

export const DEFAULT_ABOUT_HEADING = "Hey, I'm Jaidyn.";
export const DEFAULT_ABOUT_CONTENT =
  "I'm a current dental student with over eight years of photography and videography experience, delivering premium visual content for dental and healthcare professionals.\n\nFrom intra-oral macro photography to full-scale videography, my aim is to support dental professionals in presenting their work with clarity and impact. With a deep understanding of the industry, I simplify complex clinical work into clear, engaging visuals that build trust and strengthen your brand online.";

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
