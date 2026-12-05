import { defineField, defineType } from "sanity";

export const unsubscribe = defineType({
  name: "unsubscribe",
  title: "Unsubscribe",
  type: "document",
  fields: [
    defineField({
      name: "email",
      title: "Email Address",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "reason",
      title: "Reason for Unsubscribing (Optional)",
      type: "text",
    }),
  ],
  orderings: [{ title: "Newest", name: "createdDesc", by: [{ field: "_createdAt", direction: "desc" }] }],
  preview: {
    select: { title: "email", subtitle: "reason" },
  },
});
