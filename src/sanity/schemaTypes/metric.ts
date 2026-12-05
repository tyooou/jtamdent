import { defineField, defineType } from "sanity";

export const metric = defineType({
  name: "metric",
  title: "Metrics",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: "description",
      type: "string",
      validation: (rule) => rule.required().max(240),
    }),
    defineField({
      name: "number",
      type: "number",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "isPlused",
      title: "Show '+' after number",
      type: "boolean",
      initialValue: true,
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
    select: { title: "title", number: "number", order: "order" },
    prepare: ({ title, number, order }) => ({ title, subtitle: `${number} · position ${order}` }),
  },
});
