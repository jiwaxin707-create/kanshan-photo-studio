"use strict";
const $ = (id) => document.getElementById(id);
function photoId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
const spots = window.SPOTS;
const cityCenters = {广州:[23.13,113.27],深圳:[22.54,114.06],上海:[31.23,121.47],北京:[39.91,116.40]};
let currentCity = "广州";
try {
  const saved = localStorage.getItem("kanshan-city");
  if (Object.hasOwn(cityCenters,saved)) currentCity = saved;
} catch {}
const citySpots = (city = currentCity) => spots.filter(s => s.city === city);
const findSpot = (id) => spots.find((s) => s.id === id) || spots[0];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const link = (url, label) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const img = (url, alt = "", cl = "") =>
  `<img class="${cl}" src="${esc(url)}" alt="${esc(alt)}">`;
const actions = (...items) => `<div class="actions">${items.join("")}</div>`;
const btn = (id, label, cl = "plain") =>
  `<button type="button" class="${cl}" id="${id}">${label}</button>`;
const credit = (s) =>
  `<small class="credit">找路用地标实景 · ${esc(s.credit)} · ${link(s.licenseUrl, s.license)} · ${link(s.source, "原图")}（缩放展示）</small>`;
function coverFor(spot, card) {
  const shot = card?.frame !== "空镜" && window.getPortrait?.(spot, card);
  return shot?.image
    ? {
        src: shot.image,
        alt: shot.alt,
        label: "人像参考",
        credit: `<small class="credit">摄影 ${esc(shot.author)} · ${link(shot.source, "摄影者原作")}</small>`,
      }
    : {
        src: spot.photo,
        alt: spot.name + "周边地标",
        label: "地标实景",
        credit: credit(spot),
      };
}
function spotTile(spot, index, fieldNotes = false) {
  const cover = coverFor(spot);
  const file = cover.src === spot.photo ? spot.id : "portrait-" + spot.id;
  const caption = fieldNotes ? cover.label + " · 查看拍法" : `${spot.area} · ${spot.time}`;
  return `<button class="spot" data-${fieldNotes ? "guide" : "spot"}="${index}"><img decoding="async" loading="lazy" fetchpriority="low" data-thumb="assets/home-thumbs/${esc(file)}.webp" alt="${esc(cover.alt)}"><div><b>${esc(spot.name)}</b><small>${esc(caption)}</small></div></button>`;
}
const gridObservers = new WeakMap();
function loadVisibleThumbnails(container) {
  gridObservers.get(container)?.disconnect();
  const images = container.querySelectorAll("img[data-thumb]");
  if (!window.IntersectionObserver) {
    for (const image of images) image.src = image.dataset.thumb;
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const {isIntersecting, target} of entries) {
      if (!isIntersecting) continue;
      target.src = target.dataset.thumb;
      observer.unobserve(target);
    }
  }, {rootMargin:"120px 0px"});
  gridObservers.set(container, observer);
  for (const image of images) observer.observe(image);
}
function exampleFits(work, card) {
  if (!card) return true;
  if ((card.back && !work?.back) || (card.seat && !work?.seated)) return false;
  const size = card.frame?.match(/全身|半身/)?.[0];
  return !size || size === work?.frame;
}
function showPortrait(container, spot, options) {
  const pictures = document.createElement("section");
  container.append(pictures);
  const card = options?.card;
  if (card && !window.getPortrait(spot, card)) {
    pictures.innerHTML = `<h3>机位实景</h3>${img(spot.photo, spot.name + "地标原片", "portrait-photo")}${credit(spot)}`;
    return;
  }
  window.mountPortrait(pictures, spot, options);
  const notes = window.SOCIAL_SOURCES?.[spot.id] || [];
  const fits = exampleFits(window.getPortrait(spot, card), card);
  if (!fits) {
    const info = document.createElement("p");
    info.className = "hint reference-fit";
    info.textContent =
      "你的任务是" + card.frame + "。这组样片可用来对照地标位置和光线。";
    if (pictures.querySelector("figure")) pictures.querySelector("figure").after(info);
    else pictures.append(info);
  }
  if (options?.compact && container.id === "cardPortrait") {
    const heading = document.createElement("h3");
    if (window.getPortrait(spot,card)?.image) {
      heading.textContent = "精选真人样片";
    } else {
      heading.textContent = "机位实景";
      const landscape = document.createElement("figure");
      landscape.className = "ticket-landmark";
      landscape.innerHTML = img(spot.photo, spot.name + "地标实景", "portrait-photo") + credit(spot);
      pictures.prepend(landscape);
    }
    pictures.prepend(heading);
    return;
  }
  if (!notes.length) return;
  const source = document.createElement("section");
  source.className = "social-notes";
  function entry(item) {
    const postId = new URL(item.url).pathname.match(/[a-f0-9]{24}$/i)?.[0];
    const openApp = postId
      ? `<a class="note-app" href="xhsdiscover://item/${postId}">用小红书 App 打开</a>`
      : "";
    return `<div class="note-entry"><p>参考 @${esc(item.author)}《${esc(item.title)}》</p><div class="note-links">${openApp}${link(item.url, "查看网页版")}</div></div>`;
  }
  source.innerHTML = `<h4>灵感来源</h4>${notes.map(entry).join("")}`;
  const switcher = document.createElement("div");
  switcher.className = "reference-switch";
  switcher.setAttribute("role", "group");
  switcher.setAttribute("aria-label", "选择拍摄参考");
  const choices = [pictures, source];
  const buttons = ["真人样片", "小红书原帖"].map((label, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = () => select(i);
    switcher.append(button);
    return button;
  });
  function select(index) {
    choices.forEach((el, i) => {
      el.hidden = i !== index;
    });
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === index)),
    );
  }
  container.prepend(switcher);
  container.append(source);
  select(0);
}
const buddy = (text, pose = "hello") =>
  `<div class="buddy">${img(`assets/${pose}.webp`, "刘看山")}<p>${esc(text)}</p></div>`;
let tick = 0,
  active = null,
  faceReady = null,
  noticeTimer;
