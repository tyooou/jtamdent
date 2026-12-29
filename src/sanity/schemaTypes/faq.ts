import { defineField, defineType } from "sanity";

export const faq = defineType({
  name: "faq",
  title: "FAQs",
  type: "document",
  fields: [
    defineField({
      name: "question",
      type: "string",
      description: "The question, e.g. How long does a shoot take?",
      validation: (rule) => rule.required().max(140),
    }),
    defineField({
      name: "answer",
      type: "text",
      rows: 5,
      description: "The answer, shown when the question is opened. A short paragraph or two.",
      validation: (rule) => rule.required().max(1000),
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
    select: { title: "question", subtitle: "answer" },
  },
});
