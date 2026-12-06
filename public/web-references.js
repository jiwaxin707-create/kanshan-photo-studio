"use strict";
(() => {
  const faceNames = { 圆润: "圆脸", 偏长: "长脸", 棱角感: "方脸", 椭圆: "鹅蛋脸", 菱形脸: "菱形脸", 心形脸: "心形脸" };
  const lookups = new WeakMap();
  const officialIssues = {
    empty:"本次条件下没有匹配的原帖", unavailable:"服务暂不可用",
    quota_unavailable:"知乎平台额度暂不可用", disabled:"搜索未开启", not_configured:"服务尚未配置",
    rate_limited:"当前请求受限", authentication_failed:"凭据验证失败",
    permission_denied:"缺少调用权限", invalid_request:"未能处理本次搜索条件",
  };
  // A mobile visit to this indexed note ends on the platform's 404 page.
  const unavailableNotes = new Set(["640733f90000000013031db4"]);

  function text(tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    return element;
  }

  async function searchLinks(query) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 21000);
    try {
      const response = await fetch("/api/reference-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
        signal: controller.signal,
      });
      if (response.ok) return await response.json();
    } catch {} finally { clearTimeout(timer); }
    return {status:"unavailable"};
  }

  function usable(item, editorial) {
    try {
      const url = new URL(item.url);
      if (!item.title?.trim() || url.protocol !== "https:" || url.port || url.username || url.password) return false;
      if (url.hostname === "xhslink.cn") return /^\/o\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
      if (/^(www\.)?xiaohongshu\.com$/.test(url.hostname)) {
        const note = url.pathname.match(/^\/(?:explore|discovery\/item)\/([a-f0-9]{24})\/?$/i);
        return Boolean(note && !unavailableNotes.has(note[1].toLowerCase()));
      }
      if (/^(www\.|zhuanlan\.)?zhihu\.com$/.test(url.hostname)) return /^\/(question\/\d+\/answer\/\d+|p\/\d+|tardis\/((zm|jm)\/art|bd\/(ans|art))\/\d+)\/?$/.test(url.pathname);
      if (url.hostname === "commons.wikimedia.org") return /^\/wiki\/File:.+/i.test(url.pathname);
      return editorial && url.pathname.length > 1;
    } catch { return false; }
  }

  function fits(title, direction) {
    const male = /男装|男生|男士|男孩|男模|男性|男大学生|男青年/.test(title);
    const female = /女装|女生|女士|女孩|女模|女性|女大学生|女青年/.test(title);
    if (direction === "男装") return male && !female;
    if (direction === "女装") return female && !male;
    if (direction === "中性风") return /中性|无性别|男女同款/.test(title);
    return direction === "不限";
  }

  function shoppingOnly(title) {
    if (/招商加盟|加盟(?:店|费|模式|政策|项目|品牌)|(?:男装|女装|服装)加盟|批发货源|一件代发|进货渠道/.test(title)) return true;
    const retail = /(?:选购|购物|购买)(?:指南|攻略|清单)|品牌.{0,5}(?:排名|排行|榜单|推荐|盘点|清单)|(?:十大|十佳|人气).{0,5}品牌|(?:男装|女装|单品|好物|店铺|商品)(?:推荐清单|推荐榜|排行榜|盘点)|值得买/.test(title);
    const example = /(?:穿搭|搭配|试穿|上身)(?:示范|实拍|对比|照|记录)|一衣多穿|一周穿搭|(?:[一二三四五六七八九十两\d]+种穿法)|(?:[一二三四五六七八九十两\d]+套)(?:春夏|秋冬|旅行|出游|通勤)?(?:搭配|穿搭|造型)|(?:衬衫|西装|外套|针织衫|短袖|T恤)\s*(?:配|搭|[×+＋])\s*(?:阔腿裤|牛仔裤|长裙|半裙|西裤|短裤)/i.test(title);
    return retail && !example;
  }

  function renderLink(slot, key, item, criteria, editorial) {
    const isCommons = new URL(item.url).hostname === "commons.wikimedia.org";
    const labelTitle = isCommons && item.title.length > 45 ? `${criteria.spotName} · ${item.night || /night|夜/i.test(item.title) ? "夜间地标原片" : "地标摄影原片"}` : item.title;
    const link = text("a", labelTitle + " ↗");
    link.title = item.title;
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const placeOnly = item.kind === "location" || item.kind === "guide";
    const scope = item.kind === "guide" ? "含同地点拍摄的文章" : item.kind === "location" ? "地标环境" : key === "shooting" ? "人物拍法" : "穿搭";
    const labels = Array.isArray(item.matched) ? item.matched.filter(s => typeof s === "string" && s.trim()) : [];
    if (!labels.length && key === "shooting") labels.push(criteria.spotName);
    const evidence = [item.title, ...labels].join(" ");
    const missing = [...(item.unverified || [])];
    if (key === "shooting") {
      if (placeOnly && criteria.query.frame !== "空镜") missing.push("人物动作");
      if (criteria.query.light === "night" && !item.night && !/夜|灯光|入夜|夜晚/.test(evidence)) missing.push("夜景");
      if (!placeOnly && criteria.query.frame && !evidence.includes(criteria.query.frame)) missing.push(criteria.query.frame);
    } else {
      if (criteria.profile?.height && !/身高|(?:\d)\s*(?:cm|厘米|公分)/i.test(evidence)) missing.push("身高");
      if (criteria.profile?.weight && !/体重|公斤|斤|\d\s*kg/i.test(evidence)) missing.push("体重");
      if (criteria.face && !evidence.includes(criteria.face)) missing.push("脸型");
      if (criteria.profile?.body && !evidence.includes(criteria.profile.body)) missing.push("身形");
    }
    const provenance = item.kind === "sharedPortrait" ? "团队分享" : editorial ? "预先核验" : item.provider === "zhihu_official" ? "官方搜索" : "本次联网";
    const label = `${provenance} · ${item.source || new URL(item.url).hostname} · ${scope}`;
    slot.append(text("small", label, "hint"), link);
    if (labels.length) slot.append(text("small", `可对照：${labels.join("、")}`, "hint"));
    if (missing.length) slot.append(text("small", `未核实：${missing.join("、")}`, "hint"));
    if (item.kind === "sharedPortrait") slot.append(text("small","打开后可能需要完成小红书验证。","hint"));
  }

  function candidates(response, key) {
    const rows = [...(response?.candidates?.[key] || [])];
    for (const [platform,source] of [["xhs","小红书"],["zhihu","知乎"]]) {
      const current = response?.platformCandidates?.[platform]?.[key];
      const item = response?.platformLinks?.[platform]?.[key];
      for (const row of current || (item ? [item] : [])) rows.push({...row,source:row.source || source});
    }
    return rows;
  }

  function appropriate(item, key, criteria, editorial) {
    if (!usable(item, editorial)) return false;
    const {card, query, subject} = criteria;
    if (key === "shooting") {
      if (editorial && item.spot !== card.spot) return false;
      if (item.night && query.light === "day") return false;
      if (item.kind === "location" || item.kind === "guide") return true;
      if (query.frame === "空镜" || !subject) return false;
      return fits(item.title,subject);
    }
    if (query.frame === "空镜" || !card.requestedLook) return false;
    if (item.kind && item.kind !== "outfit") return false;
    if (shoppingOnly(item.title)) return false;
    if (item.height && criteria.profile?.height && Math.abs(item.height - criteria.profile.height) > 3) return false;
    if (item.weight && criteria.profile?.weight && Math.abs(item.weight - criteria.profile.weight) > 5) return false;
    if (card.requestedLook === "不限" && !criteria.profile?.height && !criteria.profile?.weight &&
        !criteria.face && !criteria.profile?.body && query.style === "自然") return false;
    const gender = {男装:"男",女装:"女"}[subject];
    if (item.gender && gender && item.gender !== gender) return false;
    if (gender === "男" && /女生|女孩|女模|女大学生/.test(item.title)) return false;
    if (gender === "女" && /男生|男孩|男模|男大学生/.test(item.title)) return false;
    if (gender && !item.gender && !fits(item.title,subject)) return false;
    if (!gender && card.requestedLook === "不限" && editorial) return false;
    const itemLook = item.look;
    return card.requestedLook === "不限" || (itemLook ? itemLook === card.requestedLook : fits(item.title,card.requestedLook));
  }

  window.showPlatformSearch = async function showPlatformSearch(panel, card, profile) {
    const wish = window.SHOOTING.positive(card.wish || "");
    const style = ["胶片", "日系", "清新", "复古", "电影感", "氛围感", "街拍"].find(word => wish.includes(word)) || "";
    const frame = ["空镜", "手部特写", "背影", "坐姿", "全身", "半身"].find(f => card.frame?.includes(f)) || "";
    const query = { spot: card.spot, style: style || "自然", frame, party: card.partyMode || "", light: card.night ? "night" : "day" };
    if (profile?.searchPersonal === true && frame !== "空镜") {
      if (profile.height) query.height = profile.height;
      if (profile.weight) query.weight = profile.weight;
      if (faceNames[profile.shape]) query.face = faceNames[profile.shape];
      if (profile.body) query.body = profile.body;
      if (["男","女"].includes(profile.gender)) query.gender = profile.gender;
      if (["男装","女装","中性风"].includes(profile.outfitStyle)) query.outfitStyle = profile.outfitStyle;
      if (query.height || query.weight || query.face || query.body || query.gender || query.outfitStyle) query.personal = true;
    }
    const heading = text("h3", "知乎官方搜索");
    heading.id = "zhihuResultsHeading";
    const officialResults = document.createElement("div");
    const officialNotice = text("p","正在按这张卡的条件查找知乎原帖…","hint");
    officialNotice.setAttribute("role","status");
    officialResults.append(officialNotice);
    const feedback = text("small", "正在匹配其他拍摄参考…", "hint");
    feedback.setAttribute("role", "status");
    panel.append(heading, officialResults, text("h4","其他拍摄参考"), feedback);
    let pending = lookups.get(card);
    if (!pending) {
      pending = searchLinks(query);
      lookups.set(card, pending);
    }
    const subject = ({男:"男装",女:"女装"})[profile?.gender] || card.subjectLook || "不限";
    const spot = window.SPOTS.find(spot => spot.id === card.spot);
    const spotName = spot?.name || "同地点";
    const criteria = {card,query,subject,profile,spotName,face:faceNames[profile?.shape]};
    const seen = new Set();
    const catalogue = [...(window.VERIFIED_REFERENCES || [])];
    if (window.CITY_MEDIA?.[card.spot] && spot?.source) {
      catalogue.push({spot:spot.id,kind:"location",title:`${spot.name} · 查看摄影原图`,source:spot.credit,
        url:spot.source,matched:[spot.name,"地标实景"]});
    }
    const subjectGender = {"男装":"男","女装":"女"}[subject] ||
      (fits(wish,"男装") ? "男" : fits(wish,"女装") ? "女" : "");
    const shared = catalogue.find(item => item.kind === "sharedPortrait" && item.spot === card.spot &&
      !(query.light === "night" && item.time === "day") &&
      query.frame !== "空镜" && usable(item,true) &&
      (!subjectGender || item.gender === subjectGender));
    let sharedSlot;
    if (shared) {
      sharedSlot = text("div","","direct-original");
      renderLink(sharedSlot,"shooting",shared,criteria,true);
      panel.insertBefore(sharedSlot,feedback);
      const url = new URL(shared.url);
      seen.add(url.hostname.replace(/^www\./,"") + url.pathname.replace(/\/$/,""));
    }
    const response = await pending;
    if (!panel.isConnected) return;
    let live = 0;
    let hasPortrait = Boolean(shared);
    let hasLocation = false;
    const intents = frame === "空镜" ? ["shooting"] : ["shooting","outfit"];
    const onlineByIntent = {};
    for (const key of intents) {
      const matches = candidates(response,key).filter(item => appropriate(item,key,criteria,false));
      onlineByIntent[key] = matches.filter(item => item.provider !== "zhihu_official");
      for (const item of matches.filter(item => item.provider === "zhihu_official")) {
        const url = new URL(item.url);
        const identity = url.hostname.replace(/^www\./,"") + url.pathname.replace(/\/$/,"");
        if (seen.has(identity)) continue;
        seen.add(identity);
        const slot = text("div","","direct-original");
        renderLink(slot,key,item,criteria,false);
        officialResults.append(slot);
        if (key === "shooting") {
          if (item.kind === "location" || item.kind === "guide") hasLocation = true;
          else hasPortrait = true;
        }
        live++;
        break;
      }
    }
    if (live) officialNotice.remove();
    else {
      const states = response?.officialStatus?.zhihu;
      const messages = intents.filter(key => states?.[key] && states[key] !== "skipped")
        .map(key => (key === "shooting" ? "机位" : "穿搭") + " · " +
          (officialIssues[states[key]] || (states[key] === "ok" ? "返回的候选与这张卡不匹配" : "暂时无法确认结果")));
      officialNotice.textContent = messages.join("；") || "暂未收到可展示的知乎官方搜索结果。";
    }
    let otherLinks = Boolean(shared);
    for (const key of intents) {
      const online = onlineByIntent[key];
      let ranked = online.map(item => ({item,editorial:false}));
      const onlyCommons = key === "shooting" && online.length > 0 && online.every(item => new URL(item.url).hostname === "commons.wikimedia.org");
      if (!online.length || onlyCommons || key === "outfit") {
        const items = catalogue.filter(item => (key === "shooting" ? item.kind === "location" : item.kind === "outfit") && appropriate(item,key,criteria,true));
        const byFit = item => Number(Boolean(item.night && card.night)) * 10 + Number(item.look === card.requestedLook) * 3 +
          Number(Boolean(profile?.height && item.height === profile.height)) * 4 +
          Number(Boolean(profile?.weight && item.weight === profile.weight)) * 4;
        items.sort((a,b) => byFit(b) - byFit(a));
        const selected = onlyCommons ? items.find(item => new URL(item.url).hostname !== "commons.wikimedia.org") : items[0];
        const exactMeasurements = selected?.height && selected.height === profile?.height &&
          (!profile?.weight || selected.weight === profile.weight);
        if (selected && (!online.length || onlyCommons || exactMeasurements)) ranked.unshift({item:selected,editorial:true});
      }
      let count = 0;
      for (const {item, editorial} of ranked) {
        const placeOnly = item.kind === "location" || item.kind === "guide";
        if (placeOnly && hasLocation && frame !== "空镜") continue;
        const url = new URL(item.url);
        const identity = url.hostname.replace(/^www\./,"") + url.pathname.replace(/\/$/,"");
        if (seen.has(identity)) continue;
        seen.add(identity);
        const slot = text("div", "", "direct-original");
        renderLink(slot,key,item,criteria,editorial);
        if (key === "shooting") {
          if (placeOnly) hasLocation = true;
          else hasPortrait = true;
        }
        panel.append(slot);
        otherLinks = true;
        if (++count === 2) break;
      }
    }
    const failed = !response?.platformStatus || Object.values(response.platformStatus).some(states => Object.values(states).includes("unavailable"));
    if (response?.platformStatus) {
      const details = document.createElement("details");
      details.append(text("summary","查看本次搜索情况"));
      const statusText = {ok:"找到相关链接",empty:"未找到符合条件的原帖",unavailable:"暂不可用"};
      const officialText = {...officialIssues,ok:"找到相关原帖"};
      for (const [id,name] of [["xhs","小红书"],["zhihu","知乎"]]) {
        const state = response.platformStatus[id];
        if (state) details.append(text("p",(id==="zhihu"?"知乎":"小红书网页索引")+" · "+[["shooting","机位"],["outfit","穿搭"]]
          .filter(([key])=>state[key] && state[key]!=="skipped")
          .map(([key,label]) => {
            const limited = response.platformIssues?.[id]?.[key] === "rate_limited";
            const official = response.officialStatus?.zhihu?.[key];
            const fallback = limited ? "请求受限" : (statusText[state[key]] || "状态未知");
            if (id!=="zhihu" || !official) return label+" "+fallback;
            const primary = label+"官方搜索"+(officialText[official] || "状态未知");
            return official==="ok" ? primary : primary+"（备用网页索引"+fallback+"）";
          }).join("，"),"hint"));
      }
      panel.append(details);
    }
    if (otherLinks) feedback.remove();
    else {
      feedback.textContent = failed ? "其他来源暂未返回可用原作。" : "暂无其他匹配的原作。";
      // An empty or unavailable search is also the result for this ticket.
    }
    if (frame !== "空镜" && !hasPortrait && hasLocation) {
      const target = [subjectGender === "男" ? "男生" : subjectGender === "女" ? "女生" : "",query.light === "night" ? "夜拍" : "",frame].join("");
      feedback.textContent = `本次只找到机位参考，尚未找到能核实的${target}人像原帖。`;
      officialResults.after(feedback);
    }
    if ((shared || (!hasPortrait && hasLocation)) && card.action) {
      const how = document.createElement("details");
      how.append(text("summary","看这张卡的站位和动作"),text("p",card.pose),text("p",card.action));
      (sharedSlot || feedback).after(how);
    }
  };
})();
