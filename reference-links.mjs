import { places } from "./places.mjs";
const platforms = {
  xhs: {name:"小红书",domains:["xiaohongshu.com","xhslink.cn"]},
  zhihu: {name:"知乎",domains:["zhihu.com"]},
};
const choices = {
  style: ["胶片","日系","清新","复古","电影感","氛围感","街拍","自然"],
  frame: ["空镜","手部特写","背影","坐姿","全身","半身"],
  party: ["solo","friend"], light: ["night","day"],
  gender: ["男","女"], outfitStyle: ["男装","女装","中性","中性风"],
  face: ["圆脸","方脸","鹅蛋脸","长脸","菱形脸","心形脸"],
  body: ["梨形","苹果形","沙漏形","直筒形","倒三角形"],
};
const personalKeys = new Set(["body","face","gender","outfitStyle"]);
const photoWords = /摄影|拍摄|拍照|打卡|机位|出片|旅拍|人像|构图|镜头/;
const clothesWords = /穿搭|搭配|穿衣|穿什么|显高|显瘦|显腿长|男装|女装|领口|显脸小/;

async function boundedText(stream, maximum) {
  if (!stream) throw Error("empty response");
  const reader = stream.getReader(), decoder = new TextDecoder(), chunks = [];
  let used = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) return chunks.join("") + decoder.decode();
    used += value.byteLength;
    if (used > maximum) { await reader.cancel(); throw Error("response too large"); }
    chunks.push(decoder.decode(value,{stream:true}));
  }
}
function profile(input) {
  if (!input || !places.has(input.spot)) return null;
  const p = {spot:input.spot};
  for (const [name,allowed] of Object.entries(choices)) {
    if (personalKeys.has(name) && input.personal !== true) continue;
    if (allowed.includes(input[name])) p[name] = input[name];
  }
  if (input.personal === true) {
    for (const [name,min,max] of [["height",80,250],["weight",20,300]]) {
      if (Number.isFinite(input[name]) && input[name] >= min && input[name] <= max)
        p[name] = Math.round(input[name]*10)/10;
    }
  }
  return p;
}
function article(row) {
  let u;
  try { u = new URL(row?.url); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || u.port || typeof row.title !== "string") return null;
  const title = row.title.trim().slice(0,160);
  if (!title || /注册|安全验证|登录|Just a moment/.test(title)) return null;
  let source;
  if (["xiaohongshu.com","www.xiaohongshu.com"].includes(u.hostname) &&
      /^\/(?:explore|discovery\/item)\/[\da-f]{24}\/?$/i.test(u.pathname)) source = "小红书";
  if (u.hostname === "xhslink.cn" && /^\/o\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)) source = "小红书";
  if (["zhihu.com","www.zhihu.com","zhuanlan.zhihu.com"].includes(u.hostname) &&
      /^\/(?:question\/\d+\/answer\/\d+|p\/\d+|tardis\/(?:(?:zm|jm)\/art|bd\/(?:ans|art))\/\d+)\/?$/.test(u.pathname)) source = "知乎";
  if (!source) return null;
  return {title,url:u.href,source};
}
function indexRequest(query, key, domains) {
  if (key) return ["https://api.exa.ai/search",{"Content-Type":"application/json","x-api-key":key},{
    query,type:"lite",numResults:12,includeDomains:domains,contents:{text:false,highlights:false},
  }];
  // This public index tool defaults to full text if highlights are disabled. Its
  // minimum excerpt is one character, which we discard. Only title and URL leave here.
  return ["https://mcp.exa.ai/mcp?tools=web_search_advanced_exa",{
    "Content-Type":"application/json",Accept:"application/json, text/event-stream",
  },{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"web_search_advanced_exa",arguments:{
    query,type:"lite",numResults:12,includeDomains:domains,enableHighlights:true,highlightsMaxCharacters:1,enableSummary:false,
  }}}];
}
let anonymousRetryAt = 0;
function rateLimited() {
  const error = new Error("search index rate limited");
  error.code = "rate_limited";
  return error;
}
async function index(query,env,platform,signal) {
  if (env.BRAVE_SEARCH_API_KEY) {
    const url = new URL("https://api.search.brave.com/res/v1/web/search");
    const siteFilter = platform.domains.map(domain => `site:${domain}`).join(" OR ");
    const scopedQuery = platform.domains.length === 1 ? siteFilter : `(${siteFilter})`;
    url.search = new URLSearchParams({q:`${query} ${scopedQuery}`,count:"15",search_lang:"zh-hans",result_filter:"web"});
    const response = await fetch(url,{headers:{Accept:"application/json","X-Subscription-Token":env.BRAVE_SEARCH_API_KEY},cache:"no-store",redirect:"error",signal});
    if (response.ok) {
      const data = JSON.parse(await boundedText(response.body,155000));
      return (data.web?.results || []).map(article).filter(row=>row?.source===platform.name);
    }
    await response.body?.cancel();
  }
  const key = env.EXA_API_KEY;
  const domains = platform ? platform.domains : [...platforms.xhs.domains,...platforms.zhihu.domains];
  if (!key && Date.now()<anonymousRetryAt) throw rateLimited();
  const [url,headers,body] = indexRequest(query,key,domains);
  const response = await fetch(url,{method:"POST",headers,body:JSON.stringify(body),
    cache:"no-store",redirect:"error",signal});
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status===429) {
      if (!key) {
        const retry = response.headers.get("Retry-After");
        const at = retry && !/^\d+$/.test(retry) ? Date.parse(retry) : Date.now()+Number(retry)*1000;
        anonymousRetryAt = Number.isFinite(at) && at>Date.now() ? at : Date.now()+60000;
      }
      throw rateLimited();
    }
    throw Error("index unavailable");
  }
  const text = await boundedText(response.body,64000);
  let message;
  if (key) message = JSON.parse(text);
  else {
    const payload = text.match(/^data:\s*(\{[^\r\n]*\})\s*$/m)?.[1] || text;
    const rpc = JSON.parse(payload);
    if (rpc.error || rpc.result?.isError) throw Error("index unavailable");
    message = JSON.parse(rpc.result.content[0].text);
  }
  if (!Array.isArray(message.results)) throw Error("invalid index response");
  return message.results.map(article).filter(row=>row && (!platform || row.source === platform.name));
}
function lookupForRequest(env) {
  if (env.EXA_API_KEY || env.BRAVE_SEARCH_API_KEY)
    return (query,platform,signal)=>index(query,env,platform,signal);
  // Both platforms share an anonymous quota. Query both sites together, once per intent.
  // All promises and title metadata are released with this request.
  const pending = new Map();
  let first;
  return async (query,platform,signal)=>{
    if (!pending.has(query)) {
      const run = ()=>index(query,env,null,signal);
      const result = first ? first.then(run, run) : run();
      pending.set(query,result);
      first ??= result;
    }
    const rows = await pending.get(query);
    return rows.filter(row=>row.source===platform.name);
  };
}
function outfitDirection(p) {
  return (p.outfitStyle === "中性风" ? "中性" : p.outfitStyle) || (p.gender === "男" ? "男装" : p.gender === "女" ? "女装" : "");
}
const maleWords = /男装|男生|男士|男孩|男模|男友|男性|男大学生|男青年|男性向/;
const femaleWords = /女装|女生|女士|女孩|女模|女友|女性|女大学生|女青年|女孩子/;
function directionFits(title,direction) {
  if (direction === "男装") return maleWords.test(title) && !femaleWords.test(title);
  if (direction === "女装") return femaleWords.test(title) && !maleWords.test(title);
  if (direction === "中性") return /中性|无性别|男女同款/.test(title);
  return true;
}
function subjectDirection(p) {
  if (p.frame === "空镜") return "";
  if (p.gender) return p.gender === "男" ? "男装" : "女装";
  return "";
}
function subjectFits(title,direction) {
  if (!direction) return true;
  // Remove mentions describing the photographer, then look for a subject.
  const subjects = title.replace(/(?:男朋友|女朋友|男友|女友|男生|女生|男士|女士)(?:的)?(?:摄影师|视角|镜头下|掌镜|镜头里|镜头中|帮.{0,3}拍|给.{0,3}拍|拍的我|拍我)/g,"");
  return directionFits(subjects,direction);
}
const nightScene = /夜景|夜拍|夜色|夜幕|夜间|夜晚|入夜|晚上|蓝调|亮灯|夜游|灯光秀|夜摄/;
const dayScene = /白天|白昼|日间|午后|中午|正午/;
const environmentScene = /建筑|风光|空镜|塔身|立面|天际线|街景|城市全景|机位/;
const portraitScene = /人像|全身|半身|造型|姿势|自拍|写真|婚纱|情侣|闺蜜|出镜|穿搭|人景合照|合影|模特|背影|拍我|她的|小姐姐|小哥哥/;
function outfitEvidence(title,p) {
  if (!clothesWords.test(title)) return null;
  const normalized = title.toLowerCase().replace(/型/g,"形").replace(/\s+/g,"");
  const direction = outfitDirection(p);
  if (!directionFits(title,direction)) return null;
  const matched = direction ? [direction] : [];
  let priority = 0;
  for (const [value,regex,unit] of [
    [p.height,/(?:身高(\d{2,3})(?![\d.])|(\d{2,3}(?:\.\d+)?)(?:cm|厘米))/g,"height"],
    [p.weight,/(\d{2,3}(?:\.\d+)?)(kg|公斤|千克|斤)/g,"weight"],
  ]) {
    if (!value) continue;
    const numbers = [...normalized.matchAll(regex)].map(match=>unit==="height"?
      Number(match[1]||match[2]): Number(match[1])*(match[2]==="斤"?.5:1));
    if (!numbers.length) continue;
    const gap = Math.min(...numbers.map(n=>Math.abs(n-value)));
    if (gap > (unit==="height"?3:5)) return null;
    const nearest = numbers.find(n=>Math.abs(n-value)===gap);
    matched.push(unit==="height"?`标题身高 ${nearest} cm`:`标题体重 ${nearest} kg`);
    priority += 5;
  }
  if (p.face && normalized.includes(p.face)) matched.push(p.face);
  if (p.body && normalized.includes(p.body)) matched.push(p.body);
  if (p.style && title.includes(p.style)) matched.push(p.style);
  if (!matched.length && (p.height || p.weight || p.face || p.body)) return null;
  return {kind:"outfit",matched:matched.length?matched:["穿搭主题"],score:priority+matched.length};
}
async function originalFor(platform,queries,evidence,lookup) {
  if (!queries.length) return {status:"skipped"};
  const signal=AbortSignal.timeout(7300);
  let completed = 0;
  try {
    for (const [stage,query] of [...new Set(queries)].entries()) {
      const ranked = [];
      const rows = await lookup(query,platform,signal);
      completed++;
      for (const row of rows) {
        const e = evidence(row.title,stage);
        if (e) ranked.push({...row,...e});
      }
      ranked.sort((a,b)=>b.score-a.score);
      const items = ranked.slice(0,6).map(({score,...item})=>item);
      if (items.length) return {status:"ok",match:items[0],items};
    }
    return {status:"empty"};
  } catch (error) {
    return {status:completed?"empty":"unavailable",issue:error.code==="rate_limited"?"rate_limited":"index_unavailable"};
  }
}
let previewSearchCalls = 0;
function mentionsLocalPhotography(content,landmark) {
  if (!landmark || typeof content!=="string") return false;
  const segments=content.replace(/<\/(?:p|li|h[1-6])>|<br\s*\/?>/gi,"。").replace(/<[^>]+>/g," ").split(/[。！？!?；;\r\n]/);
  const camera="拍照|摄影|拍摄|机位|出片|旅拍|人像|构图|取景";
  const nearby=new RegExp(`(?:${landmark.source}).{0,72}(?:${camera})|(?:${camera}).{0,72}(?:${landmark.source})`);
  const otherPlaces=[...places.values()].map(place=>place[1]).filter(other=>other!==landmark);
  return segments.some(segment=>nearby.test(segment) && !otherPlaces.some(other=>other.test(segment)));
}
async function officialZhihu(query,env,landmark) {
  const url = new URL("https://developer.zhihu.com/api/v1/content/zhihu_search");
  url.search = new URLSearchParams({Query:query, Count:"10"});
  try {
    if (env.ZHIHU_FREE_PREVIEW === "1") {
      const limit = Number(env.ZHIHU_PREVIEW_LIMIT);
      if (!Number.isSafeInteger(limit) || limit <= 0) return {status:"quota_unavailable"};
      if (env.reserveSearchCall) {
        if (!(await env.reserveSearchCall(limit))) return {status:"quota_unavailable"};
      } else {
        if (previewSearchCalls >= limit) return {status:"quota_unavailable"};
        previewSearchCalls++;
      }
      const quota = await fetch("https://developer.zhihu.com/api/v1/quota?APIIDs=zhihu_search",{
        headers:{Authorization:`Bearer ${env.ZHIHU_ACCESS_SECRET}`,"X-Request-Timestamp":String(Math.floor(Date.now()/1000))},
        signal:AbortSignal.timeout(3500),cache:"no-store",redirect:"error",
      });
      if (!quota.ok) {await quota.body?.cancel();return {status:"quota_unavailable"};}
      const balance = JSON.parse(await boundedText(quota.body,10000));
      const left = balance.Code===0 && Array.isArray(balance.Data) &&
        balance.Data.find(row=>row.APIID==="zhihu_search")?.RemainingQuota;
      if (!Number.isSafeInteger(left) || left <= limit) return {status:"quota_unavailable"};
    }
    const response = await fetch(url,{
      headers:{
        Authorization:`Bearer ${env.ZHIHU_ACCESS_SECRET}`,
        "X-Request-Timestamp":String(Math.floor(Date.now()/1000)),
        "Content-Type":"application/json",
      },
      signal:AbortSignal.timeout(3600),cache:"no-store",redirect:"error",
    });
    const httpErrors={401:"authentication_failed",402:"quota_unavailable",403:"permission_denied",429:"rate_limited"};
    if (!response.ok) {
      await response.body?.cancel();
      return {status:httpErrors[response.status] || "unavailable"};
    }
    const payload=JSON.parse(await boundedText(response.body,1000000));
    if (payload.Code!==0) {
      const errors={10001:"invalid_request",20001:"authentication_failed",30001:"rate_limited",90001:"unavailable"};
      return {status:errors[payload.Code] || "unavailable"};
    }
    if (!Array.isArray(payload.Data?.Items)) return {status:"unavailable"};
    const rows=[];
    for (const item of payload.Data.Items) {
      const row=article({title:item?.Title,url:item?.Url});
      if (row?.source!=="知乎") continue;
      rows.push({...row,author:typeof item.AuthorName==="string"?item.AuthorName.trim().slice(0,120):"",provider:"zhihu_official",
        localPhotography:mentionsLocalPhotography(item.ContentText,landmark)});
    }
    return {status:"ok",rows};
  } catch {
    return {status:"unavailable"};
  }
}
async function platformOriginal(platform,queries,evidence,lookup,env,place) {
  if (platform!==platforms.zhihu) return originalFor(platform,queries,evidence,lookup);
  let status="not_configured";
  if (!queries.length) return {status:"skipped",official:"skipped"};
  if (env.ZHIHU_ACCESS_SECRET) {
    status="disabled";
    if (env.ZHIHU_SEARCH_ENABLED==="1") {
      const official=await officialZhihu(queries[0],env,place?.landmark);
      status=official.status;
      if (status==="ok") {
        const ranked=rows=>{
          const items=[];
          for(const {localPhotography,...row} of rows) {
            let match=evidence(row.title,0);
            if(!match && place) match=evidence(row.title,1);
            if(!match && place && localPhotography && !portraitScene.test(row.title) &&
                !maleWords.test(row.title) && !femaleWords.test(row.title)) {
              match={kind:"guide",time:"unknown",matched:[place.label,"正文提及当地拍摄"],score:0};
            }
            if(match) items.push({...row,...match});
          }
          items.sort((a,b)=>b.score-a.score);
          const publicItems=items.slice(0,6).map(({score,...item})=>item);
          return publicItems.length?{status:"ok",match:publicItems[0],items:publicItems}:{status:"empty"};
        };
        let result=ranked(official.rows);
        if (place && result.status!=="ok" && place.query!==queries[0]) {
          const broad=await officialZhihu(place.query,env,place.landmark);
          if (broad.status==="ok") result=ranked(broad.rows);
          else status=broad.status;
        }
        if (result.status==="ok") return {...result,official:"ok"};
        if (status==="ok") status="empty";
      }
    }
  }
  return {...await originalFor(platform,queries,evidence,lookup),official:status};
}
const commonsPlaces = {
  shamian: {query:'intitle:"Our Lady of Lourdes" intitle:Shamian',required:/our lady of lourdes/i,city:/shamian/i,label:"露德圣母堂"},
  cathedral: {query:'intitle:"Sacred Heart Cathedral" intitle:Guangzhou',required:/sacred heart cathedral/i,city:/guangzhou/i,label:"石室圣心大教堂"},
  huacheng: {query:'intitle:"Huacheng Square" intitle:"Canton Tower"',required:/canton tower/i,city:/huacheng square/i,label:"花城广场与广州塔"},
};
for (const [id,term,city] of [
  ["yuexiu","Yuexiu Park","Guangzhou"],["yongqing","Yongqing Fang","Guangzhou"],
  ["lianhua","Lianhuashan Park","Shenzhen"],["talent","Talent Park","Shenzhen"],
  ["nantou","Nantou Ancient City","Shenzhen"],["baypark","Shenzhen Bay Park","Shenzhen"],
  ["octloft","OCT-LOFT","Shenzhen"],["bund","The Bund","Shanghai"],
  ["wukang","Wukang Mansion","Shanghai"],["yuyuan","Yu Garden","Shanghai"],
  ["tianshan","Tianshan Park","Shanghai"],["northbund","North Bund","Shanghai"],
  ["tiantan","Temple of Heaven","Beijing"],["jingshan","Jingshan Park","Beijing"],
  ["beihai","Beihai Park","Beijing"],["shichahai","Shichahai","Beijing"],["olympic","Olympic Green","Beijing"],
]) {
  commonsPlaces[id]={query:`intitle:"${term}" intitle:"${city}"`,required:new RegExp(term,"i"),city:new RegExp(city,"i"),
    label:places.get(id)[2],scene:"地点实景"};
}
async function commonsLocationQuery(p,nightOnly) {
  const place=commonsPlaces[p.spot];
  if (!place) return [];
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({action:"query",list:"search",srnamespace:"6",srsearch:place.query+(nightOnly?' intitle:night':''),srlimit:"20",srprop:"",srinfo:"",format:"json"});
  try {
    const r=await fetch(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000)});
    if (!r.ok) {await r.body?.cancel();return [];}
    const data=JSON.parse(await boundedText(r.body,32000));
    const night=/\bnight\b|\bnighttime\b|twilight|blue hour/i;
    const day=/daylight|daytime|afternoon|midday|at noon/i;
    const rows=(data.query?.search||[]).map(row=>row.title).filter(t=>
      typeof t==="string" && /^File:.+\.(?:jpe?g|png|webp)$/i.test(t) && place.required.test(t) && place.city.test(t) &&
      !/wedding|portrait|selfie|woman|boy|girl|man posing|statue|model|interior|altar|logo|diagram|map of/i.test(t) &&
      (!nightOnly || night.test(t)) && !(p.light==="night" && day.test(t)) && !(p.light==="day" && night.test(t)));
    rows.sort((a,b)=>Number(/front facade|Huacheng Square and Canton Tower/i.test(b))-Number(/front facade|Huacheng Square and Canton Tower/i.test(a)));
    return rows.slice(0,1).map(t=>({title:t.slice(5).replace(/\.[^.]+$/,""),url:"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(t.slice(5).replaceAll(" ","_")),
      source:"Wikimedia Commons",kind:"location",time:night.test(t)?"night":day.test(t)?"day":"unknown",
      matched:[place.label,place.scene || "建筑外景",...(night.test(t)?["夜景"]:day.test(t)?["白天"]:[])]}));
  } catch { return []; }
}
async function commonsLocation(p) {
  if (p.light!=="night") return commonsLocationQuery(p,false);
  const [night,general]=await Promise.all([commonsLocationQuery(p,true),commonsLocationQuery(p,false)]);
  return night.length?night:general;
}
export async function referenceLinks(request,env={}) {
  const send = (data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  if(request.method!=="POST") return send({},405);
  if(request.headers.get("Origin")!==new URL(request.url).origin) return send({},403);
  if(!request.headers.get("Content-Type")?.includes("application/json")) return send({},415);
  let p;
  try { p=profile(JSON.parse(await boundedText(request.body,1800))); } catch { return send({},400); }
  if (!p) return send({},400);
  const [location,landmark,label]=places.get(p.spot);
  const words = list=>list.filter(Boolean).join(" ");
  const subject=subjectDirection(p);
  const person=subject==="男装"?"男生":subject==="女装"?"女生":"";
  const shootingQueries=[
    words([p.spot==="huacheng"?"花城广场":location,person,p.style==="自然"?"":p.style,p.frame,p.light==="night"?"夜景":"",p.party==="solo"?"独拍":"","拍照"]).replace(/ /g,""),
    words([location,"建筑外景 街景 摄影"]),
  ];
  const shootingEvidence=(title,stage)=>{
    if (!landmark.test(title) || !photoWords.test(title)) return null;
    const time=nightScene.test(title)?"night":dayScene.test(title)?"day":"unknown";
    const portrait=portraitScene.test(title) || maleWords.test(title)||femaleWords.test(title);
    if (portrait && (stage>0 || p.frame==="空镜" || !subjectFits(title,subject))) return null;
    if (!portrait && !environmentScene.test(title)) return null;
    if (p.light && time!=="unknown" && time!==p.light) return null;
    if (p.light==="night" && time==="unknown" && stage===0) return null;
    const kind=portrait?"portrait":"location";
    const matched=[title.match(landmark)[0]];
    if (portrait && person) matched.push(person+"出镜");
    if (p.style && title.includes(p.style)) matched.push(p.style);
    if (p.frame && title.includes(p.frame)) matched.push(p.frame);
    if (time==="night") matched.push("夜景");
    if (time==="day") matched.push("白天");
    return {kind,time,matched,score:matched.length+Number(portrait)*6};
  };
  const help = [p.height&&`${p.height}cm`,p.weight&&`${p.weight}kg`,p.face,p.body,outfitDirection(p)];
  const outfitQueries = p.frame!=="空镜" ? [
    words([...help,p.style,"穿搭"]),words([outfitDirection(p),p.height?`${p.height}cm`:p.face||p.body||(p.weight?`${p.weight}kg`:""),"穿搭"]),
  ] : [];
  const result = {platformStatus:{},platformIssues:{},platformLinks:{},candidates:{shooting:[],outfit:[]}};
  const lookup=lookupForRequest(env);
  const groups = await Promise.all(Object.entries(platforms).map(async ([name,platform])=>{
    const [shooting,outfit] = await Promise.all([
      platformOriginal(platform,shootingQueries,shootingEvidence,lookup,env,{
        query:(p.spot==="huacheng"?"花城广场":location)+"摄影机位",
        landmark,label,
      }),
      platformOriginal(platform,outfitQueries,title=>outfitEvidence(title,p),lookup,env),
    ]);
    return {name,shooting,outfit};
  }));
  for (const {name,shooting,outfit} of groups) {
    result.platformStatus[name]={shooting:shooting.status,outfit:outfit.status};
    if (name==="zhihu") result.officialStatus={zhihu:{shooting:shooting.official,outfit:outfit.official}};
    if (shooting.issue || outfit.issue) result.platformIssues[name]={shooting:shooting.issue,outfit:outfit.issue};
    result.platformLinks[name]={shooting:shooting.match,outfit:outfit.match};
    for (const [intent,group] of Object.entries({shooting,outfit})) {
      result.candidates[intent].push(...(group.items||[]));
    }
    if (shooting.match && !result.shooting) result.shooting=shooting.match;
    if (outfit.match && !result.outfit) result.outfit=outfit.match;
  }
  if (p.frame!=="空镜" && subject) {
    result.shooting = result.candidates.shooting.find(item=>item.kind==="portrait") || result.shooting;
  }
  if (!result.candidates.shooting.some(item=>item.kind==="location")) {
    const extra=await commonsLocation(p);
    result.candidates.shooting.push(...extra);
    if (!result.shooting && extra.length) result.shooting=extra[0];
  }
  result.status = result.shooting||result.outfit ? "ok" :
    groups.some(g=>g.shooting.status==="unavailable"||g.outfit.status==="unavailable") ? "unavailable" : "empty";
  return send(result);
}
