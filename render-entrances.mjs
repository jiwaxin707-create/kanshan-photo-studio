import {readFile, writeFile, mkdir} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";

const coreScripts = [
  "spots", "city-media", "city-spots", "matching", "social-sources", "portraits",
  "pose", "variants", "session", "album", "trial", "web-references", "capsule-studio",
  "pet-chat", "kanshan-pet", "app",
];
function scriptTag(source) {
  return `<script>\n${source.replace(/<\/script\b/gi, "<\\/script")}\n</script>`;
}
function assignedData(source, key) {
  return JSON.parse(source.split(`window.${key} = `)[1].trim().replace(/;$/, ""));
}

export async function renderEntrances(root) {
  const text = name => readFile(path.join(root, name), "utf8");
  const [template, styles, scripts, openingStyle, openingScript, openingTemplate, streetSource] = await Promise.all([
    readFile(new URL("./index.template.html", import.meta.url), "utf8"),
    Promise.all(["style", "capsule-studio", "home-studio"].map(name => text(name + ".css"))),
    Promise.all(coreScripts.map(name => text(name + ".js"))),
    text("opening.css"), text("opening.js"),
    readFile(new URL("./opening.template.html", import.meta.url), "utf8"),
    text("streets.js"),
  ]);
  const poster = assignedData(scripts[coreScripts.indexOf("city-media")], "POSTCARD_PREVIEWS").huacheng;
  const direct = template
    .replace('id="cityPostcardImage"', () => `id="cityPostcardImage" src="${poster}"`)
    .replace("<!-- studio-style -->", () => `<style>${styles.join("\n")}</style>`)
    .replace("<!-- studio-script -->", () => scripts.map(scriptTag).join("\n"));

  const index = openingTemplate

    .replace("<!-- opening-style -->", () => `<style>${openingStyle}</style>`)
    .replace("<!-- opening-script -->", () => scriptTag(openingScript));
  const release = createHash("sha256").update(index).update(direct).digest("hex").slice(0, 16);
  const worker = await readFile(new URL("./shell-cache.js", import.meta.url), "utf8");
  await Promise.all([
    writeFile(path.join(root, "index.html"), index),
    writeFile(path.join(root, "studio.html"), direct),
    writeFile(path.join(root, "shell-cache.js"), worker.replace("BUILD_HASH", release)),
  ]);
  const streets = assignedData(streetSource, "STREETS");
  const streetDir = path.join(root, "assets/streets");
  await mkdir(streetDir, {recursive:true});
  await Promise.all(Object.entries(streets).map(([id, lines]) =>
    writeFile(path.join(streetDir, id + ".json"), JSON.stringify(lines))));
}