const weatherByCity = new Map();
let pet;
function welcomePet() { pet = window.KanshanPet?.mount({chatPlace: () => [currentCity, document.querySelector("dialog[open] .photo-paper h2")?.textContent].filter(Boolean).join(" · ")}); }
if ($("opening")?.open) $("opening").addEventListener("close", welcomePet, {once:true});
else welcomePet();
let stopMachine;
function leaveMachine() {
  stopMachine?.();
  stopMachine = null;
  $("sheet").classList.remove("drawing-sheet");
}
function load(key) {
  try {
    const v = JSON.parse(localStorage.getItem("kanshan-v1-" + key) || "[]");
    if (key === "cards" && Array.isArray(v) && v.some(card => card?.poseNote || card?.poseImage)) {
      for (const card of v) {
        if (!card?.poseNote && !card?.poseImage) continue;
        card.action = window.SHOOT_VARIANTS?.[card.spot]?.find(item => item.id === card.variantId)?.action || "";
        delete card.poseNote;
        delete card.poseImage;
      }
      try { save(key, v); } catch { /* The in-memory card still uses the updated action. */ }
    }
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function save(key, value) {
  localStorage.setItem("kanshan-v1-" + key, JSON.stringify(value));
}
function rememberVariant(id) {
  if (!id) return;
  const usage = load("variant-usage");
  const row = usage.find((item) => item.id === id);
  if (row) row.count += 1;
  else usage.push({ id, count: 1 });
  try {
    save("variant-usage", usage.slice(-120));
  } catch {
    // The current card still works when browser storage is unavailable.
  }
}
function chooseVariant(spot, options = {}) {
  const rows = (window.SHOOT_VARIANTS?.[spot] || []).filter((item) => {
    if (options.seat || options.landscape) return false;
    if (Boolean(item.back) !== options.back) return false;
    if (options.frame && item.frame !== options.frame) return false;
    if (item.night && !options.night) return false;
    if (item.walking && (options.rain || options.crowd || options.solo)) return false;
    if (item.space && (options.crowd || options.solo)) return false;
    return true;
  });
  if (!rows.length) return null;
  const usage = Object.fromEntries(
    load("variant-usage").map((item) => [item.id, item.count || 0]),
  );
  const least = Math.min(...rows.map((item) => usage[item.id] || 0));
  const fresh = rows.filter((item) => (usage[item.id] || 0) === least);
  const last = load("cards")[0]?.variantId;
  const rotation = fresh.length > 1 ? fresh.filter((item) => item.id !== last) : fresh;
  const tailored = rotation.filter((item) => item.outfitCue?.test(options.wish));
  const pool = tailored.length ? tailored : rotation;
  return pool[Math.floor(Math.random() * pool.length)];
}
function notify(text) {
  $("toast").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("toast").textContent = ""), 3500);
}
function show(title, body) {
  leaveMachine();
  tick++;
  $("dialogLabel").textContent = title;
  $("content").innerHTML = body;
  if (!$("sheet").open) $("sheet").showModal();
  pet?.attachTo($("sheet"), "dialog");
  $("sheet").scrollTop = 0;
  $("close").focus({ preventScroll: true });
  return tick;
}
// Only the two photographic stages enter browser history. The card and private
// inputs stay in memory, so history traversal reuses the same search promise.
let ticketJourney = null;
let closingJourney = false;
let afterJourneyClose = null;
let returnToWish = null;
function trackTicket(card, stage) {
  const entry = history.state?.kanshanTicket;
  if (!ticketJourney || ticketJourney.card !== card || entry?.token !== ticketJourney.token) {
    ticketJourney = {token:photoId(), card};
    const first = {kanshanTicket:{token:ticketJourney.token,stage:"card",depth:1}};
    if (entry) history.replaceState({...first,kanshanTicket:{...first.kanshanTicket,depth:entry.depth}}, "");
    else if (history.state?.kanshanDraw) history.replaceState(first, "");
    else history.pushState(first, "");
  }
  const current = history.state.kanshanTicket;
  if (current.stage === stage) return;
  if (stage === "coach") history.pushState({kanshanTicket:{...current,stage,depth:current.depth + 1}}, "");
  else history.replaceState({kanshanTicket:{...current,stage}}, "");
}
function dismissSheet(after = null) {
  if (closingJourney) return;
  const entry = history.state?.kanshanTicket;
  ticketJourney = null;
  returnToWish = null;
  if (entry || history.state?.kanshanDraw) {
    closingJourney = true;
    afterJourneyClose = after;
    history.go(-(entry?.depth || 1));
  } else {
    $("sheet").close();
    after?.();
  }
}
window.addEventListener("popstate", event => {
  const entry = event.state?.kanshanTicket;
  if (returnToWish && !closingJourney && !event.state?.kanshanDraw) {
    const restore = returnToWish;
    returnToWish = null;
    restore();
    return;
  }
  if (!closingJourney && entry && entry.token === ticketJourney?.token) {
    if (entry.stage === "coach") coach(ticketJourney.card);
    else result(ticketJourney.card);
    return;
  }
  if ($("sheet").open) $("sheet").close();
  closingJourney = false;
  const after = afterJourneyClose;
  afterJourneyClose = null;
  after?.();
});
$("close").onclick = () => dismissSheet();
$("sheet").addEventListener("cancel", event => {event.preventDefault(); dismissSheet();});
$("sheet").addEventListener("close", () => {
  if ($("sheet").open) return;
  tick++;
  leaveMachine();
  pet?.attachTo(document.body, "home");
});
$("sheet").onclick = (e) => {
  if (e.target === $("sheet")) {
    const r = $("sheet").getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dismissSheet();
  }
};
function route() {
  const id = ["wall", "album"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "home";
  for (const n of ["home", "wall", "album"]) $(n).hidden = n !== id;
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("active", a.hash === "#" + id));
  if (id === "wall") { feed(); pet?.react("share", {city: currentCity}); }
  if (id === "album") { album(); pet?.react("album"); }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
$("duty").textContent =
  "星期" + "日一二三四五六"[new Date().getDay()] + " · 今天的拍照搭子";
function renderCity() {
  window.CapsuleStudio?.cityPortrait?.(currentCity, citySpots());
  $("notesTitle").textContent = currentCity + "机位手记";
  $("wallCity").textContent = currentCity;
  $("editionCity").textContent = currentCity + "特辑";
  document.querySelectorAll(".city-picker [data-city]").forEach(b => b.setAttribute("aria-pressed",String(b.dataset.city === currentCity)));
  $("spotCards").innerHTML = citySpots().map((spot, i) => spotTile(spot, i)).join("");
  loadVisibleThumbnails($("spotCards"));
}
$("wallPicker").append(...[...$("cityPicker").children].map(b => b.cloneNode(true)));
$("cityPicker").onclick = $("wallPicker").onclick = e => {
  const city = e.target.closest("[data-city]")?.dataset.city;
  if (!Object.hasOwn(cityCenters,city) || city === currentCity) return;
  currentCity = city;
  try { localStorage.setItem("kanshan-city",city); } catch {}
  renderCity();
  if (location.hash === "#wall") feed();
  pet?.react("city", {name: city, city});
};
if ($("opening")?.open) {
  $("opening").addEventListener("close", renderCity, { once: true });
} else {
  renderCity();
}
if ($("cityPostcard")) $("cityPostcard").onclick = () => {
  const spot = citySpots().find(item => item.id === $("cityPostcard").dataset.spot);
  if (spot) map(spot);
};
$("spotCards").onclick = (e) => {
  const el = e.target.closest("[data-spot]");
  if (el) map(citySpots()[+el.dataset.spot]);
};
$("explore").onclick = $("mapBtn").onclick = () => map(citySpots()[0]);
$("machineStart").onclick = $("begin").onclick = () => brief();
for (const id of ["machineStart", "begin", "explore", "mapBtn"]) $(id).disabled = false;
window.CapsuleStudio?.hero($("machineStart"));
async function getWeather(city) {
  const weather = weatherByCity.get(city);
  if (weather && Date.now() - weather.at < 1800000) return weather;
  const [lat,lng] = cityCenters[city];
  const u =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=Asia%2FShanghai`;
  const r = await fetch(
    u +
      "&hourly=temperature_2m,weather_code&daily=sunrise,sunset&forecast_days=2",
    { signal: AbortSignal.timeout(5000) },
  );
  if (!r.ok) throw Error();
  const data = await r.json(),
    c = data.current;
  if (!Number.isFinite(c.temperature_2m) || !Number.isFinite(c.weather_code))
    throw Error();
  const forecast = {
    at: Date.now(),
    temp: Math.round(c.temperature_2m),
    sky: c.weather_code >= 51 ? "雨天" : c.weather_code >= 2 ? "阴天" : "晴天",
    time: c.time.slice(-5),
    stamp: c.time,
    hourly: data.hourly,
    day: data.daily,
  };
  weatherByCity.set(city,forecast);
  return forecast;
}
function shootWeather(session, profile) {
  const slot =
    session.slot ||
    { shamian: "上午", cathedral: "下午", huacheng: "日落前后" }[
      session.spot.id
    ] || (/上午|早晨/.test(session.spot.time) ? "上午" : /日落|傍晚/.test(session.spot.time) ? "日落前后" : "下午");
  const w = weatherByCity.get(session.spot.city);
  if (!w || Date.now() - w.at > 1800000 || !w.hourly?.time || !w.day?.time)
    return { ...profile, weatherLabel: "按出发前填写的条件" };
  const hours = w.hourly.time;
  let index = -1;
  for (let i = 0; i < w.day.time.length; i++) {
    const sunset = w.day.sunset?.[i]?.slice(11, 13);
    const target =
      slot === "夜间"
        ? (Number(sunset) || 18) + 1
        : slot === "日落前后"
          ? Number(sunset) || 18
          : slot === "上午"
            ? 9
            : 15;
    const nowHour = Number(w.stamp.slice(11, 13));
    const tomorrow = /明天|明早|明晚/.test(profile.wish);
    if (tomorrow && i === 0) continue;
    const useNow = i === 0 && !session.slot && target < nowHour && !tomorrow;
    const stamp =
      w.day.time[i] +
      "T" +
      String(useNow ? nowHour : target).padStart(2, "0") +
      ":00";
    if (stamp.slice(0, 13) < w.stamp.slice(0, 13)) continue;
    index = hours.indexOf(stamp);
    if (index >= 0) break;
  }
  if (index < 0) return { ...profile, weatherLabel: "出发前天气" };
  const code = w.hourly.weather_code?.[index],
    t = w.hourly.temperature_2m?.[index];
  if (!Number.isFinite(t) || !Number.isFinite(code))
    return { ...profile, weatherLabel: "出发前天气" };
  const nextDay = hours[index].slice(0, 10) !== w.stamp.slice(0, 10);
  const clock = hours[index].slice(11, 16),
    targetHour = Number(clock.slice(0, 2));
  return {
    ...profile,
    scheduledLabel: (nextDay ? "明天 " : "今天 ") + clock,
    evening:
      targetHour >=
      Number(w.day.sunset?.[nextDay ? 1 : 0]?.slice(11, 13) || 19) + 1,
    sky: profile.manualSky
      ? profile.sky
      : code >= 51
        ? "雨天"
        : code >= 2
          ? "阴天"
          : "晴天",
    temp: profile.manualTemp ? profile.temp : Math.round(t),
    weatherLabel:
      profile.manualSky && profile.manualTemp
        ? "手动填写"
        : hours[index].slice(5).replace("T", " ") +
          ` ${session.spot.city}预报` +
          (profile.manualSky || profile.manualTemp ? " · 含手动调整" : ""),
  };
}
function heightFromWish(wish) {
  const hit =
    wish.match(
      /(?:我(?:的身高|身高)?|身高(?:是|约)?|^)(1[0-9]{2}|2[0-2][0-9])\s*(?:cm|厘米|公分|，|,|。|$)/i,
    ) || wish.match(/(1[0-9]{2}|2[0-2][0-9])\s*(?:cm|厘米|公分)/i);
  return hit ? Number(hit[1]) : null;
}
const options = (xs) => xs.map((x) => `<option>${x}</option>`).join("");
const sessionInputs = new Map();
function brief(pin = null, prior = null) {
  const city = pin?.city || currentCity;
  const presets = [
    ["胶片半身", "想拍一张复古胶片感的半身照"],
    ["独自全身", "我一个人，用手机倒计时拍一张全身照"],
    ["日落背影", "日落前后拍背影，让地标一起入画"],
    ["只拍建筑", "只拍建筑空镜，想看清线条和轮廓"],
  ];
  const run = show(
    city + " / 出发前",
    `<h2>今天想被怎么拍？</h2><p class="sub">${pin ? "已选机位 · " + esc(pin.name) + "。选个拍法，或直接扭蛋。" : "选个拍法，或直接扭蛋，让看山挑一处" + esc(city) + "机位。"}</p>
 <form id="wishForm"><div class="chips" id="presets" role="group" aria-label="快选拍法">${presets.map(([name,wish]) => `<button class="chip" type="button" data-wish="${esc(wish)}" aria-pressed="false">${name}</button>`).join("")}</div>
 <label for="wish">我的心愿 <small>选填</small></label><textarea id="wish" maxlength="150" placeholder="也可以自己写，比如「穿红外套，想拍点电影感」"></textarea>
 <div class="two"><div><label for="party">谁掌镜？</label><select id="party">${options(["按心愿判断", "自己拍", "有人帮拍"])}</select></div><div><label for="slot">什么时候拍？</label><select id="slot">${options(["看山来定", "上午", "下午", "日落前后", "夜间"])}</select></div></div>
 <details><summary>穿搭、自拍与现场天气 <small>选填</small></summary><label for="clothes">今天已经穿了什么？</label><input id="clothes" maxlength="38" placeholder="例如：红外套、帆布鞋"><div class="two"><div><label for="height">身高（cm）</label><input id="height" type="number" min="80" max="250"></div><div><label for="fit">穿着偏好</label><select id="fit">${options(["不限", "宽松", "合身"])}</select></div></div>
 <div class="two"><div><label for="gender">性别（选填）</label><select id="gender"><option value="">不填写</option>${options(["男", "女"])}</select></div><div><label for="outfitStyle">这次想穿</label><select id="outfitStyle"><option value="">看山来搭</option>${options(["男装", "女装", "中性风"])}</select></div></div>
 <div class="two"><div><label for="weight">体重（kg）</label><input id="weight" type="number" inputmode="decimal" min="15" max="450" step="0.1" placeholder="不填写"></div><div><label for="body">自选身形</label><select id="body"><option value="">不填写</option>${options(["梨形", "苹果形", "沙漏形", "直筒形", "倒三角形"])}</select></div></div>
 ${photoPicker("selfie", "用自拍试试角度建议", "user")}<small id="faceStatus" role="status" class="hint">照片仅在此设备分析。可直接选择或修正脸型。</small><label for="shape">脸型参考</label><select id="shape"><option value="随意">不填写</option><option value="圆润">圆脸</option><option value="偏长">长脸</option><option value="棱角感">方脸</option><option value="椭圆">鹅蛋脸</option>${options(["菱形脸", "心形脸"])}</select>
 <label class="inline search-consent"><input type="checkbox" id="searchPersonal"> 本次允许搜索服务按我的个人条件找原帖</label><small class="hint">勾选后可用已填的性别、穿搭方向、身高、体重、脸型和身形检索。默认按地点和拍摄偏好查找，自拍始终留在本机。</small>
 <div class="two"><div><label for="sky">现场天气</label><select id="sky">${options(["暂不确定", "晴天", "阴天", "雨天"])}</select></div><div><label for="temp">气温（℃）</label><input type="number" id="temp" min="-20" max="50" placeholder="可选"></div></div><small class="hint" id="wx" aria-live="polite">正在获取天气…</small></details>
 <small class="hint" id="wishNotice" role="alert"></small><button class="primary wide" type="submit">把心愿装进扭蛋机 ↗</button></form>`,
  );
  let manualSky = false,
    manualTemp = false,
    fileTurn = 0;
  if (prior) {
    for (const key of [
      "wish",
      "party",
      "slot",
      "clothes",
      "fit",
      "height",
      "weight",
      "gender",
      "outfitStyle",
      "body",
      "sky",
      "temp",
      "shape",
    ]) {
      if (prior[key] != null && $(key)) $(key).value = prior[key];
    }
    manualSky = prior.manualSky;
    manualTemp = prior.manualTemp;
    $("searchPersonal").checked = Boolean(prior.searchPersonal);
  }
  const wishField = $("wish");
  const presetButtons = [...$("presets").querySelectorAll("button")];
  const hasPreset = (value, text) => value === text || value.startsWith(text + "。");
  function updatePresets() {
    for (const button of presetButtons) {
      button.setAttribute("aria-pressed", String(hasPreset(wishField.value, button.dataset.wish)));
    }
    $("wishNotice").textContent = "";
  }
  $("presets").onclick = (e) => {
    const selected = e.target.closest("button");
    if (!selected) return;
    const current = presetButtons.find(button => hasPreset(wishField.value,button.dataset.wish));
    const custom = current ? wishField.value.slice(current.dataset.wish.length).replace(/^。/, "") : wishField.value;
    const wish = current === selected ? custom : selected.dataset.wish + (custom ? "。" + custom : "");
    if (wish.length > wishField.maxLength) {
      $("wishNotice").textContent = "心愿最多可写 150 字，稍微缩短后就能加入这个拍法。";
      return;
    }
    wishField.value = wish;
    updatePresets();
  };
  wishField.addEventListener("input", updatePresets);
  updatePresets();
  const change = () => {
    $("wx").textContent = "手动填写的条件优先，其余按拍摄时段预报。";
  };
  $("sky").onchange = () => {
    manualSky = true;
    change();
  };
  $("temp").oninput = () => {
    manualTemp = true;
    change();
  };
  $("wx").textContent = `正在获取${city}天气…`;
  getWeather(city)
    .then((w) => {
      if (tick !== run) return;
      if (!manualSky) $("sky").value = w.sky;
      if (!manualTemp) $("temp").value = w.temp;
      if (!manualSky && !manualTemp)
        $("wx").textContent =
          `当前${city} ` +
          w.time +
          " · Open-Meteo。抽卡时按所选拍摄时段更新预报。";
    })
    .catch(() => {
      if (tick === run && !manualSky && !manualTemp)
        $("wx").textContent = "暂未取到天气。可以直接扭蛋，也可以填现场天气。";
    });
  $("shape").onchange = () => {
    fileTurn++;
    $("wishForm").querySelector("button[type=submit]").disabled = false;
    $("faceStatus").textContent = "已采用你手动选择的脸型。";
  };
  bindPhotoPicker("selfie", async (file) => {
    const seq = ++fileTurn;
    const submit = $("wishForm").querySelector("button[type=submit]");
    submit.disabled = true;
    $("shape").value = "随意";
    $("faceStatus").textContent = "正在设备内识别人脸关键点…";
    try {
      const prediction = await inferFace(file);
      if (tick !== run || seq !== fileTurn) return;
      if (prediction) $("shape").value = prediction;
      $("faceStatus").textContent = prediction
        ? `识别参考为「${prediction}」，可手动修正。原图未保存。`
        : "没有清楚识别到正脸，可换张照片或直接选脸型。";
    } catch (error) {
      if (tick === run && seq === fileTurn)
        $("faceStatus").textContent =
          (error instanceof PhotoReadError
            ? error.message
            : "当前设备无法完成识别。") + "也可直接选择脸型。";
    }
    if (tick === run && seq === fileTurn) submit.disabled = false;
  });
  $("wishForm").onsubmit = (e) => {
    e.preventDefault();
    const wish = $("wish").value.trim() || "自然街拍";
    const profile = {
      wish,
      clothes: $("clothes").value.trim(),
      height: Number($("height").value) || heightFromWish(wish),
      weight: $("weight").value ? Number($("weight").value) : null,
      gender: $("gender").value,
      outfitStyle: $("outfitStyle").value,
      body: $("body").value,
      searchPersonal: $("searchPersonal").checked,
      fit: $("fit").value,
      party: $("party").value,
      slot: $("slot").value,
      manualSky,
      manualTemp,
      shape: $("shape").value,
      sky: $("sky").value,
      temp: $("temp").value === "" ? null : Number($("temp").value),
    };
    const card = compose(profile, pin);
    if (!card) {
      $("wishNotice").textContent =
        `${city}的机位都已被排除。可以点地图指定一个，或修改地点偏好。`;
      return;
    }
    const step = show(`${city} / 灵感扭蛋机`, '<div id="drawMachine"></div><button class="textbtn draw-edit" id="editWish" type="button">返回修改心愿</button>');
    $("sheet").classList.add("drawing-sheet");
    const edit = () => brief(pin, profile);
    if (!history.state?.kanshanTicket) {
      if (!history.state?.kanshanDraw) history.pushState({kanshanDraw:true}, "");
      returnToWish = edit;
    }
    $("editWish").onclick = () => history.state?.kanshanDraw ? history.back() : edit();
    const spot = findSpot(card.spot);
    const cover = coverFor(spot, card);
    function reveal() {
      if (tick !== step || !$("sheet").open) return;
      returnToWish = null;
      rememberVariant(card.variantId);
      sessionInputs.set(card.id, profile);
      if (sessionInputs.size > 40) sessionInputs.delete(sessionInputs.keys().next().value);
      try {
        save("cards", [card, ...load("cards")].slice(0, 40));
      } catch {
        notify("本机空间已满，本次仍可体验。");
      }
      result(card, true);
      pet?.react("photo", {name: spot.name, city, frame: card.frame, solo: card.solo, handheld: card.handheld, angle: card.angle, action: card.action, position: card.position});
    }
    if (!window.CapsuleStudio) { reveal(); return; }
    stopMachine = window.CapsuleStudio.play($("drawMachine"), {
      city, preview: {image:cover.src, alt:cover.alt, title:spot.name, city},
      onStage: stage => pet?.react(stage, {city}),
      onReveal: reveal,
    });
  };
}
async function readyVision() {
  if (!faceReady)
    faceReady = (async () => {
      if (!window.faceapi)
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "assets/face/face-api.min.js";
          s.onload = resolve;
          s.onerror = reject;
          document.head.append(s);
        });
      await faceapi.tf.setBackend("cpu");
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri("assets/face"),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri("assets/face"),
      ]);
    })().catch((e) => {
      faceReady = null;
      throw e;
    });
  await faceReady;
}
async function inferFace(file) {
  await readyVision();
  const canvas = await photoCanvas(file, 600);
  const face = await faceapi
    .detectSingleFace(
      canvas,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 320,
        scoreThreshold: 0.3,
      }),
    )
    .withFaceLandmarks(true);
  if (!face) return null;
  const jaw = face.landmarks.getJawOutline(),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const width = dist(jaw[0], jaw[16]),
    ratio = face.detection.box.height / width,
    chin = dist(jaw[4], jaw[12]) / width;
  return ratio > 1.48
    ? "偏长"
    : chin > 0.83
      ? "棱角感"
      : ratio < 1.17
        ? "圆润"
        : "椭圆";
}
function photoPicker(id, title, camera) {
  return `<fieldset class="photo-picker"><legend>${title}</legend><div class="photo-choices"><label class="photo-choice"><span>${camera === "user" ? "拍一张自拍" : "现场拍照"}</span><input type="file" id="${id}Camera" aria-label="${title} · 拍照" accept="image/*" capture="${camera}"></label><label class="photo-choice"><span>从相册选</span><input type="file" id="${id}" aria-label="${title} · 从相册选" accept="image/*,.heic,.heif"></label></div></fieldset>`;
}
function bindPhotoPicker(id, receive) {
  for (const key of [id, id + "Camera"]) {
    $(key).onchange = (event) => {
      const file = event.target.files[0];
      event.target.value = "";
      if (file) receive(file);
    };
  }
}
class PhotoReadError extends Error {}
function encodePrint(canvas) {
  for (const q of [0.78, 0.65, 0.5, 0.36]) {
    const jpeg = canvas.toDataURL("image/jpeg", q);
    if (jpeg.length < 435000) return jpeg;
  }
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(canvas.width / 2));
  small.height = Math.max(1, Math.round(canvas.height / 2));
  small.getContext("2d").drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL("image/jpeg", 0.65);
}
async function photoCanvas(file, limit) {
  if (file.size > 20e6)
    throw new PhotoReadError("照片超过 20 MB，请选择较小的版本。");
  const url = URL.createObjectURL(file);
  let bitmap;
  try {
    let p = new Image();
    p.src = url;
    try {
      await p.decode();
    } catch {
      const header = await file.slice(4, 12).text();
      if (!/^ftyp(?:mif1|msf1|heic|heix|hevc|hevx)$/.test(header)) {
        throw new PhotoReadError(
          "无法读取这张照片，请重新拍摄或选择 JPG、PNG、HEIC。",
        );
      }
      try {
        const { heicTo } = await import("./assets/heic-to-1.3.0.js");
        bitmap = await heicTo({ blob: file, type: "bitmap" });
        p = bitmap;
      } catch {
        throw new PhotoReadError(
          "这张 HEIC 无法解码，可从系统相册导出 JPEG 后再选。",
        );
      }
    }
    const scale = Math.min(1, limit / Math.max(p.width, p.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(p.width * scale));
    c.height = Math.max(1, Math.round(p.height * scale));
    c.getContext("2d").drawImage(p, 0, 0, c.width, c.height);
    return c;
  } finally {
    bitmap?.close();
    URL.revokeObjectURL(url);
  }
}
const faceTips = {
  圆润: "试试微微侧脸，把靠镜头一侧的肩膀放松。",
  偏长: "镜头放在眼睛高度，用平视半身照。",
  棱角感: "转向柔光，让靠近镜头的一侧脸颊有一点阴影。",
  椭圆: "先轻转肩，再把目光移向画面外。",
  随意: "",
};
function compose(input, pin) {
  const plan = window.SHOOTING.inferSession(
    input,
    citySpots(pin?.city || currentCity),
    pin,
    load("cards")[0]?.spot,
  );
  if (plan.allExcluded) return null;
  const p = shootWeather(plan, input),
    s = plan.spot;
  const statedSky = input.wish.match(
    /(?:现在|今天|现场|外面|这边)(?:是|正在|是个)?(下雨|雨天|晴天|阴天)/,
  )?.[1];
  if (statedSky && !input.manualSky) {
    p.sky = statedSky === "下雨" ? "雨天" : statedSky;
    p.weatherLabel += " · 天气取自心愿";
  }

  if (!plan.slot && p.evening) plan.night = true;
  const positive = window.SHOOTING.positive(p.wish);
  const subject = window.SHOOTING.subjectWish(p.wish);
  const {landscape, hands: handsOnly, noFace} = subject;
  const seat = !landscape && (/坐姿|坐着|坐下拍/.test(positive) ||
    /不想站|不能(?:久)?站|站不久|坐轮椅/.test(p.wish));
  const back = !landscape && !handsOnly && (noFace || /背影/.test(positive));
  const hideFace = landscape || handsOnly || back;
  const wardrobe = landscape ? {outfit: "这张只拍环境，沿步道走到取景位置即可。", reference: null, reason: ""} : handsOnly ? {outfit: "把袖口整理到手腕后，检查它有没有挡住手指或手里的道具。", reference: null, reason: ""} : window.recommendWardrobe(
    { ...p, night: plan.night, hideFace },
    s.id,
  );
  const choices = {
    上午: "上午街区有自然光时",
    下午: "下午散射光时",
    日落前后: "日落前后，天空还有层次时",
    夜间: "日落后亮灯时段",
  };
  let timing = p.scheduledLabel
    ? p.scheduledLabel +
      (plan.slot
        ? " · " + choices[plan.slot]
        : plan.night
          ? " · 夜间"
          : " · 建议出发时段")
    : choices[plan.slot] || s.time;
  if (p.sky === "雨天") timing += " · 等雨势减弱";
  else if (p.sky === "阴天" && plan.slot === "日落前后")
    timing += " · 以天空亮度为准";
  if (plan.night && ["tiantan", "yuyuan", "jingshan", "beihai"].includes(s.id))
    timing += " · 出发前确认园区及取景区域的末次入场时间";
  const tone = plan.night
    ? "保留灯牌亮部，让暗部有一点层次"
    : s.id === "shamian"
      ? "轻暖色、低对比，保留墙面细节"
      : s.id === "cathedral"
        ? "降低饱和度，保留石墙质感"
        : "保留天空颜色，先用原色拍摄";
  const rain = p.sky === "雨天";
  const crowd = /人(?:有点|太|很|特别)?多|好多人|拥挤|挤满|人群密集/.test(positive) &&
    !/人不多|不怕人多/.test(p.wish);
  const full = /全身|全景合影/.test(positive) || /不要半身|不拍半身/.test(p.wish);
  const half = /半身|胸像/.test(positive) || /不要全身|不拍全身/.test(p.wish);
  const framing = full ? "全身" : half || crowd ? "半身" : "";
  const handheldPortrait = plan.handheld && !handsOnly && !landscape;
  const variant = !handsOnly && !handheldPortrait && chooseVariant(s.id, {
    frame: framing, back, seat, landscape, night: plan.night,
    solo: plan.solo, rain, crowd, wish: `${p.wish} ${p.clothes || ""}`,
  });
  const landmark = s.landmark || { huacheng: "广州塔", cathedral: "双塔", shamian: "尖拱窗" }[s.id] || s.name;
  const size = handheldPortrait ? "半身" : variant?.frame || framing || "半身";
  const heldProp = subject.prop === "咖啡" ? "咖啡杯" : subject.prop;
  const selectedFrame = landscape ? "空镜" : handsOnly ? "手部特写" :
    [seat ? "坐姿" : "", back ? "背影" : "", size].filter(Boolean).join(" · ");
  let base = variant?.base || "";
  let angle = variant?.angle || "";
  let action = variant?.action || "";
  if (landscape) {
    angle = {
      shamian: "横拍，树冠从左上角进入画面，让塔楼落在右侧，沿屋檐检查塔尖上方是否还有天空。",
      cathedral: "横拍，左边收进完整双塔，右边留一段骑楼，再沿屏幕网格调直石墙的竖线。",
      huacheng: "面朝广州塔横拍，让步道边线从画面底部向塔收拢，塔落在右侧，塔尖上方留出天空。",
    }[s.id] || variant?.angle || s.angle;
  } else if (handsOnly) {
    base = seat ? "坐在已有座位，手机保持在手边。" : "在步道边停稳，手机放在胸前。";
    if (plan.handheld) base += "一只手握稳手机，用另一只手入画。";
    else if (plan.solo && heldProp) base += "把手机靠稳，打开倒计时，腾出手来拿道具。";
    angle = `让手从画面底部入镜，屏幕另一侧留给${landmark}，头和肩膀留在画外。`;
    const prop = heldProp;
    action = subject.foreground
      ? `把手移近镜头边缘，点按远处的${landmark}对焦。稍微移动指尖，留下模糊前景和清晰的地标。`
      : prop
      ? `让手和${prop}一同入画，稳稳托住${prop}。点按${prop}对焦，让${landmark}留在背景。`
      : `放松指尖，轻点手背对焦。等手的轮廓和${landmark}在画面里错开再按快门。`;
  } else if (handheldPortrait) {
    const guide = window.SHOOTING.handheldGuide(landmark, {seat, back, prop: heldProp, full});
    base = guide.position;
    angle = guide.angle;
    action = guide.action;
  } else if (!variant) {
    base = seat ? `从你已有的座位或允许停留的公共座椅取景，先确认能看到${landmark}。` :
      `留在步道边缘，让肩线和${landmark}在屏幕上错开。`;
    angle = size === "全身" ? `竖拍留出鞋底和头顶，${landmark}放在身体旁。` :
      `画面下缘收在腰部附近，让${landmark}留在肩膀一侧。`;
    action = back ? `保持背向镜头，一手搭在${seat ? "膝上" : "身侧"}，抬头看${landmark}。` :
      `${seat ? "坐稳后" : "停下后"}，一手整理袖口，另一手放松，视线沿着${landmark}往上移。`;
  }
  if (!landscape && !handsOnly && !handheldPortrait && heldProp) {
    action = `把${heldProp}拿在腰线附近，让手肘和身体之间留一点空隙。${back ? `保持背向镜头，头朝${landmark}。` : `身体朝向${landmark}稍稍侧转。`}等道具的轮廓清楚时按快门。`;
  }
  const pose = [
    rain && "等雨势减弱，从干燥平坦的位置拍。",
    crowd && (landscape ? "等路人离开画面再按快门。" : "贴近步道边取景，等背景里出现空隙再拍。"),
    base, angle,
    plan.solo && !plan.handheld && !landscape && !handsOnly && (seat ?
      "在手边用支架固定手机，先坐好再用遥控快门或倒计时。" :
      "用支架固定手机，记好入框位置，设十秒倒计时。"),
    !hideFace && !(p.shape === "偏长" && size === "全身") && faceTips[p.shape],
    plan.night && !hideFace && "找侧前方的柔光，轻点脸部对焦。",
  ].filter(Boolean).join(" ");
  return {
    id: photoId(),
    date: new Date().toISOString(),
    spot: s.id,
    frame: selectedFrame,
    variantId: variant?.id || [s.id, landscape ? "scene" : handsOnly ? "hands" :
      `${seat ? "seated" : "standing"}-${back ? "back" : "front"}-${size === "全身" ? "wide" : "close"}`].join("-"),
    variantLabel: variant?.label || selectedFrame,
    height: input.height || null,
    back,
    seat,
    action,
    reference: wardrobe.reference,
    requestedLook: input.outfitStyle || ({男:"男装",女:"女装"})[input.gender] || "不限",
    subjectLook: ({男:"男装",女:"女装"})[input.gender] || "不限",
    referenceReason: wardrobe.reason,
    night: plan.night,
    solo: plan.solo,
    handheld: plan.handheld,
    partyMode: plan.partyMode,
    wish: p.wish,
    sky: p.sky,
    temp: p.temp,
    conditions: [
      p.sky === "暂不确定" ? "" : p.sky,
      p.temp === null ? "" : p.temp + "℃",
    ]
      .filter(Boolean)
      .join(" · "),
    weatherLabel: p.weatherLabel,
    timing,
    outfit: wardrobe.outfit,
    position: base,
    pose,
    tone,
    angle,
    reason: (pin ? "你选中了这个机位。" : "") + plan.why,
  };
}
const pairs = (rows) =>
  `<dl class="specs">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
function notesOnCard(card) {
  if (Array.isArray(card?.fieldNotes)) return card.fieldNotes;
  return card?.fieldNote ? [card.fieldNote] : [];
}
function result(card, freshlyDrawn = false) {
  if (card.requestedLook !== "不限" && card.reference) {
    card = {...card, reference:null, referenceReason:card.requestedLook
      ? `本次按${card.requestedLook}方向搭配。` : "旧卡未记录穿搭方向，可调整条件后重新定制。"};
  }
  trackTicket(card, "card");
  active = card;
  const s = findSpot(card.spot);
  const sceneOnly = card.frame === "空镜";
  const firstShot = card.angle || s.angle;
  const details = [
    ...(sceneOnly ? [] : [["穿搭", card.outfit]]),
    ["站位", card.pose],
    ...(card.action ? [["快门", card.action]] : []),
    ["色调", card.tone],
  ].filter(([,text]) => text);
  show(
    "灵感拍立得 / PHOTO TICKET",
    `<article class="photo-paper busy-dialog"><div class="ticket-heading"><h2>${esc(s.name)}</h2><button type="button" id="jumpZhihu" aria-controls="ticketReferences">知乎原帖&nbsp; ↓</button></div>
    <span class="tag">${esc(s.area)}</span><span class="tag">${esc(card.timing)}</span>
    <section class="first-shot" aria-label="你的第一张拍法"><div><strong>第一张这样拍</strong>${card.frame ? `<small>${esc(card.frame)}</small>` : ""}</div>
    ${card.variantLabel && card.variantLabel !== card.frame ? `<h3>${esc(card.variantLabel)}</h3>` : ""}
    <p>${esc(firstShot)}</p></section>
    ${actions(btn("there", "到现场，开始拍", "primary"), btn("flip", "查看地图和机位"))}
    ${notesOnCard(card).length ? `<aside class="field-note"><b>我记下的现场建议</b>${notesOnCard(card).map(text => `<p>${esc(text)}</p>`).join("")}</aside>` : ""}
    ${sceneOnly ? img(s.photo, s.name + "环境全景") + credit(s) : '<div id="cardPortrait"></div>'}
    ${pairs(details)}
    ${card.conditions ? `<small class="hint">${esc(card.conditions)} · ${esc(card.weatherLabel)}</small>` : ""}${!sceneOnly && card.referenceReason ? `<p class="match-reason">${esc(card.referenceReason)}</p>` : ""}${!sceneOnly && card.reference ? `<details class="look-ref"><summary>${card.referenceReason ? "搭配参考" : "历史卡片示例 · 未保留匹配依据"} · ${esc(card.reference.name)}</summary><p>${esc(card.reference.note)}</p><small class="hint">${esc([card.reference.matchLabel, card.reference.author].filter(Boolean).join(" · "))}</small><small class="credit">${link(card.reference.url, "查看原始穿搭记录")}</small></details>` : ""}</article>${buddy(card.reason, "walk")}${actions(btn("print", "保存卡片"), btn("nearby", "同机位返图"), sessionInputs.has(card.id) ? btn("revise", "调整这张的条件") : btn("revise", "按这个机位重新定制"))}`,
  );
  if ($("cardPortrait"))
    showPortrait($("cardPortrait"), s, { compact: true, card });
  const paper = $("there").closest(".photo-paper");
  if (freshlyDrawn) paper.classList.add("fresh-print");
  const references = document.createElement("section");
  references.id = "ticketReferences";
  references.className = "web-references";
  references.tabIndex = -1;
  references.setAttribute("aria-labelledby", "zhihuResultsHeading");
  paper.append(references);
  $("jumpZhihu").onclick = () => {
    references.focus({preventScroll: true});
    references.scrollIntoView({block: "start"});
  };
  window.showPlatformSearch(references, card, sessionInputs.get(card.id), s);
  const community = document.createElement("section");
  community.className = "community-example";
  paper.append(community);
  showCommunityExample(community, card);
  $("revise").onclick = () =>
    brief(
      s,
      sessionInputs.get(card.id) || {
        wish: card.wish,
        party: card.solo ? "自己拍" : "按心愿判断",
        slot: card.night ? "夜间" : "看山来定",
      },
    );
  $("nearby").textContent = "找同地点的相似返图";
  $("nearby").onclick = () => sameSpot(card);
  $("flip").onclick = () => map(s, card);
  $("there").onclick = () => coach(card);
  $("print").onclick = () => downloadCard(card);
}
async function downloadCard(card) {
  const s = findSpot(card.spot),
    c = document.createElement("canvas"),
    g = c.getContext("2d");
  const w = 800,
    pad = 32;
  const p = new Image();
  const portrait = card.frame !== "空镜" && window.getPortrait?.(s, card);
  const usePortrait = Boolean(portrait?.image && exampleFits(portrait, card));
  p.src = usePortrait ? portrait.image : s.photo;
  const button = $("print");
  if (button) { button.disabled = true; button.textContent = "正在生成卡片…"; }
  let timer;
  try {
    const withPhoto = await Promise.race([
      p.decode().then(() => true, () => false),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), 3000); }),
    ]);
    if (button && !button.isConnected) return;
    const photoH = withPhoto ? Math.round((w - 2 * pad) * p.naturalHeight / p.naturalWidth) : 0;
    const lines = [];
    function block(text, font, step, color) {
      g.font = font;
      let line = "";
      for (const ch of text) {
        if (line && g.measureText(line + ch).width > w - 2 * pad) {
          lines.push({ line, font, step, color });
          line = "";
        }
        line += ch;
      }
      lines.push({ line, font, step: step + 8, color });
    }
    block(s.name, "bold 40px sans-serif", 54, "#18352a");
    for (const text of [
      card.timing,
      card.conditions,
      "取景 · " + (card.angle || s.angle),
      "站位 · " + (card.position || card.pose),
      ...(card.action ? ["快门 · " + card.action] : []),
      ...(card.frame !== "空镜" && card.outfit ? ["穿搭 · " + card.outfit] : []),
      "色调 · " + card.tone,
      ...notesOnCard(card).map(text => "现场建议 · " + text),
      card.frame !== "空镜" && card.referenceReason,
    ])
      if (text) block(text, "24px sans-serif", 36, "#20392f");
    if (withPhoto) block(
      usePortrait
        ? "人像摄影 " + portrait.author + " · " + portrait.license
        : "地标实景 " + s.credit + " · " + s.license + " · Wikimedia Commons",
      "18px sans-serif",
      29,
      "#536459",
    );
    if (withPhoto && usePortrait) block(portrait.scope, "18px sans-serif", 29, "#536459");
    block(`看山照相馆 / ${s.city}特辑`, "bold 20px sans-serif", 30, "#526759");
    c.width = w;
    c.height = pad + photoH + 28 + lines.reduce((n, l) => n + l.step, 0) + pad;
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, w, c.height);
    if (withPhoto) g.drawImage(p, pad, pad, w - 2 * pad, photoH);
    else {
      g.fillStyle = "#d74c2c";
      g.fillRect(pad, pad, 70, 5);
    }
    let y = pad + photoH + 24;
    g.textBaseline = "top";
    for (const item of lines) {
      g.font = item.font;
      g.fillStyle = item.color;
      g.fillText(item.line, pad, y);
      y += item.step;
    }
    const a = document.createElement("a");
    a.download = "看山拍立得-" + s.name + ".png";
    a.href = c.toDataURL("image/png");
    if (matchMedia("(pointer: coarse)").matches && button) {
      $("exportedCard")?.remove();
      const preview = document.createElement("figure");
      preview.id = "exportedCard";
      preview.innerHTML = `<figcaption>长按下图保存到手机，也可以下载 PNG。</figcaption>`;
      const image = new Image();
      image.alt = s.name + "拍摄任务卡，可长按保存";
      image.src = a.href;
      a.textContent = "下载这张拍立得";
      preview.append(image, a);
      button.closest(".actions").after(preview);
      preview.scrollIntoView({block:"start"});
    } else a.click();
  } catch {
    notify("卡片图片生成失败，可以在「我的相册」重新打开这张拍立得。");
  } finally {
    clearTimeout(timer);
    if (button) { button.disabled = false; button.textContent = "保存卡片"; }
  }
}
const streetRequests = new Map();
function loadStreetMap(spot) {
  const canvas = $("street");
  drawMap(spot);
  if (window.STREETS?.[spot.id]) return;
  if (!streetRequests.has(spot.id)) {
    const request = fetch(`assets/streets/${encodeURIComponent(spot.id)}.json`, {signal:AbortSignal.timeout(8000)})
      .then(response => {
        if (!response.ok) throw Error("Street file unavailable");
        return response.json();
      }).then(lines => {
        (window.STREETS ||= {})[spot.id] = lines;
        return true;
      }).catch(() => false).finally(() => streetRequests.delete(spot.id));
    streetRequests.set(spot.id, request);
  }
  streetRequests.get(spot.id).then(loaded => {
    if (loaded && canvas === $("street")) drawMap(spot);
  });
}
function map(s, card = null, recipe = null) {
  pet?.react("spot", {name:s.name,city:s.city});
  const [lng, lat] = [s.lng, s.lat];
  show(
    "机位地图 / FIELD MAP",
    `<h2>${esc(s.name)}</h2><p class="sub">${esc(s.area)} · ${esc(s.scene)}</p>
 ${card || recipe ? "" : `<div class="chips" id="pins">${citySpots(s.city).map((p) => `<button class="chip ${p.id === s.id ? "pick" : ""}" data-pin="${p.id}">${esc(p.name)}</button>`).join("")}</div>`}
 ${actions(`<a class="plain" href="https://uri.amap.com/marker?position=${lng},${lat}&name=${encodeURIComponent(s.name)}&coordinate=wgs84&callnative=0" target="_blank" rel="noopener">在高德查看位置 ↗</a>`, btn("nextMap", recipe ? "回看这张返图" : card ? "我到啦，陪我拍" : "用这个机位扭蛋", "primary"), card ? btn("cardBack", "回看拍立得") : "")}
 ${recipe ? pairs([["返图拍法", recipe.item.task.angle], ["动作", recipe.item.task.action], ["现场留言", recipe.item.note]].filter(([,value]) => value)) : ""}
 <div class="mapview"><canvas id="street" aria-label="当前景点附近的街区图"></canvas><small id="mapCaption"></small></div>
 ${card?.frame === "空镜" ? "" : '<div id="mapPortrait"></div>'}
 <details class="pose-guide" open><summary>${s.study?.anchors?.length ? "认地标 · 全景与局部" : "认地标 · 现场实景"}</summary><canvas id="poseDemo" aria-label="机位实拍参考"></canvas><small class="credit">摄影 ${esc(s.credit)} · ${link(s.licenseUrl, s.license)}</small></details>${pairs(
   recipe ? [] : [
     ...(card?.frame === "空镜" ? [] : [["站位", card?.pose || s.stand]]),
     ["怎么拍", card?.angle || s.angle],
   ],
 )}<small class="credit">${s.landmark ? "景点导航坐标" : "参考摄影坐标"} ${lat.toFixed(5)}, ${lng.toFixed(5)} · ${link(s.source, "地标原图")}</small>`,
  );
  if ($("mapPortrait")) showPortrait($("mapPortrait"), s, { card });
  loadStreetMap(s);
  window.poseOverlay($("poseDemo"), s);
  if ($("pins"))
    $("pins").onclick = (e) => {
      if (e.target.dataset.pin) map(findSpot(e.target.dataset.pin));
    };
  $("nextMap").onclick = recipe ? recipe.back : () => (card ? coach(card) : brief(s));
  if (card) $("cardBack").onclick = () => result(card);
}
function drawMap(s) {
  const c = $("street"),
    w = c.clientWidth || 480,
    h = 220,
    scale = window.devicePixelRatio || 1;
  c.width = w * scale;
  c.height = h * scale;
  const g = c.getContext("2d");
  g.scale(scale, scale);
  const lines = window.STREETS?.[s.id] || [],
    k = Math.max(w / 630, h / 340);
  const xy = (p) => [
    w / 2 + (p[0] - s.lng) * 111320 * Math.cos(s.lat * Math.PI / 180) * k,
    h / 2 - (p[1] - s.lat) * 111320 * k,
  ];
  g.fillStyle = "#dfe9d6";
  g.fillRect(0, 0, w, h);
  for (const l of lines) {
    g.beginPath();
    l.points.forEach((p, i) => {
      const [x, y] = xy(p);
      if (!i) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.lineWidth = l.kind === "water" ? 8 : 4;
    g.lineCap = "round";
    g.strokeStyle = l.kind === "water" ? "#9bc9cd" : "#fffdf1";
    g.stroke();
  }
  const labels = new Set();
  g.font = "11px sans-serif";
  g.fillStyle = "#617564";
  let last = [];
  for (const l of lines.filter((v) => v.name && v.kind !== "water")) {
    const [x, y] = xy(l.points[Math.floor(l.points.length / 2)]);
    if (
      x < 8 ||
      x > w - 55 ||
      y < 14 ||
      y > h - 22 ||
      (Math.abs(x - w / 2) < 60 && Math.abs(y - h / 2) < 29) ||
      labels.has(l.name) ||
      last.some(([a, b]) => Math.abs(a - x) < 65 && Math.abs(b - y) < 18)
    )
      continue;
    labels.add(l.name);
    last.push([x, y]);
    g.fillText(l.name, x, y);
  }
  const bearing = { shamian: 47, huacheng: 150 }[s.id];
  if (bearing !== undefined) {
    const heading = (bearing * Math.PI) / 180 - Math.PI / 2;
    g.fillStyle = "#e8874744";
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.arc(w / 2, h / 2, 48, heading - 0.37, heading + 0.37);
    g.closePath();
    g.fill();
    g.strokeStyle = "#9b5d36";
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.lineTo(w / 2 + Math.cos(heading) * 53, h / 2 + Math.sin(heading) * 53);
    g.stroke();
    g.setLineDash([]);
  }
  g.fillStyle = "#d64c2d";
  g.beginPath();
  g.arc(w / 2, h / 2, 9, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "white";
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = "#193c31";
  g.font = "bold 14px sans-serif";
  g.fillText(s.landmark ? "景点导航点" : "参考相机位置", w / 2 + 16, h / 2 + 4);
  g.fillText("↑ 北", 14, 23);
  $("mapCaption").innerHTML = lines.length
    ? `${link("https://www.openstreetmap.org/copyright", "© OSM")} · ${link("https://openfreemap.org", "OpenFreeMap")} · ${link("https://openmaptiles.org", "OpenMapTiles")}${bearing !== undefined ? " · 扇形为参考朝向" : ""}`
    : "机位坐标示意 · 打开高德查看街道";
}
const sessions = new Map();
function fieldSteps(card, spot) {
  const landscape = card.frame === "空镜";
  const hands = card.frame === "手部特写";
  const handheld = card.handheld ?? (card.partyMode !== "friend" && window.SHOOTING.cameraSetup(card.wish) === "handheld");
  if (handheld && !landscape && !hands) {
    const landmark = spot.landmark || {huacheng: "广州塔", cathedral: "双塔", shamian: "尖拱窗"}[spot.id] || spot.name;
    const guide = window.SHOOTING.handheldGuide(landmark, {...card, prop: window.SHOOTING.subjectWish(card.wish || "").prop, full: /全身/.test(window.SHOOTING.positive(card.wish))});
    return [["站位", guide.position], ["取景", guide.angle], ["快门", guide.action]];
  }
  const start = card.position || (landscape
    ? `在${spot.name}的公共步行区停稳，找一处视线能越过前景的位置。`
    : window.SHOOT_VARIANTS?.[spot.id]?.find(shot => shot.id === card.variantId)?.base ||
      (card.seat || card.back || hands ? card.pose?.split(/[。！？]/u)[0] : spot.stand) || spot.stand);
  const camera = card.angle || spot.angle;
  const shutter = card.solo && !landscape && !hands
    ? "把手机架稳，开启十秒倒计时。" + (card.action || (card.back ? "面向地标，等快门拍下背影。" : "回到标记好的位置，肩膀放松。"))
    : card.action || (card.night ? "稳住手机，点一下地标有纹理的亮部，等画面稳定再按快门。" : "点按地标对焦，确认画面边缘后按快门。");
  return [["站位", start], ["取景", camera], ["快门", shutter]];
}

function coach(card) {
  trackTicket(card, "coach");
  const s = findSpot(card.spot);
  let memory = sessions.get(card.id);
  if (!memory) {
    memory = {
      flags: new Set(
        [
          card.solo ? "solo" : "",
          card.back ? "back" : "",
          card.seat ? "seat" : "",
        ].filter(Boolean),
      ),
      last: "",
      question: "",
    };
    sessions.set(card.id, memory);
  }
  const steps = fieldSteps(card, s);
  const reference = coverFor(s, card);
  const referenceShot = window.getPortrait(s, card);
  const referenceLabel = reference.label === "人像参考" ? "人像样片" : "地标实景";
  const subject = card.frame === "空镜" ? "landscape" : card.frame === "手部特写" ? "hands" : card.back ? "back" : "person";
  const posingPrompt = {person:"我有点僵", back:"背影怎么摆", hands:"手怎么放", landscape:"怎么取景"}[subject];
  const prompts = ["人太多", posingPrompt, "突然下雨", ...(subject === "person" || subject === "back" ? ["只有我一个人"] : []), "光线太暗"];
  const run = show(
    "现场陪拍 / WITH KANSHAN",
    `<h2>在${esc(s.name)}，陪你拍</h2>
<section class="field-guide" aria-label="这张卡的现场拍法"><div class="field-mark"><strong>现场拍法</strong><span>${esc(card.variantLabel || card.frame || s.name)}</span></div>
<div class="field-steps" role="group" aria-label="切换拍摄步骤">${steps.map(([label], i) => `<button type="button" data-field-step="${i}" aria-controls="fieldTip">${label}</button>`).join("")}</div><p id="fieldTip" aria-live="polite"></p></section>
${card.frame === "空镜" ? "" : `<details id="poseOnSite"><summary>${referenceShot ? "拍摄时对照人像样片" : "对照现场地标"}</summary><div id="livePortrait"></div></details>`}<details id="trialPanel" open><summary>给看山看一张试拍</summary>${photoPicker("trialFile", "你的试拍", "environment")}
<div id="trialCompare" class="trial-compare" hidden>
  <div class="trial-tools" role="group" aria-label="切换对照照片"><button type="button" id="trialOwn" aria-pressed="true">我的试拍</button><button type="button" id="trialSource" aria-pressed="false">${referenceLabel}</button><button type="button" id="trialGrid" aria-pressed="false" aria-label="九宫格">九宫格</button></div>
  <div class="trial-mat"><div class="trial-negative"><img id="trialPreview" hidden alt="刚刚选择的试拍"><img id="trialReference" hidden alt="${esc(reference.alt)}"><span id="trialLines" hidden aria-hidden="true"></span></div></div>
  <div id="trialCredit" class="trial-credit" hidden>${reference.label === "人像参考" ? `<small>${esc(referenceShot?.scope || "")}</small>` : ""}${reference.credit}</div>
</div><div id="trialRead" role="status"></div><button id="useTrial" type="button" class="plain wide" hidden>用我的试拍贴返图</button></details>
 <div id="reply" aria-live="polite">${memory.question ? `<p class="hint">你说「${esc(memory.question)}」</p>` + buddy(memory.last,"walk") : ""}</div>
 <button type="button" class="chip" id="keepFieldNote" hidden>把这条建议记到拍立得</button>
 <label for="question">现在卡在哪一步？</label><div id="prompts" class="chips">${prompts.map((q) => `<button class="chip">${q}</button>`).join("")}</div>
 <form id="talk"><input id="question" maxlength="120" placeholder="例如：雨停了，可是人还是很多"><button class="plain wide">请看山出个主意</button></form>
 ${actions(btn("post", "拍好了，贴返图", "primary"), btn("revisit", "回看任务卡"))}`,
  );
  function selectStep(index, animate = false) {
    memory.step = index;
    for (const button of $("content").querySelectorAll("[data-field-step]")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.fieldStep) === index));
    }
    const note = $("fieldTip");
    note.textContent = steps[index][1];
    if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      note.animate([{opacity:0.4, transform:"translateY(4px)"}, {opacity:1, transform:"translateY(0)"}], {duration:160});
  }
  for (const button of $("content").querySelectorAll("[data-field-step]")) {
    button.onclick = () => selectStep(Number(button.dataset.fieldStep), true);
  }
  selectStep(memory.step || 0);
  if ($("poseOnSite") && !window.getPortrait(s,card))
    $("poseOnSite").querySelector("summary").textContent = "拍摄时对照机位实景";
  if ($("poseOnSite"))
    $("poseOnSite").addEventListener("toggle", () => {
      if ($("poseOnSite")?.open && !$("livePortrait").childElementCount)
        showPortrait($("livePortrait"), s, { compact: true, card });
    });
  function updateNoteButton() {
    const button = $("keepFieldNote");
    button.hidden = !memory.last;
    button.disabled = notesOnCard(card).includes(memory.last);
    button.textContent = button.disabled ? "这条建议已记到拍立得" : "把这条建议记到拍立得";
  }
  updateNoteButton();
  $("keepFieldNote").onclick = () => {
    if (!memory.last) return;
    const cards = load("cards");
    const saved = cards.find(item => item.id === card.id);
    card.fieldNotes = [...new Set([...notesOnCard(saved), ...notesOnCard(card), memory.last])];
    let persisted = false;
    if (saved) {
      saved.fieldNotes = card.fieldNotes;
      try { save("cards", cards); persisted = true; } catch {}
    }
    updateNoteButton();
    notify(persisted ? "已记到这张拍立得，相册里也能看到。" : "已记到本次拍立得，可保存为图片带走。");
  };
  function answer(q) {
    memory.last = window.SHOOTING.interpretTurn(q, memory.flags, {
      ...card,
      angle: card.angle || s.angle,
    });
    memory.question = q;
    $("reply").innerHTML =
      `<p class="hint">你说「${esc(q)}」</p>` +
      buddy(memory.last) +
      `<small class="credit">摄影延伸阅读 · ${link("https://zhuanlan.zhihu.com/p/528308930", "知乎《手机人像拍摄指南》")}</small>`;
    $("question").value = "";
    ticketJourney.question = "";
    updateNoteButton();
  }
  $("prompts").onclick = (e) => {
    if (e.target.tagName === "BUTTON") answer(e.target.textContent);
  };
  $("talk").onsubmit = (e) => {
    e.preventDefault();
    if ($("question").value.trim()) answer($("question").value.trim());
  };
  let version = 0;
  const draft = ticketJourney;
  $("question").value = draft.question || "";
  $("question").oninput = () => { draft.question = $("question").value; };
  let trialPhoto = draft.trialPhoto || "";
  function reviewPhoto(useReference) {
    draft.compareReference = useReference;
    $("trialOwn").setAttribute("aria-pressed", String(!useReference));
    $("trialSource").setAttribute("aria-pressed", String(useReference));
    $("trialPreview").hidden = useReference;
    $("trialReference").hidden = $("trialCredit").hidden = !useReference;
    if (useReference && !$("trialReference").hasAttribute("src")) $("trialReference").src = reference.src;
  }
  function showGrid(on) {
    draft.trialGrid = on;
    $("trialGrid").setAttribute("aria-pressed", String(on));
    $("trialLines").hidden = !on;
  }
  $("trialOwn").onclick = () => reviewPhoto(false);
  $("trialSource").onclick = () => reviewPhoto(true);
  $("trialReference").onerror = () => {
    if (tick !== run) return;
    reviewPhoto(false);
    $("trialSource").disabled = true;
    notify("参考照片暂时无法加载，可继续查看试拍。");
  };
  $("trialGrid").onclick = () => showGrid(!draft.trialGrid);
  showGrid(Boolean(draft.trialGrid));
  if (trialPhoto) {
    $("trialPreview").src = trialPhoto;
    $("trialCompare").hidden = $("useTrial").hidden = false;
    reviewPhoto(Boolean(draft.compareReference));
    $("trialRead").innerHTML = draft.trialReading || "";
  }
  bindPhotoPicker("trialFile", async (f) => {
    const v = ++version;
    $("trialRead").textContent = "正在本机检查试拍…";
    $("useTrial").disabled = true;
    $("post").disabled = true;
    try {
      const canvas = await photoCanvas(f, 840);
      if (tick !== run || version !== v) return;
      trialPhoto = draft.trialPhoto = encodePrint(canvas);
      draft.trialReading = "";
      $("trialPreview").src = trialPhoto;
      $("trialCompare").hidden = false;
      reviewPhoto(false);
      $("useTrial").hidden = false;
      $("useTrial").disabled = false;
      $("post").disabled = false;
      const face =
        subject === "person"
          ? await readyVision()
              .then(() =>
                faceapi.detectSingleFace(
                  canvas,
                  new faceapi.TinyFaceDetectorOptions({
                    inputSize: 320,
                    scoreThreshold: 0.4,
                  }),
                ),
              )
              .catch(() => null)
          : null;
      if (tick !== run || version !== v) return;
      const [finding, advice] = window.photographReading(
        canvas,
        face?.box,
        card.night,
        subject,
      );
      memory.last = advice;
      memory.question = "";
      $("reply").innerHTML = "";
      updateNoteButton();
      $("trialRead").innerHTML =
        `<h3>${esc(finding)}</h3>${buddy(advice)}`;
      draft.trialReading = $("trialRead").innerHTML;
    } catch (error) {
      if (tick === run && version === v) {
        $("trialRead").textContent =
          error instanceof PhotoReadError
            ? error.message + (trialPhoto ? "已保留预览中的试拍。" : "")
            : "设备未能完成试拍分析，可以重新选照片或直接描述现场。";
        $("useTrial").disabled = !trialPhoto;
        $("post").disabled = false;
      }
    }
  });
  $("useTrial").onclick = $("post").onclick = () => post(card, trialPhoto);
  $("revisit").onclick = () => history.back();
}
function conditionsFor(card, includeHeight) {
  const match = {};
  if (["solo", "friend"].includes(card.partyMode)) match.party = card.partyMode;
  if (typeof card.night === "boolean") match.light = card.night ? "night" : "day";
  if (["晴天", "阴天", "雨天"].includes(card.sky)) match.sky = card.sky;
  if (includeHeight && Number.isFinite(card.height))
    match.heightBand = Math.floor(card.height / 5) * 5;
  return match;
}
async function showCommunityExample(section, card) {
  const query = new URLSearchParams({spot:card.spot, similar:"1", ...conditionsFor(card, true)});
  section.innerHTML = `${ticketExample(card.spot)}<h3>同机位的用户实拍</h3><p class="hint" role="status">正在找拍摄条件相近的公开返图…</p>`;
  try {
    const response = await fetch("/api/posts?" + query, {signal:AbortSignal.timeout(6500)});
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error();
    if (!section.isConnected) return;
    const item = rows[0];
    const hint = section.querySelector(".hint");
    if (item) {
      hint.textContent = item.matchReasons.join(" · ");
      const figure = document.createElement("figure");
      figure.className = "reader-photo";
      figure.innerHTML = `${img(item.image,"用户主动公开的现场返图")}<figcaption>${esc(item.note || "拍摄者的现场返图")}</figcaption>`;
      section.append(figure);
      if (item.task?.angle) {
        const button = document.createElement("button");
        button.className = "chip";
        button.textContent = "看这张的机位和拍法";
        button.onclick = () => displayRecipe(item, card);
        section.append(button);
      }
    } else {
      hint.textContent = "这个机位还没有符合你当前条件的公开返图。";
    }
  } catch {
    if (!section.isConnected) return;
    section.querySelector(".hint").textContent = "暂时无法读取返图广场。";
  }
}
function post(card, initialPhoto = "") {
  const band = conditionsFor(card, true).heightBand;
  const independent = !card.id;
  const run = show(
    "拍后返图 / CONTACT PRINT",
    `<h2>把这一刻贴回来</h2><p class="sub">把你的照片和「${esc(findSpot(card.spot).name)}」任务卡并排收藏。</p><form id="upload">${photoPicker("picture", "你的实拍", "environment")}<img id="previewPhoto" class="preview" hidden alt="返图预览"><label for="note">给下一个来拍的人留句话</label><textarea id="note" maxlength="160" placeholder="比如：站在树荫边上，光刚好落在肩上。"></textarea><label class="inline"><input type="checkbox" id="share"> 公开到返图广场，并允许作为同机位参考展示在其他人的拍立得上</label><small class="hint" id="postStatus" role="status">默认只保存在本机相册。</small><button class="primary wide" id="send">保存返图</button></form>`,
  );
  if (independent) {
    $("content").querySelector(".sub").textContent = `在${findSpot(card.spot).name}拍的照片。`;
    const fields = document.createElement("details");
    fields.innerHTML = `<summary>补充拍摄条件（选填）</summary><label for="actualParty">掌镜方式</label><select id="actualParty"><option value="">未填写</option><option value="solo">独自拍摄</option><option value="friend">有人帮拍</option></select><label for="actualLight">拍摄时段</label><select id="actualLight"><option value="">未填写</option><option value="day">白天</option><option value="night">夜间</option></select><label for="actualBand">公开身高区间</label><select id="actualBand"><option value="">不公开</option>${Array.from({length:35}, (_,i) => 80 + i * 5).map(n => `<option value="${n}">${n}–${n + 4} cm</option>`).join("")}</select>`;
    $("note").after(fields);
    fields.querySelector("summary").insertAdjacentHTML("afterend", `<label for="actualAngle">机位和拍法</label><textarea id="actualAngle" maxlength="200" placeholder="例如：站在步道栏杆内侧，用 1× 留出塔尖，等同伴回头时拍。"></textarea><label for="actualSky">当时天气</label><select id="actualSky"><option value="">未填写</option><option>晴天</option><option>阴天</option><option>雨天</option></select>`);
  }
  const permissions = document.createElement("div");
  permissions.id = "shareDetails";
  permissions.hidden = true;
  permissions.innerHTML = `<small class="hint">公开内容包括照片、留言、地点、动作和拍摄条件，可在本机相册撤回。</small>${band !== undefined ? `<label class="inline"><input type="checkbox" id="shareBand"> 附上我的身高区间（${band}–${band + 4} cm），供相近身高的人参考</label>` : ""}`;
  $("postStatus").before(permissions);
  $("note").placeholder = "现场做了什么调整？比如：中轴人多，我在步道边改拍了半身。";
  let image = initialPhoto,
    version = 0;
  if (image) {
    $("previewPhoto").src = image;
    $("previewPhoto").hidden = false;
    $("postStatus").textContent = "已带入刚才的试拍，可以直接收藏或更换照片。";
  }
  $("send").disabled = !image;
  bindPhotoPicker("picture", async (f) => {
    const n = ++version;
    $("send").disabled = true;
    $("postStatus").textContent = "正在准备照片…";
    try {
      const cv = await photoCanvas(f, 840);
      if (run !== tick || n !== version) return;
      image = encodePrint(cv);
      $("previewPhoto").src = image;
      $("previewPhoto").hidden = false;
      $("postStatus").textContent = "照片已就绪。";
    } catch (error) {
      if (run === tick && n === version)
        $("postStatus").textContent =
          (error instanceof PhotoReadError
            ? error.message
            : "无法读取，请重新拍摄或选择照片。") +
          (image ? "已保留预览中的照片。" : "");
    } finally {
      if (run === tick && n === version) $("send").disabled = !image;
    }
  });
  $("share").onchange = () => {
    permissions.hidden = !$("share").checked;
    $("send").textContent = $("share").checked
      ? "发布到广场并收藏"
      : "保存返图";
  };
  let uploaded = false;
  const id = photoId(),
    editKey = photoId(),
    created = new Date().toISOString();
  $("upload").onsubmit = async (e) => {
    e.preventDefault();
    if (!image) {
      $("postStatus").textContent = "请先选一张可以预览的实拍。";
      return;
    }
    const send = $("send");
    send.disabled = true;
    const item = {
      task: independent ? undefined : {
        timing: card.timing,
        tone: card.tone,
        frame: card.frame || "环境人像",
        angle: card.angle || findSpot(card.spot).angle,
        action: card.action || "",
        variantLabel: card.variantLabel || "",
        variantId: card.variantId || "",
      },
      match: conditionsFor(card, $("shareBand")?.checked && $("share").checked),
      id,
      spot: card.spot,
      note: $("note").value.trim(),
      image,
      date: created,
      cardId: card.id,
    };
    const share = $("share").checked;
    if (independent) {
      const angle = $("actualAngle").value.trim();
      if (angle) item.task = { angle };
      if ($("actualSky").value) item.match.sky = $("actualSky").value;
      if ($("actualParty").value) item.match.party = $("actualParty").value;
      if ($("actualLight").value) item.match.light = $("actualLight").value;
      if ($("actualBand").value) item.match.heightBand = Number($("actualBand").value);
    }
    if (share || uploaded) {
      item.editKey = editKey;
      item.shareState = uploaded ? "published" : "pending";
    }
    const remember = () => window.printAlbum.keep(item);
    try {
      try {
        await remember();
      } catch {
        throw Error(
          "本机相册空间不足，照片仍在预览里。先保存原图或移除旧返图，之后可以再试。",
        );
      }
      if (share && !uploaded) {
        const { id, spot, note, image, date, task, match } = item;
        try {
          await publishPrint({ id, spot, note, image, date, task, match, editKey });
          uploaded = true;
          item.shareState = "published";
          await remember();
        } catch {
          if (run !== tick) return;
          show(
            "我的相册",
            `<h2>返图已存入本机</h2><p>广场尚未确认发布结果。你可以打开相册查看这张返图，或撤回这次发布。</p>${btn("toAlbum", "打开我的相册", "dark wide")}`,
          );
          $("toAlbum").onclick = () => dismissSheet(() => { location.hash = "album"; album(); });
          return;
        }
      }
      if (run !== tick) return;
      show(
        "幸运信封 / LETTER FROM KANSHAN",
        `<h2>收件人，今天出门的你</h2>${buddy(`你真的去了${findSpot(card.spot).name}。下次再为去哪儿犹豫，看看这张你自己拍的照片。`, "play")}<p>返图已收藏，幸运值 +1。${uploaded ? "这张照片也贴进了返图广场。" : ""}</p>${btn("toAlbum", "收好来信，打开相册", "dark wide")}`,
      );
      $("toAlbum").onclick = () => dismissSheet(() => { location.hash = "album"; album(); });
    } catch (err) {
      if (run === tick) {
        $("postStatus").textContent = err.message || "保存失败，请重试。";
        send.disabled = false;
      }
    }
  };
}
async function publishPrint({ id, spot, note, image, date, task, match, editKey }) {
  const r = await fetch("/api/posts", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Kanshan-Edit": editKey },
    body: JSON.stringify({ id, spot, note, image, date, task, match }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok || (await r.json()).id !== id) throw Error("未收到广场确认");
}
async function sameSpot(card) {
  const s = findSpot(card.spot);
  const run = show(
    "同一个机位 / CONTACT SHEET",
    `<h2>${esc(s.name)}的返图</h2>${ticketExample(card.spot)}<h3>用户实拍</h3><div class="reference-switch" role="group" aria-label="选择返图"><button id="nearSimilar" aria-pressed="true">和我条件相近</button><button id="nearLatest" aria-pressed="false">地点最新</button></div><div id="nearFeed" aria-live="polite">正在读取…</div>${card.frame === "空镜" ? "" : '<details><summary>查看摄影者样片</summary><div id="nearPortrait"></div></details>'}<h3>辨认地标</h3><canvas class="demo-pose" id="pairPose" aria-label="机位实拍参考"></canvas>${credit(s)}${actions(btn("goCoach", "我到啦，陪我拍", "dark"), btn("goResult", "回到拍立得"))}`,
  );
  if ($("nearPortrait")) {
    if (!window.getPortrait(s,card)) $("nearPortrait").parentElement.querySelector("summary").textContent = "查看机位实景";
    showPortrait($("nearPortrait"), s, { compact: true, card });
  }
  window.poseOverlay($("pairPose"), s);
  $("goResult").onclick = () => result(card);
  $("goCoach").onclick = () => coach(card);
  let version = 0;
  async function fetchRows(similar) {
    const seq = ++version;
    const query = new URLSearchParams({ spot: s.id });
    if (similar) {
      query.set("similar", "1");
      for (const [name, value] of Object.entries(conditionsFor(card, true))) query.set(name, value);
    }
    $("nearSimilar").setAttribute("aria-pressed", String(similar));
    $("nearLatest").setAttribute("aria-pressed", String(!similar));
    $("nearFeed").textContent = "正在读取…";
    try {
      const response = await fetch("/api/posts?" + query, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw Error();
      const rows = await response.json();
      if (tick !== run || seq !== version) return;
      $("nearFeed").innerHTML = rows.length ? publicPrints(rows) :
        `<p class="sub">${similar ? "这里还没有符合你拍摄条件的返图。可以查看地点最新，或先看摄影者样片。" : "这里还没有公开返图。拍完后，可以留下第一张。"}</p>`;
      $("nearFeed").onclick = e => openRecipe(e, rows, card);
    } catch {
      if (tick === run && seq === version) $("nearFeed").textContent = "暂时连不上广场。点上方选项可重新加载。";
    }
  }
  $("nearSimilar").onclick = () => fetchRows(true);
  $("nearLatest").onclick = () => fetchRows(false);
  await fetchRows(true);
}
function pair(item) {
  const s = findSpot(item.spot);
  const cover = coverFor(s, {
    frame: item.task?.frame?.startsWith("空镜") ? "空镜" : "",
    night: /夜|亮灯/.test(item.task?.timing || ""),
    seat: /坐姿/.test(item.task?.frame || ""),
  });
  return `<div class="feedcard"><h3>${esc(item.task?.variantLabel || s.name)}</h3>${item.matchReasons?.length ? `<p class="match-reason">${esc(item.matchReasons.join(" · "))}</p>` : ""}<div class="pair"><figure>${img(cover.src, cover.alt)}<figcaption>${esc(cover.label)} · ${esc(s.name)}</figcaption></figure><figure>${img(item.image, "拍摄者返图")}<figcaption>现场返图</figcaption></figure></div><p>${esc(item.note || "在这里，拍下了今天。")}</p>${
    item.task
      ? pairs([
          ["时段", item.task.timing],
          ["取景", item.task.frame],
          ...(item.task.angle ? [["构图", item.task.angle]] : []),
          ...(item.task.action ? [["动作", item.task.action]] : []),
          ["色调", item.task.tone],
        ].filter(([, value]) => value))
      : ""
  }${cover.credit}</div>`;
}
function publicPrints(items) {
  return items.map((item, i) => pair(item) +
    (item.task?.angle ? `<button type="button" class="plain" data-recipe="${i}">照这张的拍法试试</button>` : "")
  ).join("");
}
function openRecipe(event, rows, previousCard) {
  const button = event.target.closest("[data-recipe]");
  if (!button) return;
  const item = rows[Number(button.dataset.recipe)];
  displayRecipe(item, previousCard);
}
function displayRecipe(item, previousCard) {
  const task = item?.task;
  if (!task) return;
  show("返图拍法", `<h2>${esc(task.variantLabel || findSpot(item.spot).name)}</h2>
    <img class="preview" alt="发布者的现场实拍" src="${esc(item.image)}">
    ${pairs([["取景", task.angle], ["动作", task.action], ["时段", task.timing], ["现场留言", item.note]].filter(([,v]) => v))}
    ${actions(btn("recipeMap", "打开地点地图", "primary"), btn("recipeBack", "返回返图"))}`);
  $("recipeMap").onclick = () => map(findSpot(item.spot), null, { item, back: () => displayRecipe(item, previousCard) });
  $("recipeBack").onclick = () => previousCard ? sameSpot(previousCard) : dismissSheet();
}
async function album() {
  const cards = load("cards");
  let prints = [];
  let archiveMessage = "";
  try {
    prints = await window.printAlbum.all();
  } catch {
    prints = load("prints");
    archiveMessage = "此浏览器暂时无法打开照片库。";
  }

  $("myFeed").innerHTML =
    `${archiveMessage ? `<p class="hint">${esc(archiveMessage)}</p>` : ""}<h3>我的拍立得 · ${cards.length}</h3>${cards.length ? `<div class="maplist">${cards.map((c, i) => `<button data-card="${i}">${esc(findSpot(c.spot).name)} · ${esc(c.wish)}　↗</button>`).join("")}</div>` : '<div class="empty"><p>扭出的第一张拍立得会收在这里。</p><button id="firstCard" class="primary">去扭一颗</button></div>'}<h3>返图与来信 · ${prints.length}</h3>${prints.map((p, i) => pair(p) + `<div class="chips"><button class="chip" data-letter="${i}">拆看山来信</button>${p.shareState ? `<button class="chip" data-withdraw="${i}">${p.shareState === "pending" ? "撤回待确认发布" : "从广场撤回"}</button>` : ""}<button class="chip" data-remove="${i}">移除本机返图</button></div>`).join("")}`;
  for (const button of $("myFeed").querySelectorAll("[data-withdraw]")) {
    const i = Number(button.dataset.withdraw);
    if (prints[i].shareState !== "pending") continue;
    const retry = document.createElement("button");
    retry.className = "chip";
    retry.textContent = "重新发布";
    retry.onclick = async () => {
      retry.disabled = true;
      button.disabled = true;
      try {
        await publishPrint(prints[i]);
        await window.printAlbum.keep({ ...prints[i], shareState: "published" });
        await album();
        notify("已发布到广场。");
      } catch {
        retry.disabled = false;
        button.disabled = false;
        notify("广场还没有确认，本机仍保留这张照片。");
      }
    };
    button.before(retry);
  }
  $("myFeed").onclick = async (e) => {
    const d = e.target.dataset;
    if (d.card !== undefined) result(cards[+d.card]);
    if (e.target.id === "firstCard") brief();
    if (d.letter !== undefined)
      show(
        "看山来信",
        buddy(
          `记得你在${findSpot(prints[+d.letter].spot).name}按快门那天吗？下次见面，再带我看看你眼里的城市。`,
          "play",
        ),
      );
    if (d.withdraw !== undefined) {
      const item = prints[+d.withdraw];
      if (!confirm("从共享广场撤回这张照片？本机收藏会保留。")) return;
      const b = e.target;
      b.disabled = true;
      try {
        const r = await fetch("/api/posts", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "X-Kanshan-Edit": item.editKey,
          },
          body: JSON.stringify({
            id: item.id,
            date: item.date,
            spot: item.spot,
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok || (await r.json()).removed !== true) throw Error();
        delete item.editKey;
        delete item.shareState;
        await window.printAlbum.keep(item);
        await album();
        notify("已从广场撤回，本机收藏仍可查看。");
      } catch {
        notify("撤回暂未成功，请稍后重试。");
        b.disabled = false;
      }
      return;
    }
    if (d.remove !== undefined && prints[+d.remove].shareState) {
      notify("请先从广场撤回，保留这台设备上的撤回凭据。");
      return;
    }
    if (d.remove !== undefined && confirm("从这台设备的相册移除这张返图？")) {
      await window.printAlbum.remove(prints[+d.remove].id);
      album();
    }
  };
}
const wallExamples = {
  cathedral: "站在教堂前步道右侧回头看双塔，请同伴从侧后方拍半身，把两座塔尖和中间的圆窗都留在画面左边。",
  yuexiu: "站在五羊石像围栏外，手搭背包带抬头看最高的羊角，请同伴从侧面退到能拍全鞋尖和羊角的位置。",
  lianhua: "在山顶观景台面朝市民中心，把相机放低到胸前，请同伴从身后拍，让蓝色屋顶从你右肩旁露出来。",
  talent: "在湖边草坡坐下，屈起一条腿把手臂搭在膝上，请同伴从侧后方拍，把湖对岸的春笋大厦留在画面右边。",
  tianshan: "在湖边侧身看向水杉，轻扶围巾或衣领，请同伴把手机举到你胸口的高度，给侧脸前方留出一片水面。",
  northbund: "沿滨江步道向右走，请同伴从侧面拍，在你迈开一步时按快门，把江对岸的东方明珠完整留在前方。",
  jingshan: "在万春亭南侧扶好衣领望向故宫，请同伴从你左肩后方拍，让一层层金色屋脊沿画面左半边排向远处。",
  olympic: "在鸟巢外的广场两脚前后错开，屈肘做起跑姿势，请同伴把手机放到腰部高度，连同两只鞋和身旁的钢架一起拍。",
  huacheng: "人放左侧望向广州塔，摄影者往旁边挪一步，让侧脸和塔身之间留出一线天空。",
  shamian: "侧坐长椅、双手松放在膝上，从斜前方拍，让树荫框住脸、浅色拱廊留在肩后。",
  yongqing: "站在木门边把折扇举到衣领旁，脸朝巷口的光转一点，拍一张半身照。",
  baypark: "沿海边栏杆慢慢走，摄影者从侧面拍下前脚落地的一刻，在行进方向多留一点空间。",
  nantou: "走过砖拱门时从肩头回望，让朋友站在门外，用整圈门洞框住你。",
  octloft: "把滑板立在腿边，侧身望向窗户，摄影者退几步，把砖墙上的树影和鞋尖一起拍全。",
  bund: "背对镜头看向江对岸，一只手轻拢围巾，摄影者从肩后取景，让东方明珠露在肩线旁。",
  wukang: "沿人行道向镜头走，摄影者也站在人行道上，把武康大楼的转角留在你肩后。",
  yuyuan: "站在月洞门内偏右的位置，脸转向侧光，摄影者正对门洞把圆框拍完整。",
  tiantan: "站在画面右侧，放低手里的相机看向祈年殿，让左侧的三层屋檐完整入镜。",
  shichahai: "双手轻搭湖边栏杆望向水面，从侧面取半身，让垂柳从画面上沿自然垂下来。",
  beihai: "面向湖面坐下，摄影者从身后略偏一侧取景，把远处白塔留在肩膀旁的空隙里。",
};
function wallExampleForSpot(spot) {
  const tip = spot && wallExamples[spot.id];
  if (!tip) return "";
  return `<figure class="wall-example"><div><img src="assets/ai-wall/${spot.id}.jpg" alt="${esc(spot.name)}拍摄构图示范" width="440" height="440" loading="lazy" decoding="async"><span>AI 示范图</span></div><figcaption><strong>${esc(spot.name)}</strong><p>${esc(tip)}</p></figcaption></figure>`;
}
function ticketExample(spotId) {
  const figure = wallExampleForSpot(spots.find(s => s.id === spotId));
  return figure ? `<section aria-label="同机位 AI 拍法示范"><h3>同机位 AI 拍法示范</h3>${figure}</section>` : "";
}
function wallExamplesForCity() {
  const places = citySpots();
  const cards = Object.keys(wallExamples).map(id => wallExampleForSpot(places.find(s => s.id === id))).join("");
  return `<section aria-label="AI 拍摄示范"><h2>看山拍法示范</h2><div class="wall-examples">${cards}</div></section>`;
}
async function feed() {
  const target = $("publicFeed");
  target.innerHTML = `<div class="actions">${btn("wallUpload", "贴一张实拍", "primary")}${btn("reloadWall", "刷新广场")}</div><div id="wallRows" aria-live="polite">正在读取用户实拍…</div>${wallExamplesForCity()}<div class="section-head" style="margin-top:28px"><h2>${esc(currentCity)}拍摄手记</h2></div><div class="grid">${citySpots().map((spot,i) => spotTile(spot,i,true)).join("")}</div>`;
  const rows = $("wallRows");
  $("reloadWall").onclick = feed;
  $("wallUpload").onclick = () => {
    show("发布返图", `<h2>这张照片在${esc(currentCity)}哪里拍的？</h2><div class="maplist">${citySpots().map(s => `<button type="button" data-post-spot="${esc(s.id)}">${esc(s.name)}</button>`).join("")}</div>`);
    $("content").querySelectorAll("[data-post-spot]").forEach(button => {
      button.onclick = () => post({ spot: button.dataset.postSpot });
    });
  };
  let data = null;
  try {
    const r = await fetch("/api/posts?city=" + encodeURIComponent(currentCity), { signal: AbortSignal.timeout(6500) });
    if (r.ok) {
      const list = await r.json();
      if (Array.isArray(list)) data = list;
    }
  } catch {}
  if (!rows.isConnected) return;
  rows.innerHTML =
    (data?.length
      ? `<h2>用户实拍</h2>${publicPrints(data)}`
      : `<p class="hint">${data ? `${esc(currentCity)}还没有用户公开实拍。` : "暂时连不上用户实拍广场。"} <button class="textbtn" id="wallBegin">领取拍摄任务 ↗</button></p>`);
  loadVisibleThumbnails(target);
  target.onclick = (e) => {
    if (data) openRecipe(e, data);
    if (e.target.id === "wallBegin") brief();
    const el = e.target.closest("[data-guide]");
    if (el) map(citySpots()[+el.dataset.guide]);
  };
}
$("sources").onclick = () =>
  show(
    "关于 / CREDITS",
    `<h2>每张灵感，都有来处</h2><div class="source-list"><p>开场短片由团队成员制作。刘看山动画来自本届赛事素材包。选择城市可以查看当地机位与摄影来源。</p><h3>机位实景</h3>${spots.map((s) => `<p>${esc(s.name)}</p>${credit(s)}`).join("")}<h3>地图与天气</h3><p>${link("https://www.openstreetmap.org/copyright", "OpenStreetMap 街网 · ODbL")}，导航使用高德地图，天气使用 ${link("https://open-meteo.com/", "Open-Meteo")}。</p><h3>穿搭与陪拍</h3><p>穿搭参考 ${link("https://www.uniqlo.com/tw/zh_TW/stylingbook/stylehint/13069496", "StyleHint 公开搭配")}，拍摄指令为本站编写。机位根据心愿、天气与场景标签匹配，现场对话支持光线、动作、独拍等场景。</p><p>${link("https://github.com/justadudewhohacks/face-api.js", "face-api.js")} 在浏览器内运行神经网络，估计面部关键点。脸型可修正。试拍明暗分析也在本机完成，广场发布由你单独勾选，可在原设备的相册撤回本版发布的返图。</p></div>`,
  );
route();
