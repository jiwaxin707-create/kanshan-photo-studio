import { places } from "./places.mjs";
const json = (value, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const spotIds = [...places.keys()];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowedMatch = { party: ["solo", "friend"], sky: ["晴天", "阴天", "雨天"], light: ["day", "night"] };
const taskFields = ["timing", "frame", "tone", "variantId", "variantLabel", "action", "angle"];

function publicMatch(input = {}) {
  const result = {};
  for (const [key, allowed] of Object.entries(allowedMatch))
    if (allowed.includes(input[key])) result[key] = input[key];
  const band = input.heightBand;
  if (Number.isInteger(band) && band >= 80 && band <= 250 && band % 5 === 0) result.heightBand = band;
  return result;
}
function similarity(want, have) {
  const reasons = [];
  let score = 0;
  if (want.heightBand && have?.heightBand === want.heightBand) {
    reasons.push(`同身高段 ${want.heightBand}–${want.heightBand + 4} cm`);
    score += 4;
  } else if (want.heightBand && Math.abs(want.heightBand - have?.heightBand) === 5) {
    reasons.push(`相邻身高段 ${have.heightBand}–${have.heightBand + 4} cm`);
    score += 2;
  }
  if (want.party && have?.party === want.party) {
    reasons.push(want.party === "solo" ? "都自己拍" : "都有人掌镜");
    score += 3;
  }
  if (want.light && have?.light === want.light) {
    reasons.push(want.light === "night" ? "同为夜间" : "同为日间");
    score += 2;
  }
  if (want.sky && have?.sky === want.sky) {
    reasons.push("同为" + want.sky);
    score += 1;
  }
  return { reasons, score };
}
async function readEntry(store, key) {
  const record = await store.get(key);
  return record ? JSON.parse(await record.text()) : null;
}
async function listFeed(store, spot, similar, want, allowedSpots = spotIds) {
  const best = [];
  for (const id of spot ? [spot] : allowedSpots) {
    let cursor;
    do {
      const page = await store.list({
        prefix: `feed/${id}/`, limit: similar ? 500 : 18, cursor,
        include: ["customMetadata"],
      });
      // New objects carry search fields in list metadata when the host supports it.
      // The persisted pointer remains authoritative, including after withdrawals.
      for (let i = 0; i < page.objects.length; i += 12) {
        const group = page.objects.slice(i, i + 12);
        const batch = await Promise.all(group.map(async (row) => {
          let match;
          if (similar) {
            if (row.customMetadata?.criteria !== undefined) match = JSON.parse(row.customMetadata.criteria);
            else match = (await readEntry(store, row.key))?.match;
          }
          const { reasons, score } = similarity(want, match);
          return { key: row.key, sort: row.key.split("/")[2], reasons, score };
        }));
        best.push(...batch.filter(row => !similar || row.score > 0));
        best.sort((a,b) => b.score - a.score || a.sort.localeCompare(b.sort));
        best.length = Math.min(best.length, similar ? 8 : 18);
      }
      cursor = similar && page.truncated ? page.cursor : null;
    } while (cursor);
  }
  const rows = await Promise.all(best.map(async ({key, reasons}) => {
    const row = await readEntry(store, key);
    if (!row) return null;
    const result = { spot: row.spot, date: row.date, note: row.note, image: "/api/posts?photo=" + encodeURIComponent(key) };
    if (row.task) result.task = row.task;
    if (row.match) result.match = row.match;
    if (similar) result.matchReasons = reasons;
    return result;
  }));
  return rows.filter(Boolean);
}
async function readSmallBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "", size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 450000) { await reader.cancel(); throw new RangeError(); }
    text += decoder.decode(value, {stream:true});
  }
  return JSON.parse(text + decoder.decode());
}
async function api(request, store) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/posts") return json({}, 404);
  if (!store) return json({message:"共享存储暂不可用"}, 503);
  if (request.method === "GET") {
    const key = url.searchParams.get("photo");
    if (key !== null) {
      const path=key.split("/");
      if (path.length!==3 || path[0]!=="feed" || !places.has(path[1]) ||
          !/^\d{13}-[\da-f-]{36}$/i.test(path[2])) return json({}, 404);
      const row = await readEntry(store, key);
      if (!row) return json({},404);
      const photo = row.photoKey ? await store.get(row.photoKey) : null;
      const data = row.image || (photo && await photo.text());
      if (!data) return json({},404);
      const bytes = Uint8Array.from(atob(data.split(",")[1]), c => c.charCodeAt(0));
      return new Response(bytes, {headers:{"Content-Type":"image/jpeg","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
    }
    const spot = url.searchParams.get("spot");
    const similar = url.searchParams.get("similar") === "1";
    if ((spot !== null && !spotIds.includes(spot)) || (similar && !spot)) return json({},400);
    const query = Object.fromEntries(url.searchParams);
    query.heightBand = Number(query.heightBand);
    const want = publicMatch(query);
    if (similar && !Object.keys(want).length) return json([]);
    const city = url.searchParams.get("city");
    const allowed = city === null ? spotIds : spotIds.filter(id => places.get(id)[0].startsWith(city));
    if (city !== null && (!["广州","深圳","上海","北京"].includes(city) || (spot && !allowed.includes(spot)))) return json({},400);
    return json(await listFeed(store,spot,similar,want,allowed));
  }
  if (!["POST","DELETE"].includes(request.method)) return json({},405);
  if (request.headers.get("Origin") !== url.origin) return json({},403);
  if (Number(request.headers.get("content-length")) > 450000) return json({},413);
  let post;
  try { post = await readSmallBody(request); }
  catch (error) { return json({}, error instanceof RangeError ? 413 : 400); }
  if (!post || !uuid.test(post.id) || !spotIds.includes(post.spot) || !Number.isFinite(Date.parse(post.date))) return json({},400);
  const key = `feed/${post.spot}/${9999999999999-Date.parse(post.date)}-${post.id}`;
  const secret = request.headers.get("X-Kanshan-Edit");
  const proof = uuid.test(secret || "")
    ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret))), b => b.toString(16).padStart(2,"0")).join("")
    : null;
  const existing = await readEntry(store, key);
  if (request.method === "DELETE") {
    if (!proof || (existing && existing.editProof !== proof)) return json({},403);
    if (existing) {
      if (store.withdraw) await store.withdraw(key,existing.photoKey);
      else {
        if (existing.photoKey) await store.delete(existing.photoKey);
        await store.delete(key);
      }
    }
    return json({removed:true});
  }
  if (typeof post.note !== "string" || post.note.length > 160 || typeof post.image !== "string" ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(post.image)) return json({},400);
  if (existing) return json({id:post.id}, (existing.editProof ?? null) === proof ? 200 : 409);
  if (Math.abs(Date.now() - Date.parse(post.date)) > 86400000) return json({},400);
  const row = {spot:post.spot,note:post.note,date:new Date().toISOString(),editProof:proof};
  if (post.task && typeof post.task === "object") {
    row.task = Object.fromEntries(taskFields.filter(k => typeof post.task[k] === "string" && post.task[k].length <= 300)
      .map(k => [k,post.task[k]]));
  }
  const match = publicMatch(post.match || {});
  if (Object.keys(match).length) row.match = match;
  row.photoKey = "photos/" + crypto.randomUUID();
  let result;
  if (store.publish) result = await store.publish(key,row,post.image,match);
  else {
    await store.put(row.photoKey,post.image);
    result = await store.put(key,JSON.stringify(row),{onlyIf:{etagDoesNotMatch:"*"},customMetadata:{criteria:JSON.stringify(match)}});
  }
  if (result === null) {
    if (!store.publish) await store.delete(row.photoKey);
    const winner = await readEntry(store,key);
    return json({id:post.id}, winner && (winner.editProof ?? null) === proof ? 200 : 409);
  }
  return json({id:post.id},201);
}
export { api };
