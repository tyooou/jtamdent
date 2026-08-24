import { CollectionConfig } from "payload";

const Metrics: CollectionConfig = {
  slug: "metrics",
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      label: "Title",
      maxLength: 60,
    },
    {
      name: "description",
      type: "text",
      required: true,
      label: "Description",
      maxLength: 240,
    },
    {
      name: "number",
      type: "number",
      required: true,
      label: "Number",
    },
    {
      name: "isPlused",
      type: "checkbox",
      defaultValue: true,
      label: "Show '+' after number",
    },
    {
      name: "order",
      type: "number",
      required: true,
      defaultValue: 0,
      label: "Display order",
    },
  ],
  access: {
    read: () => true,
  },
};

export default Metrics;
