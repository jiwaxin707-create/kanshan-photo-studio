"use strict";

(function () {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = "assets/photo-study.css";
  document.head.append(sheet);

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function mountStudy(canvas, spot) {
    const study = spot.study;
    if (!study) return;
    const previous = canvas.nextElementSibling;
    if (previous?.classList.contains("photo-study")) previous.remove();

    const panel = make("section", "photo-study");
    canvas.after(panel);
    const tabs = make("div", "study-modes");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "选择要细看的实拍局部");
    const commentary = make("p", "study-caption");
    commentary.setAttribute("aria-live", "polite");
    panel.append(tabs, commentary);

    const modes = ["全景", ...study.anchors.map((point) => point.name)];
    const buttons = modes.map((mode, i) => {
      const button = make("button", "", mode);
      button.type = "button";
      button.addEventListener("click", () => select(i));
      tabs.append(button);
      return button;
    });

    const field = make("details", "study-field");
    field.append(make("summary", "", study.title));
    const instructions = make("dl", "study-steps");
    for (const [action, instruction] of study.steps) {
      instructions.append(make("dt", "", action), make("dd", "", instruction));
    }
    field.append(instructions);
    const reference = make("div", "study-source");
    const authorLink = make("a", "", study.reading.title + " ↗");
    authorLink.href = study.reading.url;
    authorLink.target = "_blank";
    authorLink.rel = "noopener noreferrer";
    reference.append(authorLink, make("small", "", study.reading.author));
    panel.append(field, reference);

    const photo = new Image();
    let current = 0;
    let loaded = false;
    const intro = !study.anchors.length ? spot.angle :
      spot.id === "huacheng"
        ? "对照右侧真实行人与远处塔身。点「步道人流」放大原片，看实际远近关系。"
        : "先看原片，再点景物名称查看局部。下面的现场练习可以直接照着拍。";

    function select(index) {
      current = index;
      buttons.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === current)),
      );
      const anchor = study.anchors[index - 1];
      commentary.textContent = anchor?.detail || intro;
      canvas.setAttribute("role", "img");
      canvas.setAttribute(
        "aria-label",
        spot.name + (anchor ? " · 实拍局部：" + anchor.name : " · 完整实拍"),
      );
      if (!loaded) return;

      const ctx = canvas.getContext("2d");
      const w = photo.naturalWidth;
      const h = photo.naturalHeight;
      const scale = Math.min(1, 1100 / w);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      if (!anchor) {
        ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
        return;
      }
      const zoom = anchor.zoom || 2;
      const sw = w / zoom,
        sh = h / zoom;
      const sx = Math.max(0, Math.min(w - sw, anchor.at[0] * w - sw / 2));
      const sy = Math.max(0, Math.min(h - sh, anchor.at[1] * h - sh / 2));
      ctx.drawImage(photo, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    }

    select(0);
    photo.onload = () => {
      loaded = true;
      select(current);
    };
    photo.onerror = () => {
      canvas.hidden = true;
      field.open = true;
      commentary.textContent =
        "实拍图片暂未载入，可展开现场练习或打开摄影者原文。";
      buttons.forEach((button) => (button.disabled = true));
    };
    if (spot.photo) photo.src = spot.photo;
    else {
      canvas.hidden = true;
      tabs.hidden = true;
      field.open = true;
    }
  }
  window.poseOverlay = mountStudy;
})();
