import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getStore, setEnvironmentContext } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import posts from "../netlify/functions/posts.mjs";
import search from "../netlify/functions/reference-links.mjs";

const parent = path.resolve(tmpdir());
const directory = await mkdtemp(path.join(parent, "kanshan-hosting-"));
const origin = "https://camera.example";
const token = "local-fixture";
let server;
async function start() {
  server = new BlobsServer({ directory, token, logger() {} });
  const { address } = await server.start();
  setEnvironmentContext({ siteID: "kanshan-qa", token, edgeURL:address, uncachedEdgeURL:address });
}
const edit = crypto.randomUUID();
const body = { id:crypto.randomUUID(), date:new Date().toISOString(), spot:"huacheng", note:"fixture", image:"data:image/jpeg;base64,/9j/2Q==" };
function send(method) {
  return posts(new Request(origin+"/api/posts", { method, headers:{ Origin:origin, "X-Kanshan-Edit":edit }, body:JSON.stringify(body) }));
}
const realFetch = globalThis.fetch;
try {
  await start();
  assert.equal((await send("POST")).status, 201);
  assert.equal((await send("POST")).status, 200);
  await server.stop();
  await start();
  const [row] = await (await posts(new Request(origin+"/api/posts?spot=huacheng"))).json();
  assert.equal(row.note, body.note);
  const image = await posts(new Request(new URL(row.image, origin)));
  assert.equal(image.headers.get("content-type"), "image/jpeg");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), Buffer.from("/9j/2Q==","base64"));
  assert.equal((await send("DELETE")).status, 200);
  assert.equal((await posts(new Request(new URL(row.image, origin)))).status, 404);
  console.log("PASS shared post, restart, image read, duplicate protection and withdrawal");

  Object.assign(process.env,{ZHIHU_ACCESS_SECRET:"mock", ZHIHU_FREE_PREVIEW:"1", ZHIHU_SEARCH_ENABLED:"1", ZHIHU_PREVIEW_LIMIT:"2"});
  let calls = 0;
  globalThis.fetch = (input, init) => {
    const url = new URL(input.url || input);
    if (["localhost","127.0.0.1"].includes(url.hostname)) return realFetch(input,init);
    if (url.hostname !== "developer.zhihu.com") return Promise.resolve(new Response("", {status:503}));
    if (url.pathname.endsWith("/quota")) return Promise.resolve(Response.json({Code:0,Data:[{APIID:"zhihu_search",RemainingQuota:99}]}));
    calls++;
    return Promise.resolve(Response.json({Code:0,Data:{Items:[{Title:"广州沙面建筑街景摄影机位", Url:"https://zhuanlan.zhihu.com/p/123456789", AuthorName:"本地测试"}]}}));
  };
  async function lookup() {
    const response = await search(new Request(origin+"/api/reference-links", {
      method:"POST", headers:{Origin:origin,"Content-Type":"application/json"}, body:JSON.stringify({spot:"shamian",frame:"空镜"}),
    }));
    return (await response.json()).officialStatus.zhihu.shooting;
  }
  assert.equal(await lookup(),"ok");
  assert.equal(await lookup(),"ok");
  await server.stop();
  await start();
  assert.equal(await lookup(),"quota_unavailable");
  assert.equal(await getStore({name:"camera-search-budget",consistency:"strong"}).get("zhihu-searches-used",{type:"json"}), 2);
  assert.equal(calls,2);
  console.log("PASS search allowance persists across function restarts");
} finally {
  globalThis.fetch = realFetch;
  await server?.stop();
  if (path.dirname(directory) === parent && path.basename(directory).startsWith("kanshan-hosting-"))
    await rm(directory,{recursive:true,force:true});
}
