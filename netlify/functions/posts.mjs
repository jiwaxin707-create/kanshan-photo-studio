import { getStore } from "@netlify/blobs";
import { api } from "../../api.mjs";

export default function posts(request) {
  const store = getStore({ name: "camera-prints", consistency: "strong" });
  return api(request, {
    async get(key) {
      const value = await store.get(key);
      return value === null ? null : { text: async () => value };
    },
    async put(key,value,options) {
      const result = await store.set(key,value,{
        onlyIfNew: Boolean(options?.onlyIf),
        metadata: options?.customMetadata,
      });
      return result.modified ? {} : null;
    },
    delete: (key) => store.delete(key),
    async list({ prefix, limit, cursor }) {
      const { blobs } = await store.list({ prefix });
      const rows = blobs.filter(row => !cursor || row.key > cursor).sort((a,b) => a.key.localeCompare(b.key));
      return { objects: rows.slice(0,limit), truncated: rows.length > limit, cursor: rows[limit-1]?.key };
    }
  });
}
export const config = { path: "/api/posts" };
