"use strict";
function photographReading(canvas, box, night, subjectMode = "person") {
  const { width: w, height: h } = canvas,
    pixels = canvas
      .getContext("2d", { willReadFrequently: true })
      .getImageData(0, 0, w, h).data;
  const scene = [],
    subject = [],
    surround = [];
  for (let y = 1; y < h; y += 4) {
    for (let x = 1; x < w; x += 4) {
      const i = 4 * (y * w + x),
        v =
          0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      scene.push(v);
      if (box) {
        if (
          x > box.x + 0.2 * box.width &&
          x < box.x + 0.8 * box.width &&
          y > box.y + 0.22 * box.height &&
          y < box.y + 0.8 * box.height
        )
          subject.push(v);
        else if (
          x < box.x ||
          x > box.x + box.width ||
          y < box.y ||
          y > box.y + box.height
        )
          surround.push(v);
      }
    }
  }
  const median = (list) =>
    list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const low = scene.filter((v) => v < 30).length / (scene.length || 1),
    high = scene.filter((v) => v > 241).length / (scene.length || 1);
  if (
    box &&
    subject.length &&
    surround.length &&
    median(subject) + 35 < median(surround)
  )
    return [
      "面部区域比背景暗",
      "请人向亮处转一点，点一下手机画面中的脸，再拍一张。保留天空时，优先调整人的朝向。",
    ];
  if (high > 0.38)
    return [
      "画面中有大片接近纯白的区域",
      "如果那部分是你想保留的天空或浅墙，点一下亮部，稍微拉低曝光，再检查边缘细节。",
    ];
  if (low > 0.55)
    return [
      night ? "夜景暗部占比较高" : "画面暗部占比较高",
      subjectMode === "person"
        ? "如果暗部正是你想保留的氛围，可以继续。想看清人物时，把人移近柔和光源，固定手机再拍。"
        : subjectMode === "hands" ? "让手移到窗边或开阔处的柔光里，再决定是留手的轮廓，还是点按手背测光看清纹理。" : "固定手机，在地标明暗交界处点按测光。可以保留剪影；想多留阴影细节，就稍微调亮一档再比较。",
    ];
  if (subjectMode === "hands")
    return ["已检查手部特写画面的明暗", "放大看看指尖是否完整。想突出手势就点按手背对焦，想用手做虚化前景就点按远处地标。"];
  if (subjectMode === "landscape")
    return [
      "已检查地标画面的明暗",
      "对照参考图看地标边缘和天空是否分开。可以保留这张，再拍一张稍微改变取景高度的版本。",
    ];
  if (subjectMode === "back")
    return [
      "已检查背影画面的明暗",
      "对照人物肩线与地标的轮廓。两者相叠时，让摄影者在步道上横移一点，保持头部朝向远处。",
    ];
  if (box && box.y < h * 0.035)
    return [
      "人脸框贴近画面上边缘",
      "如果想连头发一起保留，让镜头稍微抬高一点，给头顶留出空间再按快门。",
    ];
  if (box)
    return [
      "已找到一个人脸区域",
      "这张可以先保留。对照机位原片检查人物和地标的轮廓，再拍一张只改变人物视线的备选。",
    ];
  return [
    "已读取画面明暗，未确认正脸",
    "如果拍的是背影或远景，可以保留这个选择。若目标是人像，先把手机靠近一步，再确认脸部对焦。",
  ];
}
window.photographReading = photographReading;
