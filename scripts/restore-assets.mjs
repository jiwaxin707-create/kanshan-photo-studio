import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const base = new URL('../public/assets/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('./asset-manifest.json', import.meta.url), 'utf8'));
const origin = 'https://kanshan-photo-studio.netlify.app/assets/';
const hash = data => createHash('sha256').update(data).digest('hex');
async function restore([name, expected]) {
  const target = fileURLToPath(new URL(name, base));
  const existing = await readFile(target).catch(() => null);
  if (existing && hash(existing) === expected) return;
  const response = await fetch(new URL(name, origin), {signal: AbortSignal.timeout(60000)});
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (hash(bytes) !== expected) throw new Error(`素材校验失败 ${name}`);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}
const entries = Object.entries(manifest);
for (let i = 0; i < entries.length; i += 4) await Promise.all(entries.slice(i, i + 4).map(restore));
console.log(`已准备并校验 ${entries.length} 个展示素材文件。`);
