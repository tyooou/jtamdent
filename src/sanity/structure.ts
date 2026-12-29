import type { StructureResolver } from "sanity/structure";
import { SINGLETON_TYPES } from "./schemaTypes";

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem().title("About").id("about").child(S.document().schemaType("about").documentId("about")),
      S.listItem().title("Profile").id("profile").child(S.document().schemaType("profile").documentId("profile")),
      S.listItem().title("Contact").id("contact").child(S.document().schemaType("contact").documentId("contact")),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => !SINGLETON_TYPES.has(item.getId() ?? "")),
    ]);
