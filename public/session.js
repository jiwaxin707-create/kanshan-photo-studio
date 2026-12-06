"use strict";
const fieldScenes = [
  {
    id: "shamian",
    place: /沙面|露德/,
    style: /复古|胶片|法式|电影|文艺|老街|树影|油画/,
    why: "树冠和浅色建筑能把背景收在同一组柔和色调里。",
  },
  {
    id: "cathedral",
    place: /石室|圣心|一德路/,
    style: /对称|哥特|石墙|黑白|双塔|教堂|庄重|建筑/,
    why: "石墙与双塔的轮廓清楚，适合留出整洁的建筑线条。",
  },
  {
    id: "huacheng",
    place: /花城|广州塔|珠江新城|小蛮腰/,
    style: /夜景|夜拍|霓虹|天际线|蓝调|日落|晚霞|摩登|城市灯光/,
    why: "这张参考原片同时拍到了广场中轴和远处的广州塔，可以对齐地标取景。",
  },
];
for (const spot of window.SPOTS || []) {
  if (spot.place) fieldScenes.push({id: spot.id, place: spot.place, style: spot.style, why: spot.scene + "适合一起入画。" });
}
const negative =
  /(?:不要|不想|不喜欢|不拍|不需要|不穿|除了|不去|别去|避开|不是|没有)/;
