"use strict";

(() => {
  const tower = {
    image: "assets/portraits/tower.jpg",
    source: "https://www.pexels.com/photo/16584044/",
    author: "rao qingwei",
    license: "Pexels License",
    licenseUrl: "https://www.pexels.com/license/",
    title: "前景虚焦，回头看塔",
    frame: "半身",
    alt: "白衬衫男子侧身回头，虚化的肩和侧脸占左下方，清晰的广州塔在右侧。",
    scope: "广州塔同地标 · 作者未标注拍摄点",
    detail:
      "这张刻意把焦点给了塔。想留下清晰的侧脸，就点按屏幕里离镜头近的眼睛，再拍一张对比。",
  };
  const twilight = {
    image: "assets/portraits/tower-evening.jpg",
    source: "https://www.pexels.com/photo/4515025/",
    author: "billow926",
    license: "Pexels License",
    licenseUrl: "https://www.pexels.com/license/",
    title: "让亮起的塔留在两人身后",
    seated: true,
    alt: "夜间广州塔下，女孩和大人靠近坐着；手中拿着小物件，暖色塔灯在背景中延伸。",
    scope: "广州塔艺苑路 · 与花城广场隔江",
    detail:
      "这张在塔下近距离取景，塔顶在画面之外。在花城广场借鉴人物靠近、手里拿件小物的坐姿，可以同时保留远处的塔尖。",
  };
  const portraits = {
    huacheng: tower,
    shamian: {
      image: "assets/portraits/shamian.jpg",
      source: "https://unsplash.com/photos/X-Zm4HH0zg4",
      author: "Lan Lin",
      license: "Unsplash License",
      licenseUrl: "https://unsplash.com/license",
      title: "在窗边，把一只手抬起来",
      frame: "半身",
      alt: "浅黄衬衣女子立于深绿色窗框旁，一只手抬至额头上方，另一手自然垂下。连续窗框向画面右侧延伸。",
      scope: "同在沙面岛 · 原作未标注具体窗位",
      detail:
        "看窗框如何衬出手臂的折线。人在柔光里，深色窗框留在肩旁；可以扶帽檐或拨头发，让手停在类似的高度。",
    },
    cathedral: {
      source: "https://k.sina.cn/article_2040581782_p79a0ce9600100gxr6.html",
      author: "Chotsins",
      title: "石室圣心大教堂人像图集",
    },
  };

  function getPortrait(spot, card) {
    const id = typeof spot === "string" ? spot : spot?.id;
    // The photographer links document composition. They do not verify a clothing direction.
    if (card && (card.requestedLook !== "不限" || card.frame === "手部特写")) return null;
    if (
      id === "huacheng" &&
      (card?.night || card?.seat || card?.frame?.includes("坐姿"))
    )
      return twilight;
    return portraits[id];
  }

  function element(tag, className, label) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label) node.textContent = label;
    return node;
  }

  function link(url, label) {
    const anchor = element("a", "", label);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  }

  function mountPortrait(container, spot, { compact = false, card } = {}) {
    if (!container) return;
    const work = getPortrait(spot, card);
    container.replaceChildren();
    if (!work) return;
    if (!work.image) {
      container.append(link(work.source, work.author + " · " + work.title + " ↗"));
      return;
    }
    const figure = element("figure", "portrait-work");
    figure.style.margin = "0";
    const image = element("img", "portrait-photo");
    image.alt = work.alt;
    image.src = work.image;
    image.style.cssText =
      "display:block;width:100%;height:auto;max-height:48svh;object-fit:contain;background:#e8e9de";
    figure.append(image);
    const caption = element("figcaption", "portrait-caption");
    caption.append(
      element("strong", "", work.title),
      element("small", "hint", work.scope),
    );
    if (card?.frame?.includes("背影")) {
      caption.append(
        element(
          "p",
          "study-caption",
          "参照人物和背景的位置；按你的背影任务，保持头部朝向景物。",
        ),
      );
    } else if (!compact || work === tower) {
      const detail = element("p", "study-caption", work.detail);
      caption.append(detail);
    }
    const credit = element("small", "credit");
    credit.append(link(work.source, "摄影 " + work.author));
    if (work.license) credit.append(" · ", link(work.licenseUrl, work.license));
    caption.append(credit);
    figure.append(caption);
    container.append(figure);
    if (spot.id === "huacheng") {
      const study = spot.study.reading;
      container.append(link(study.url, study.author + " · " + study.title + " ↗"));
    }
  }

  window.PORTRAITS = portraits;
  window.getPortrait = getPortrait;
  window.mountPortrait = mountPortrait;
})();
