import { referenceLinks } from "../../reference-links.mjs";

export default function lookup(request) {
  return referenceLinks(request, process.env);
}
export const config = { path: "/api/reference-links" };
