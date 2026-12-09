// Requires Node.js and sharp: npm install --no-save sharp
// Run: node scripts/render-terminal.cjs
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const scenes = require('../data/terminal-scenes.json');
const target = path.resolve(__dirname, '../assets/terminal');
const W = 1000, FONT = 20, LINE = 31, LEFT = 30;
const escapeXml = value => value.replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' })[ch]);

function svg(scene, command, visible, cursor, finished) {
  const height = 148 + scene.lines.length * LINE;
  let remaining = visible;
  const text = scene.lines.map((line, index) => {
    const shown = line.slice(0, Math.max(0, remaining));
    remaining -= line.length + 1;
    const heading = /^[A-ZÇÃ &]+$/.test(line);
    return `<text x="${LEFT}" y="${135 + index * LINE}" fill="${heading ? '#ff4757' : '#e2e8f0'}">${escapeXml(shown)}</text>`;
  }).join('');
  const prompt = 'root@kali:~# ';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}">
    <rect x="1" y="1" width="998" height="${height - 2}" rx="10" fill="#090c14" stroke="#30363d"/>
    <path d="M11 1h978a10 10 0 0 1 10 10v37H1V11A10 10 0 0 1 11 1" fill="#141922"/>
    <circle cx="25" cy="25" r="5" fill="#ff4757"/><circle cx="44" cy="25" r="5" fill="#ffb347"/><circle cx="63" cy="25" r="5" fill="#4c675e"/>
    <text x="500" y="30" text-anchor="middle" font-family="Consolas,monospace" font-size="15" fill="#a6b3c5">${escapeXml(scene.title)}</text>
    <g font-family="Consolas,monospace" font-size="${FONT}" xml:space="preserve">
      <text x="${LEFT}" y="90" fill="#ff4757">${escapeXml(prompt)}<tspan fill="#e2e8f0">${escapeXml(command)}</tspan>${cursor && !finished ? '<tspan fill="#ff4757">▌</tspan>' : ''}</text>
      ${text}
    </g>
    ${finished ? `<text x="30" y="${height - 18}" font-family="Consolas,monospace" font-size="14" fill="#8899a6">root@kali:~# <tspan fill="#ff4757">▌</tspan></text>` : ''}
  </svg>`);
}

async function render(scene) {
  if (scene.lines.some(line => line.length > 77)) throw new Error(`Line too wide: ${scene.id}`);
  const height = 148 + scene.lines.length * LINE;
  const total = scene.lines.reduce((sum, line) => sum + line.length + 1, 0);
  const frames = [], delays = [];
  async function frame(command, visible, duration, cursor = false, finished = false) {
    frames.push(await sharp(svg(scene, command, visible, cursor, finished)).ensureAlpha().raw().toBuffer());
    delays.push(duration);
  }
  await frame('', 0, 450, true);
  for (let c = 1; c <= scene.command.length; c++) await frame(scene.command.slice(0, c), 0, 55, true);
  await frame(scene.command, 0, 350, false);
  let progress = 0;
  for (const line of scene.lines) {
    for (let c = 8; c < line.length; c += 8) await frame(scene.command, progress + c, 35);
    progress += line.length + 1;
    await frame(scene.command, progress, line ? 170 : 120);
  }
  await frame(scene.command, total, 16000, false, true);
  await sharp(Buffer.concat(frames), {raw:{width:W, height:height * frames.length, channels:4, pageHeight:height}})
    .gif({loop:0, delay:delays, colours:64, dither:0, effort:7})
    .toFile(path.join(target, `${scene.id}.gif`));
  await sharp(svg(scene, scene.command, total, false, true)).png().toFile(path.join(target, `${scene.id}.png`));
  const meta = await sharp(path.join(target, `${scene.id}.gif`), {animated:true}).metadata();
  if (meta.pages < 3 || meta.delay.at(-1) !== 16000 || meta.width !== W || meta.pageHeight !== height) throw new Error(`Invalid animation: ${scene.id}`);
  console.log(`${scene.id}: ${meta.pages} frames, ${(fs.statSync(path.join(target, `${scene.id}.gif`)).size / 1024).toFixed(0)} KiB`);
}
fs.mkdirSync(target, {recursive:true});
(async () => { for (const scene of scenes) await render(scene); })().catch(error => { console.error(error); process.exitCode = 1; });
