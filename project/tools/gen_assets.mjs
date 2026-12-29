// 生成 project/assets 下的调色板与像素掩码（全部自研，无第三方素材）
// 用法: node tools/gen_assets.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(__dirname, "..", "assets");
fs.mkdirSync(out, { recursive: true });

const palette = {
  note: "灰烬回廊 Ashen Corridor 调色板（自研，与 src/render/render.ts 中的颜色一致）",
  scenes: {
    hall:   { bg: "#141024", floor: "#211a36", wall: "#3b2f63", accent: "#f2b45a" },
    forge:  { bg: "#1c0f0e", floor: "#2c1a15", wall: "#5a2a1a", accent: "#ff8a3d" },
    sink:   { bg: "#07131c", floor: "#0f2230", wall: "#1e4258", accent: "#5fd0ff" },
    throne: { bg: "#0d0710", floor: "#1a0f1c", wall: "#3a1a3a", accent: "#d46bff" }
  },
  actors: {
    player: "#f7f3ff",
    slime: "#8f3a52",
    charger: "#c9482c",
    charger_tele: "#ffd166",
    archer: "#3aa8c9",
    boss: "#7a3bb5",
    boss_tele: "#ffb3ff",
    bullet: "#f2b45a"
  }
};

const sprites = {
  note: "8x8 像素掩码：X=主体色, o=高光/眼, .=透明。渲染层用矢量形状绘制；掩码用于像素化/缩略图等衍生用途。",
  chars: { X: "body", o: "eye", ".": "empty" },
  masks: {
    player: [
      "....XX....",
      "...XXXX...",
      "...XooX...",
      "...XXXX...",
      "..XXXXXX..",
      "..XXXXXX..",
      ".XXXXXXXX.",
      "...XXXX..."
    ],
    slime: [
      "..........",
      "...XXXX...",
      "..XXXXXX..",
      ".XXoXXoXX.",
      ".XXXXXXXX.",
      ".XXXXXXXX.",
      "..XXXXXX..",
      ".........."
    ],
    charger: [
      ".....X....",
      "....XXX...",
      "...XXXXX..",
      "..XXoXoXX.",
      "...XXXXX..",
      "....XXX...",
      ".....X....",
      ".........."
    ],
    archer: [
      "....XX....",
      "...XXXX...",
      "..XXooXX..",
      "..XXXXXX..",
      "...XXXX...",
      "...XXXX...",
      "..X.XX.X..",
      ".........."
    ],
    boss: [
      "..XXXXXX..",
      ".XXXXXXXX.",
      ".XXoXXoXX.",
      ".XXXXXXXX.",
      ".XXXXXXXX.",
      "..XXXXXX..",
      ".X.XXXX.X.",
      ".........."
    ]
  }
};

fs.writeFileSync(path.join(out, "palette.json"), JSON.stringify(palette, null, 2) + "\n", "utf8");
fs.writeFileSync(path.join(out, "sprites.json"), JSON.stringify(sprites, null, 2) + "\n", "utf8");
console.log("gen_assets: wrote palette.json (" + Object.keys(palette.scenes).length + " scenes) and sprites.json (" + Object.keys(sprites.masks).length + " masks)");