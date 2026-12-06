const corpus = {
  crowd: [
    "人山人海 全是游客 背景总有人经过",
    "身后有路人乱入 好拥挤 排队很长",
    "人太多 拍进去很多陌生人 街上很挤",
    "旁边一直有人挡镜头 背景很乱",
  ],
  solo: [
    "没人帮忙 我自己来 没有摄影师",
    "一个人自拍 独自旅行 手机放哪儿",
    "只有我自己 没带朋友 怎么用倒计时",
  ],
  stiff: [
    "肩膀很紧 表情僵硬 手不知道放哪",
    "镜头恐惧 我害羞 好尴尬 不会摆姿势",
    "笑得不自然 看镜头紧张 表情管理 社恐",
    "动作太刻意 站着像木头 手足无措",
  ],
  rain: ["突然下雨 淋湿 地面有积水 雨滴", "带伞 怎么避雨 雨天 雨越下越大"],
  light: [
    "光线太暗 天色黑了 逆光 脸黑 阴影太重",
    "没光 背光 光线不够 灯光 夜里太暗",
  ],
  clothes: ["红外套怎么搭配 穿搭 衣服怎么穿", "衣服选哪个颜色 上衣 裤子 裙子"],
  angle: ["站在哪里 机位 构图 镜头方向", "我该朝哪个方向拍 怎么取景 角度 背景"],
};
function tokens(s) {
  const cs = Array.from(s.replace(/[^\u3400-\u9fffA-Za-z]/g, ""));
  return [...cs, ...cs.slice(1).map((c, i) => cs[i] + c)];
}
const rows = Object.entries(corpus).flatMap(([label, samples]) =>
  samples.map((s) => ({ label, tokens: new Set(tokens(s)) })),
);
const df = {};
for (const r of rows) for (const w of r.tokens) df[w] = (df[w] || 0) + 1;
function intent(q) {
  const query = new Set(tokens(q));
  let best = 0,
    label = "";
  for (const r of rows) {
    let dot = 0,
      a = 0,
      b = 0;
    for (const t of query) {
      const weight =
        Math.log(1 + rows.length / (df[t] || 1)) * (t.length === 2 ? 2.6 : 1);
      a += weight * weight;
      if (r.tokens.has(t)) dot += weight * weight;
    }
    for (const t of r.tokens) {
      const weight =
        Math.log(1 + rows.length / df[t]) * (t.length === 2 ? 2.6 : 1);
      b += weight * weight;
    }
    const score = dot / Math.sqrt(a * b || 1);
    if (score > best) {
      best = score;
      label = r.label;
    }
  }
  return best > 0.095 ? label : "";
}
window.KANSHAN_INTENT = intent;