function clauses(text) {
  return String(text || "")
    .split(/[，。！？、；,;！\n]|但(?:是)?|而是|改成|只想|改去|想要|也想/)
    .map((x) => x.trim())
    .filter(Boolean);
}
function positive(text) {
  return clauses(text)
    .map((part) => part.split(negative)[0])
    .join("，");
}
function subjectWish(wish) {
  const good = positive(wish);
  const noFace = /不(?:想|要|愿)?露(?:正)?脸|不(?:想|要)?拍(?:到)?(?:正)?脸|脸不入镜/.test(wish);
  const portraitSize = /全身|半身|胸像|合影/.test(good);
  const prop = good.match(/(?:手(?:里|上)?(?:拿|捧|托|握|举|持)(?:着|的)?|拿着|捧着|握着|拍(?:清楚)?手里的)(?:一[个台杯束张]?|我的|自己的)?((?:胶片|数码|复古)?相机|拍立得|咖啡杯?|纸杯|明信片|车票|花束|奶茶)/)?.[1] || "";
  const foreground = /(?:手(?:部|掌|指)?|指尖).{0,5}(?:作|做|当|作为|留作|放在)(?:虚化的?|模糊的?)?前景|(?:虚化|模糊)(?:的)?(?:前景的)?(?:手部|手掌|手指|手背|双手|指尖)|(?:手部|手掌|手指|手背|双手|指尖).{0,5}(?:虚化|模糊)/.test(good);
  const explicitHands = /手部特写|手的特写|(?:只拍|拍一张|拍个)(?:我的|自己(?:的)?)?(?:手部|双手|手指|手背|手掌|手(?=$|[，,。里上拿]))/.test(good);
  const noPerson = /(?:不(?:想|要)?拍|别拍)(?:人像|人物|人(?=$|[，。！、；,;\s]))|(?:不要|不想让|不让)(?:任何)?(?:人|人物)入镜|(?:画面里|镜头里)(?:不要人|不留人)/.test(wish);
  const scenery = /空镜|纯风景|纯建筑|只拍(?:建筑|风景|景|地标)|只想拍(?:建筑|风景)|只要风景|(?:用|拿)(?:手机|(?:胶片|数码|复古)?相机)拍(?:建筑|风景|地标)(?:$|[，。\s])/.test(good);
  const landscape = !explicitHands && !foreground && (scenery || noPerson);
  const hands = !landscape && (explicitHands || foreground || (!portraitSize && noFace && (prop || /不(?:想|要|拍)(?:拍)?背影/.test(wish))));
  return {landscape, hands:Boolean(hands), prop, foreground, noFace};
}
function cameraSetup(wish) {
  const text = String(wish || "");
  const good = positive(text);
  if (/(?:没(?:有|带)?|忘(?:了)?带|不(?:带|用|想用|能用))[^，。；,;]{0,3}(?:支架|脚架)|(?:不能|没法|不方便|没地方)(?:把手机)?(?:架|放下)|手机(?:没地方|不能)(?:放|架)/.test(text)) return "handheld";
  if (/(?:自带|有|带了?|想用|准备用|可以用)(?:了|个|一个)?(?:三脚架|支架|脚架)|可以架(?:起)?手机/.test(good)) return "mounted";
  return /手持.{0,5}(?:手机|自拍|前置)|前置(?:镜头)?自拍|只能手持|单手拿手机自拍/.test(good) ? "handheld" : "";
}
function handheldGuide(landmark, {seat, back, prop, full} = {}) {
  const position = (seat ? "在已有座位坐稳" : "在步道边停稳") + "，切到手机前置相机。一只手握住手机，把手臂伸到舒服的距离。";
  const angle = back ? `屏幕略低于肩，朝身侧斜拍，只收肩线、衣料和${landmark}。看预览确认脸留在画外。` : `手机竖在眼睛略上方，把${landmark}留在肩旁。看预览把下缘落在胸口到腰之间，手臂自然微弯。`;
  const action = (prop ? `空着的手把${prop}带入画面。` : "") + "稳住握手机的手，用拇指轻点屏幕快门，拍完检查手臂有没有挡住地标。";
  return {position, angle: (full ? "手臂距离有限，先拍一张能收稳的半身。" : "") + angle, action};
}
function inferSession(p, spots, pin, last) {
  const good = positive(p.wish),
    bad = clauses(p.wish)
      .filter((x) => negative.test(x))
      .map((x) => x.slice(x.search(negative)))
      .join("，");
  const moodNight = /夜景|夜拍|晚上|蓝调|夜色|霓虹/.test(good);
  const slot =
    p.slot && p.slot !== "看山来定"
      ? p.slot
      : moodNight
        ? "夜间"
        : /日落|晚霞|黄昏/.test(good)
          ? "日落前后"
          : /清晨|上午|早上/.test(good)
            ? "上午"
            : /下午|午后/.test(good)
              ? "下午"
              : "";
  const alone = /一个人|独自|自拍|独拍|自己拍|单人拍摄/.test(good) ||
    /没有?人帮|没有(?:朋友|同伴)帮/.test(p.wish);
  const withHelp = /(?:朋友|同伴|家人|有人).{0,4}(?:帮|掌镜)|帮我拍|(?:和|跟)朋友一起/.test(good) &&
    !/没有?人帮|没有(?:朋友|同伴)帮/.test(p.wish);
  const partyMode = p.party === "自己拍" ? "solo" :
    /有人帮拍|朋友帮拍/.test(p.party || "") ? "friend" :
    withHelp ? "friend" : alone ? "solo" : "";
  const localIds = new Set(spots.map(spot => spot.id));
  const localScenes = fieldScenes.filter(scene => localIds.has(scene.id));
  const eligible = localScenes.filter(
    (scene) =>
      !scene.place.test(bad) &&
      !(bad.includes("教堂") && ["shamian", "cathedral"].includes(scene.id)),
  );
  const choices = (eligible.length ? eligible : localScenes).map((scene) => {
    let score =
      (scene.place.test(good) ? 20 : 0) + (scene.style.test(good) ? 7 : 0);
    if (scene.style.test(bad)) score -= 6;
    if (scene.id === "huacheng" && ["日落前后", "夜间"].includes(slot))
      score += 5;
    const destination = spots.find(spot => spot.id === scene.id);
    if (destination.landmark && slot && destination.time.includes(slot.slice(0, 2))) score += 2;
    if (scene.id === "shamian" && slot === "上午") score += 2;
    if (scene.id === "cathedral" && slot === "下午") score += 2;
    return { scene, score };
  });
  const top = Math.max(...choices.map((x) => x.score));
  const tied = choices.filter((x) => x.score === top);
  const fresh =
    tied.length > 1 ? tied.filter((x) => x.scene.id !== last) : tied;
  const scene = pin
    ? localScenes.find((x) => x.id === pin.id) || tied[0].scene
    : fresh[Math.floor(Math.random() * fresh.length)].scene;
  return {
    spot: spots.find((x) => x.id === scene.id),
    why: scene.why,
    slot,
    solo: partyMode === "solo",
    partyMode,
    handheld: partyMode !== "friend" && cameraSetup(p.wish) === "handheld",
    night: slot === "夜间",
    allExcluded: !eligible.length && !pin,
  };
}
const problemTypes = [
  ["rain", /下雨|淋雨|避雨|下大雨|雨天|撑伞|积水/],
  [
    "crowd",
    /人(?:也|实在|有点|有些|好|特别|真|非常|太)?多|人潮|好多人|挤|游客|路人|背景.*人|一直有人|人山人海/,
  ],
  ["light", /脸黑|脸暗|太暗|太黑|光线暗|没光|逆光|背光|光线太暗|曝光|顶光/],
  ["solo", /独自|一个人|独拍|自拍|没人帮|没有人帮|倒计时/],
  ["stiff", /僵|尴尬|羞|木头|紧张|动作|姿势|表情|手.*放|不自然|换个姿势/],
  ["position", /怎么站|站位|站哪|坐哪|怎么坐|坐姿|只想坐|不想站|不露脸|背影/],
  ["angle", /角度|站哪|构图|背景|取景|拍法|塔太小|怎么拍/],
  ["clothes", /衣|穿搭|搭配|裤|鞋/],
];
function interpretTurn(q, state, card) {
  const resolved = new Set();
  const fixedClothes =
    /(衣服|穿搭|衣物|外套).{0,4}(不能换|不想换|穿好了|不换)|不换衣服/.test(q);
  if (fixedClothes) resolved.add("clothes");
  if (/不露脸|背影|不拍脸/.test(q)) state.add("back");
  if (/坐姿|坐着|不想站|不能站/.test(q)) state.add("seat");
  if (/(?:我想|可以|改成)露脸/.test(q)) state.delete("back");
  if (/(?:改成|可以|想)站着/.test(q)) state.delete("seat");
  const resolutions = {
    rain: /雨停|不下雨|没下雨|没有下雨|没雨/,
    crowd:
      /不怕人多|不担心人多|不用管人(流|多)|人少|人散|人不多|没有游客|没什么人|不挤|路人走/,
    solo: /朋友来了|(?<!没)有人帮|朋友.*帮.*拍|不是一个人/,
    light: /亮了|光线够|不暗|脸不黑/,
    stiff: /放松了|自然多了|不紧张/,
  };
  for (const key of Object.keys(resolutions))
    if (resolutions[key].test(q)) {
      resolved.add(key);
      state.delete(key);
    }
  const setup = cameraSetup(q);
  if (resolved.has("solo")) state.add("assisted");
  if (setup) {
    state.delete("handheld");
    state.delete("mounted");
    state.add(setup);
    if (!resolved.has("solo") && /自己|一个人|自拍|独自/.test(q)) state.delete("assisted");
  }
  const handheld = !state.has("assisted") && !state.has("mounted") && (state.has("handheld") || card.handheld || (card.handheld == null && card.partyMode !== "friend" && cameraSetup(card.wish) === "handheld"));
  let intents = problemTypes
    .filter(([key, re]) => !resolved.has(key) && re.test(q))
    .map(([key]) => key);
  if (setup && !resolved.has("solo") && !intents.includes("solo")) intents.push("solo");
  if (!intents.length && !resolved.size) {
    const predicted = window.KANSHAN_INTENT(q);
    if (predicted) intents = [predicted];
  }
  if (state.has("back") && intents.includes("stiff") && !/站哪|站位|怎么站|怎么坐|坐哪/.test(q)) {
    intents = intents.filter((key) => key !== "position");
  }
  const previous = new Set(state);
  intents.forEach((key) => state.add(key));
  const s = card.spot,
    night = card.night;
  const back = state.has("back"),
    seat = state.has("seat");
  const spot = window.SPOTS?.find(item => item.id === s);
  const landmark = spot?.landmark || { huacheng: "广州塔", cathedral: "双塔", shamian: "尖拱窗" }[
    s
  ];
  if (card.frame === "空镜" || card.frame === "手部特写") {
    if (intents.includes("rain")) return "在干燥处停稳手机，等雨势减弱，再检查镜头上有没有水珠。";
    if (card.frame === "手部特写") {
      if (intents.includes("crowd")) return `把手留在画面下缘，沿步道横移一点，用干净的墙面或天空避开身后的路人。${card.action || ""}`;
      if (intents.includes("light")) return `把手移到侧面有光的位置，转动手腕避开反光。${card.action || ""}`;
      return [card.angle, card.action].filter(Boolean).join(" ");
    }
    if (intents.includes("crowd")) return `收紧取景，只留${landmark}的上部，等下缘的路人离开再拍。`;
    if (intents.includes("light")) return `点按${landmark}最亮的一小块并缓慢调低曝光，看到纹理后再按快门。`;
    return card.angle;
  }
  const position = seat
    ? "先找允许坐的公共长椅或你已有的座位。坐稳后让肩膀斜向" +
      landmark +
      "，把手轻放膝上。没有合适座位时换个能坐下的位置。"
    : back
      ? "背向镜头，在画面一侧看向" + landmark + "，稍微转动肩膀，保持头部朝前。"
      : s === "huacheng"
        ? "先让广州塔落在画面右侧，人停在左侧的同层步道，脚尖略转向塔。看手机确认头顶没有遮住塔身。"
        : s === "cathedral"
          ? "站在公共步道边，让头和玫瑰窗错开。肩膀对镜头略微侧转，目光看向双塔之间。"
          : spot?.landmark ? spot.stand : "站到步道的阴影边缘，让窗口在肩膀旁。先松开靠近镜头的肩，再轻轻整理一只袖口。";
  const text = {
    position,
    rain: "先在可通行的遮雨处停下。等雨势减弱，再从干燥处取景；湿地上的倒影可以作为前景。",
    crowd: card.frame?.includes("全身")
      ? `保留全身构图，原地等行人间隙。如果身后持续有人，先横移手机，用${landmark}旁的干净背景衬托轮廓。`
      : s === "huacheng"
        ? "先等人流留出空隙，保持广州塔可见。还挤就拍半身，把人物移到塔身另一侧；成片前检查两者轮廓是否重叠。"
        : spot?.landmark ? `站稳后把背景收窄，只留${landmark}能被认出的一部分。等背景松开时拍半身。` : "在人行道边停稳，先把背景收窄到一扇窗或一段石墙。等人群间隙拍半身，保留出入口。",
    light:
      back || card.frame === "空镜"
        ? "让环境光勾出轮廓，在衣服边缘或景物亮部点按测光。检查亮处是否还留有细节。"
        : night
          ? "找已经亮起的橱窗或路灯，把脸转向光源侧前方。用主摄 1× 点按脸部对焦，再试拍一张检查脸部亮度。"
          : "先原地转半圈，看脸上哪一侧有柔和亮光。让光从侧前方进来，点按面部测光，再比较背景是否还有细节。",
    solo: seat ? "先坐好。在手边架稳手机，用遥控或倒计时试拍一张，确认自己和地标都在画内。" :
      "用支架固定手机，先选好自己能安全走到的标记，再开十秒倒计时。第一张只检查自己是否入框。",
    stiff: seat
      ? "坐稳后轻轻捏一下衣角，再把手放回膝上，连拍这两个动作之间的一帧。"
      : back
        ? "保持背对镜头，一只手轻提衣角，肩膀慢慢朝地标转一点。连拍时始终看向前方。"
        : previous.has("stiff")
          ? "换一个动作试试：重心放在后脚，目光从画面外慢慢转向镜头，连拍两三张选转到一半的那张。"
          : "先做一件小事：用手理一下袖口，再把视线移到旁边。按快门时动作可以还没做完。",
    angle: card.angle,
    clothes: card.outfit,
  };
  if (handheld) {
    const guide = handheldGuide(landmark, {seat, back, prop: subjectWish(card.wish || "").prop});
    text.solo = guide.position + guide.action;
    text.position = guide.position;
    text.angle = guide.angle;
    text.stiff = back ? guide.angle : "放低握手机那侧的肩，另一只手自然垂下。轻轻呼气时，用握手机的拇指拍一张。";
    if (night && !back) text.light = "把脸转向路灯或橱窗的侧前方，在前置相机预览里轻点脸部，再拍一张看眼睛是否清晰。";
  }
  const feedback = intents
    .slice(0, 2)
    .map((k) => text[k])
    .filter(Boolean);
  if (!feedback.length)
    return resolved.size
      ? "现场条件已更新。现在可以重新取景，或给我看一张试拍。"
      : "我还没听清是哪一步卡住了。可以说“脸太暗”“手不知道放哪”，也可以发一张试拍让我看看。";
  const carry =
    !intents.includes("crowd") && previous.has("crowd")
      ? "沿用刚才避开路人的取景范围。"
      : !intents.includes("rain") && previous.has("rain")
        ? "继续在遮雨处拍。"
        : !intents.includes("solo") && previous.has("solo")
          ? (handheld ? "保持手持，先站稳。" : "保留倒计时和刚才的站位。")
          : "";
  return (
    (fixedClothes ? "衣服可以保持原样。" : "") + carry + feedback.join(" ")
  );
}
window.SHOOTING = { inferSession, interpretTurn, positive, subjectWish, cameraSetup, handheldGuide };
