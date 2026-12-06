import { getStore } from "@netlify/blobs";
import { referenceLinks } from "../../reference-links.mjs";

async function reserveSearchCall(limit) {
  const store = getStore({ name: "camera-search-budget", consistency: "strong" });
  const key = "zhihu-searches-used";
  for (let attempt = 0; attempt < 6; attempt++) {
    const record = await store.getWithMetadata(key, { type: "json" });
    const used = record ? record.data : 0;
    if (!Number.isSafeInteger(used) || used < 0 || used >= limit || (record && !record.etag)) return false;
    const condition = record ? { onlyIfMatch: record.etag } : { onlyIfNew: true };
    const result = await store.setJSON(key, used + 1, condition);
    if (result.modified) return true;
  }
  return false;
}

export default function lookup(request) {
  return referenceLinks(request, { ...process.env, reserveSearchCall });
}
export const config = { path: "/api/reference-links" };