// Heights and garments below are reported on the linked StyleHint posts.
// Layers and tags are our own retrieval metadata, not measurements reported by the authors.
function example(id, author, height, layers, name, note, tags) {
  return {
    url: "https://www.uniqlo.com/tw/zh_TW/stylingbook/stylehint/" + id,
    author,
    height,
    layers,
    name,
    note,
    tags: tags.split(" "),
  };
}
const outfitReferences = [
  example(
    "10718291",
    "Ryoko",
    150,
    0,
    "短衬衫与高腰牛仔",
    "短款衬衫外搭背心，下装选高腰牛仔裤。",
    "衬衫 牛仔 裤 休闲",
  ),
  example(
    "16766188",
    "Miori",
    150,
    1,
    "黄针织与白T",
    "黄色棉质圆领针织衫里露出一层白色T恤。",
    "针织 T恤 复古",
  ),
  example(
    "4570691",
    "Miori",
    150,
    2,
    "宽松绒面夹克",
    "作者选了较宽松的摇粒绒夹克，保留绒面的厚度。",
    "外套 宽松",
  ),
  example(
    "10503058",
    "Risako",
    155,
    0,
    "T恤加背心",
    "在夏季T恤外加一件背心，页面标注了宽裤搭配。",
    "T恤 背心 裤 宽松",
  ),
  example(
    "12070127",
    "Mai",
    155,
    1,
    "硬挺面料与单色",
    "作者选有挺度的单品，并建议用单色系组合。",
    "简约 建筑 黑白",
  ),
  example(
    "13364741",
    "Kumi",
    160,
    0,
    "无袖棉针织",
    "圆领无袖棉针织搭配适合凉鞋的较短下摆，调整腰部松量。",
    "针织 无袖 简约",
  ),
  example(
    "10792104",
    "Yu_Chiang",
    160,
    1,
    "短外套与百褶裤裙",
    "印花T恤外加短夹克，搭配百褶裤裙。",
    "裙 外套 T恤 甜美",
  ),
  example(
    "16771940",
    "Chu Chun",
    160,
    2,
    "灯芯绒背心与牛仔裤",
    "用保暖内搭和罗纹亨利领上衣叠穿，搭配茧型牛仔裤。",
    "复古 牛仔 裤 宽松",
  ),
  example(
    "16761937",
    "Miki",
    164,
    2,
    "浅蓝绒面与灰色",
    "浅蓝绒面上衣和灰色单品形成柔和的冬季配色。",
    "浅色 休闲",
  ),
  example(
    "12328812",
    "Yoshihiko",
    165,
    1,
    "衬衫与水洗牛仔",
    "用衬衫、水洗牛仔和上衣扎入裤腰的穿法整理比例。",
    "衬衫 牛仔 裤 复古",
  ),
  example(
    "13069496",
    "Naomi",
    165,
    1,
    "米色与浅蓝",
    "用米色和浅蓝搭出柔和的中性风格。",
    "街头 简约",
  ),
  example(
    "16419885",
    "Wei-Tong",
    170,
    1,
    "开衫与直筒牛仔",
    "开衫内搭衬衫，下装为直筒牛仔裤。",
    "针织 衬衫 牛仔 建筑",
  ),
  example(
    "16753143",
    "Chien Wei Jen",
    170,
    2,
    "抓绒外套与茧型裤",
    "抓绒外套配茧型裤，另以条纹长袖丰富内层。",
    "外套 宽松 街头",
  ),
  example(
    "10084088",
    "Ryota",
    175,
    0,
    "Polo 衫与短裤",
    "作者选择 Polo 衫和短裤，强调上下装的简洁轮廓。",
    "短裤 裤 休闲",
  ),
  example(
    "5180518",
    "Miku",
    175,
    2,
    "条纹针织与单色单品",
    "条纹针织搭配单色单品，让条纹成为视觉重点。",
    "针织 黑白 复古",
  ),
  example(
    "10117955",
    "chiang-chen-hung",
    180,
    0,
    "印花T恤与牛仔工装短裤",
    "薄款印花短袖T恤配牛仔工装短裤，是作者的夏季出游搭配。",
    "T恤 短裤 牛仔 休闲",
  ),
  example(
    "16772326",
    "chiang-chen-hung",
    180,
    1,
    "短夹克与茧型裤",
    "华夫格亨利领上衣外搭短夹克，下装用茧型裤留出余量。",
    "外套 宽松 复古 街头",
  ),
  example(
    "16750202",
    "ming-chiu",
    180,
    1,
    "米色套装与深棕内搭",
    "米色连帽外套与宽裤成套，深棕内搭和乐福鞋收住配色。",
    "外套 裤 宽松 简约",
  ),
  example(
    "16837798",
    "Yuki",
    180,
    2,
    "立领外套与灯芯绒九分裤",
    "蓝色防泼水立领外套，内搭深绿抓绒上衣，配棕色灯芯绒九分裤。",
    "外套 雨 裤 复古",
  ),
  example(
    "13768160",
    "Wei-Han",
    185,
    0,
    "浅色T恤与工装短裤",
    "米色印花T恤与白色T恤叠搭，配棕色工装短裤。",
    "T恤 短裤 裤 休闲",
  ),
  example(
    "16755614",
    "Wei-Han",
    185,
    2,
    "酒红衬衫与深蓝牛仔",
    "用酒红法兰绒衬衫、深蓝抓绒背心和牛仔裤搭出秋冬层次。",
    "衬衫 背心 牛仔 复古",
  ),
  example(
    "7253546",
    "SU-BO-YEN",
    190,
    0,
    "速干背心与防晒外套",
    "无袖速干上衣外搭防晒外套，是作者的户外活动穿法。",
    "无袖 背心 外套 运动",
  ),
];

