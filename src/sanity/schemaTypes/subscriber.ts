import { defineField, defineType } from "sanity";

/** Brochure sign-ups (formerly the Payload "emails" collection). */
export const subscriber = defineType({
  name: "subscriber",
  title: "Emails",
  type: "document",
  fields: [
    defineField({
      name: "email",
      title: "Email Address",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
  ],
  orderings: [{ title: "Newest", name: "createdDesc", by: [{ field: "_createdAt", direction: "desc" }] }],
  preview: {
    select: { title: "email", createdAt: "_createdAt" },
    prepare: ({ title, createdAt }) => ({
      title,
      subtitle: createdAt ? new Date(createdAt).toLocaleString() : undefined,
    }),
  },
});