function optionalNumber(value) {
  if (value == null || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function wearing(profile) {
  const excluded = /不想穿|不要穿|不喜欢穿|不穿|没穿|没有穿|别穿/;
  const stated = (profile.clothes || "")
    .split(/[，。,！!；;\n]/)
    .filter((part) => !excluded.test(part))
    .join("、")
    .trim();
  if (stated) return stated;
  const clauses = String(profile.wish || "").split(/[，。,！!；;\n]/);
  for (const text of clauses) {
    if (excluded.test(text) || /想穿什么|该穿|穿什么/.test(text)) continue;
    const matched = text.match(
      /(?:穿着|穿了|身穿|今天穿|我穿|穿(?=(?:一件|一条|一双|红|橙|黄|绿|蓝|紫|粉|白|黑|灰|棕|卡其|米色)))(.{1,32}?)(?=想拍|去|出门|$)/,
    );
    if (matched)
      return matched[1].replace(/^(?:一件|一条|一套|一双)/, "").trim();
  }
  return "";
}

const garmentKinds = [
  ["裙", /裙|旗袍/],
  ["裤", /裤/],
  ["外套", /外套|夹克|大衣|羽绒|风衣|西装|开衫/],
  ["针织", /针织|毛衣/],
  ["衬衫", /衬衫|衬衣/],
  ["牛仔", /牛仔/],
  ["T恤", /T恤|短袖|短T/i],
  ["运动", /运动|球衣/],
  ["短裤", /短裤/],
  ["休闲", /休闲|散步|随性/],
  ["简约", /简约|极简|干净/],
  ["复古", /复古|胶片|电影/],
  ["街头", /街头|都市/],
  ["无袖", /无袖/],
  ["背心", /背心/],
  ["黑白", /黑白/],
];

const scenePalette = {
  leaf: {top: "暖白棉上衣", bottom: "浅卡其长裤", detail: "让人物从深绿树冠前显出来"},
  brick: {top: "灰蓝衬衫", bottom: "米灰长裤", detail: "让冷色上衣与暖砖墙分开"},
  water: {top: "珊瑚棕上衣", bottom: "米白长裤", detail: "用暖色把人物从蓝灰水面中衬出来"},
  stone: {top: "墨蓝上衣", bottom: "浅灰直筒裤", detail: "借深色上衣保留石建筑前的肩线"},
  garden: {top: "茶青上衣", bottom: "米色长裤", detail: "在明亮园墙或远景前找一段干净轮廓"},
  industrial: {top: "暖赭色上衣", bottom: "深灰工装裤", detail: "把衣物的暖色留在冷灰结构前"},
  shamian: {
    top: "奶油色上衣",
    bottom: "深棕直筒裤",
    detail: "让上身从树影里亮出来",
  },
  cathedral: {
    top: "藏蓝上衣",
    bottom: "浅卡其直筒裤",
    detail: "用深色上身从浅石墙前分出轮廓",
  },
  huacheng: {
    top: "米白上衣",
    bottom: "炭灰直筒裤",
    detail: "让上身和远处的玻璃幕墙分开",
  },
};

// Partial outfits are deliberate: some source posts document only the top.
// Fill the missing piece using the location palette, and call out its origin below.
const documentedPieces = {
  10718291: ["短款衬衫内搭背心", "高腰牛仔裤"],
  16766188: ["淡黄针织衫叠白T", ""],
  4570691: ["摇粒绒夹克", ""],
  12070127: ["", ""],
  10503058: ["T恤叠背心", "宽裤"],
  13364741: ["无袖棉针织衫", ""],
  10792104: ["印花T恤加短夹克", "百褶裤裙"],
  16771940: ["亨利领内搭与灯芯绒背心", "茧型牛仔裤"],
  16761937: ["浅蓝绒面上衣", ""],
  12328812: ["衬衫", "水洗牛仔裤"],
  13069496: ["", ""],
  16419885: ["衬衫外搭针织开衫", "直筒牛仔裤"],
  16753143: ["抓绒外套与条纹长袖", "茧型裤"],
  10084088: ["Polo 衫", "短裤"],
  5180518: ["条纹针织衫", ""],
  10117955: ["印花短袖T恤", "牛仔工装短裤"],
  16772326: ["亨利领上衣与短夹克", "茧型裤"],
  16750202: ["深棕内搭与米色连帽外套", "米色宽裤"],
  16837798: ["蓝色防泼水外套内搭深绿抓绒", "棕色灯芯绒九分裤"],
  13768160: ["浅色印花T恤", "棕色工装短裤"],
  16755614: ["酒红法兰绒衬衫叠深蓝背心", "深蓝牛仔裤"],
  7253546: ["无袖速干上衣", ""],
};
const outfitDirections = {
  男装: {top:"挺括的翻领衬衫", bottom:"有裤线的直筒斜纹裤", hot:"透气的短袖 Polo 衫", cold:"能叠穿的直筒防风外套"},
  女装: {top:"到腰线的短开衫搭素色内搭", bottom:"高腰垂感长裤", hot:"轻薄的短款棉上衣", cold:"保暖打底叠羊毛衫和长款保暖大衣"},
  中性风: {top:"宽肩短夹克搭素色T恤", bottom:"利落的直筒牛仔裤", hot:"落肩棉T恤", cold:"抓绒内层叠箱型保暖外套"},
};
function suggestOutfit(garment, profile, spot, temp, rainy, night, sample, direction) {
  const destination = window.SPOTS?.find(item => item.id === spot);
  const palette = scenePalette[spot] || scenePalette[destination?.palette] || scenePalette.shamian;
  const pieces = sample ? documentedPieces[sample.url.split("/").pop()] : null;
  const freezing = temp !== null && temp <= 5;
  const veryHot = temp !== null && temp >= 33;
  const top = freezing
    ? direction?.cold || "保暖打底、毛衣和防风保暖外套"
    : veryHot
      ? direction?.hot || "透气的浅色短袖"
      : direction && temp !== null && temp >= 26 ? direction.hot
      : direction?.top || pieces?.[0] || (night ? "浅色上衣" : palette.top);
  const bottom = freezing
    ? "可加保暖内层的长裤"
    : veryHot
      ? "轻薄透气的长裤"
      : direction?.bottom || pieces?.[1] || palette.bottom;
  let outfit;
  if (!garment) {
    outfit =
      "选" +
      top +
      "和" +
      bottom +
      "，" +
      (night
        ? profile.hideFace
          ? "借街灯勾出肩线和衣摆轮廓"
          : "侧身借灯光照亮领口和脸颊"
        : spot === "huacheng"
          ? "让身后的天际线留出空隙，避免建筑边缘和衣服轮廓重叠"
          : spot === "cathedral"
            ? "让上衣轮廓落在连续的一段石墙前"
            : palette.detail) +
      "。";
  } else {
    const isDress = /连衣裙|连身裙|旗袍|连体裤|汉服|套装/.test(garment);
    const hasBottom = /裤|裙/.test(garment);
    const hasTop =
      /上衣|衬衫|衬衣|短袖|长袖|T恤|毛衣|针织|卫衣|外套|夹克|西装|大衣|风衣|背心|羽绒|球衣/i.test(
        garment,
      );
    const hasFootwear = /鞋|靴/.test(garment);
    const suggestions = [];
    if (!isDress && !hasTop) suggestions.push(top);
    if (!isDress && !hasBottom) suggestions.push(bottom);
    if (!suggestions.length && !hasFootwear) suggestions.push("一双素色平底鞋");
    outfit =
      "保留" +
      garment +
      (suggestions.length
        ? "，搭" + suggestions.join("、")
        : "，保持现有搭配") +
      "。";
  }
  const wornLayers = garment + " " + (!garment ? top : "");
  const hasOuter = /外套|夹克|大衣|羽绒|开衫/.test(wornLayers);
  const fit = profile.fit || "";
  let cut = "";
  if (fit.includes("宽松")) cut = "保留宽松轮廓，拍摄时手臂与腰侧留一道空隙。";
  if (fit.includes("合身"))
    cut = "选肩线落在肩端的版型，抬手时确认腋下和衣摆都活动自如。";
  const weatherAdvice = [];
  if (freezing) {
    weatherAdvice.push(
      hasOuter
        ? "外套里面叠保暖打底和薄抓绒，等光时扣好；下雨时再带伞或加防雨外层。"
        : /裙/.test(garment)
          ? "裙外加一件能扣合的长款保暖外套，里面加打底袜或保暖裤，等拍摄时披好。"
          : "加一件防风保暖外套，里面叠长袖打底，露天等待时扣好。",
    );
  } else if (veryHot) {
    weatherAdvice.push(
      hasOuter
        ? "到阴凉处把外套脱下，手拎或搭在手臂上作道具。"
        : "选通风阴影处，先拍一组再休息补水。",
    );
  } else if (temp !== null && temp >= 27) {
    weatherAdvice.push(
      /外套|夹克|大衣|毛衣|羽绒/.test(garment)
        ? "热的时候把外搭拿在手上，拍半身时再披到肩上。"
        : "贴身层用轻薄透气面料，出汗后衣领也容易整理。",
    );
  } else if (temp !== null && temp <= 15) {
    weatherAdvice.push(
      hasOuter
        ? "外套里加一层可脱的保暖内搭，等待拍摄时扣好衣襟。"
        : "出发时加保暖外搭，开拍前再理顺领口。",
    );
  } else if (temp !== null && temp <= 22 && !hasOuter) {
    weatherAdvice.push("带一件好收起的薄外搭，等光时随时可以穿上。");
  }
  if (rainy)
    weatherAdvice.push(
      /鞋|靴/.test(garment)
        ? "先看鞋底抓地是否稳，避开湿滑台阶。"
        : "穿抓地稳的鞋，手里留一把伞。",
    );
  return outfit + weatherAdvice.join("") + cut;
}

function recommendWardrobe(profile = {}, spot = "shamian") {
  const height = optionalNumber(profile.height),
    temp = optionalNumber(profile.temp);
  const layer = temp === null ? null : temp >= 26 ? 0 : temp <= 15 ? 2 : 1;
  const rainy = /雨/.test(profile.sky || "");
  const garment = wearing(profile);
  const wish = profile.wish || "";
  const night =
    typeof profile.night === "boolean"
      ? profile.night
      : /夜景|夜拍|夜色|晚上|天黑|霓虹/.test(wish);
  const directionName = profile.outfitStyle || ({男:"男装",女:"女装"})[profile.gender];
  const direction = outfitDirections[directionName];
  const style = (sample) =>
    suggestOutfit(garment, profile, spot, temp, rainy, night, sample, direction);
  const fitNote = profile.weight
    ? "尺码还取决于肩宽、腰围和实际衣长，此处只参考外观搭配。"
    : "";
  if (direction) {
    return {
      outfit: style(null),
      reference: null,
      fitNote,
      reason: `看山按${directionName}方向、机位和天气给出搭配。${garment ? "保留你已穿的衣物。" : ""}`,
    };
  }
  // Never let style or temperature override an available same-height reference.
  const gap =
    height === null
      ? null
      : Math.min(...outfitReferences.map((r) => Math.abs(r.height - height)));
  if (gap !== null && gap > 3)
    return {
      outfit: style(null),
      fitNote,
      reference: null,
      reason:
        "当前核实的样例中，没有与你身高相差 3 cm 以内的穿搭。以上按机位、天气和穿衣偏好给出建议。",
    };
  const heightMatches =
    gap === null
      ? outfitReferences
      : outfitReferences.filter((r) => Math.abs(r.height - height) === gap);
  const preferences = (profile.clothes || "") + "，" + wish;
  const avoid = [];
  if (/(?:不想|不要|不喜欢|别|不)(?:穿|选|搭)?裙/.test(preferences))
    avoid.push(/裙/);
  if (/(?:不想|不要|不喜欢|别|不)(?:穿|选|搭)?短裤/.test(preferences))
    avoid.push(/短裤/);
  if (/(?:不想|不要|不喜欢|别|不)(?:穿|选|搭)?无袖/.test(preferences))
    avoid.push(/无袖/);
  const candidates = heightMatches.filter(
    (r) => !avoid.some((rule) => rule.test(r.name + r.note)),
  );
  if (!candidates.length)
    return {
      outfit: style(null),
      reference: null,
      fitNote,
      reason:
        "现有身高范围内的案例包含你想避开的单品，今天按你的偏好单独搭配。",
    };
  const tags = garmentKinds
    .filter(([, re]) => re.test(garment + " " + wish))
    .map(([tag]) => tag);
  if (profile.fit?.includes("宽松")) tags.push("宽松");
  if (!tags.length)
    tags.push(
      { shamian: "复古", cathedral: "简约", huacheng: "街头" }[spot] || "休闲",
    );
  if (rainy) tags.push("雨");
  const rank = (r) => {
    const distance = layer === null ? 0 : Math.abs(layer - r.layers);
    return (
      distance * 20 -
      r.tags.filter((tag) => tags.includes(tag)).length * 2 +
      (layer === null && r.layers !== 1 ? 1 : 0)
    );
  };
  const sample = [...candidates].sort((a, b) => rank(a) - rank(b))[0];
  const matchLabel =
    height === null
      ? "按穿搭条件选例"
      : gap === 0
        ? "同身高实穿"
        : "相差 " + Number(gap.toFixed(1)) + " cm";
  const conditions = [
    temp === null ? "" : temp + "℃",
    rainy ? "雨天" : "",
    profile.fit && profile.fit !== "不限" ? profile.fit : "",
  ].filter(Boolean);
  const reason = [
    height === null
      ? "参考作者自报身高 " + sample.height + " cm。"
      : gap === 0
        ? "参考作者与你同为 " + sample.height + " cm。"
        : "采用最近的 " +
          sample.height +
          " cm 作者样例，身高相差 " +
          Number(gap.toFixed(1)) +
          " cm。",
    temp !== null && (temp <= 5 || temp >= 33)
      ? "当前气温下，原帖只作为上下装比例参考；本次另给了适合出门的衣物组合。"
      : layer !== null && sample.layers !== layer
        ? "原图的穿衣厚度与本次气温不同，可对照上下装比例。"
        : conditions.length
          ? "本次搭配考虑了" + conditions.join("、") + "。"
          : "可打开原帖看衣摆位置和上下装比例。",
    garment ? "已优先保留你填的衣物。" : "",
  ].join("");
  const reference = {
    url: sample.url,
    author: sample.author,
    height: sample.height,
    name: sample.height + " cm · " + sample.name,
    note: sample.note,
    matchLabel,
  };
  const usePieces = layer === null || sample.layers === layer;
  return {
    outfit: style(usePieces ? sample : null),
    reference,
    reason,
    fitNote,
  };
}

window.recommendWardrobe = recommendWardrobe;
window.lookReference = (height, temp, spot) =>
  recommendWardrobe({ height, temp }, spot).reference;
