# SOURCES.md — 来源与许可清单（clawhunt #16699）

本交付包内**没有第三方代码、没有第三方素材、没有真实生产数据、没有任何凭证或个人隐私**。
全部内容为本单（#16699）新写/自生成/自录制，来源类别：`self-written`（手写）、`generated`
（脚本生成）、`recorded`（本包工程录制）、`doc`（自写文档）。

## 1. 逐文件清单

| 文件 / 目录 | 来源 | 许可 | 说明 |
|---|---|---|---|
| `project/src/core/version.ts` | self-written | LICENSE (v1) | 版本号 + CAPS 能力开关 |
| `project/src/core/sim.ts` | self-written | LICENSE (v1) | 确定性 60Hz 模拟核心（玩家/敌人/子弹/危险区/评分） |
| `project/src/core/trace.ts` | self-written | LICENSE (v1) | 机器人 bot、recordTrace、asciiFrame、digest |
| `project/src/render/render.ts` | self-written | LICENSE (v1) | Canvas 2D 渲染（矢量形状绘制） |
| `project/src/game/boot.ts` | self-written | LICENSE (v1) | 浏览器入口（键盘 + requestAnimationFrame） |
| `project/dist/game.js` | generated (tsc 5.6.3 ← src/*.ts) | LICENSE (v1) | 编译产物，三个 tag 各一份 |
| `project/index.html` | self-written | LICENSE (v1) | 浏览器试玩页 |
| `project/record.html` | self-written | LICENSE (v1) | 录轨迹页面（CDP 帧渲染） |
| `project/package.json` / `project/package-lock.json` / `project/tsconfig.json` | self-written | LICENSE (v1) | 构建配置；唯一 devDependency: typescript 5.6.3（Apache-2.0，仅构建期，不随运行时分发） |
| `project/tools/smoke.js` | self-written | LICENSE (v1) | 冒烟自检（首帧 ASCII 渲染 + 确定性摘要） |
| `project/tools/make_trace.js` | self-written | LICENSE (v1) | 离线生成 state/input/result |
| `project/tools/serve.js` | self-written | LICENSE (v1) | 本地静态服务器（可选试玩） |
| `project/tools/gen_assets.mjs` | self-written | LICENSE (v1) | 生成 assets/palette.json 与 assets/sprites.json |
| `project/assets/palette.json` | generated (gen_assets.mjs) | LICENSE (v1) | 四场景调色板 |
| `project/assets/sprites.json` | generated (gen_assets.mjs) | LICENSE (v1) | 8×8 像素掩码（player/slime/charger/archer/boss） |
| `project/design/gdd.md` | doc | LICENSE (v1) | 设计草案（核心循环、数值表、场景、状态机、评级） |
| `project/tests/run_tests.js` | self-written | LICENSE (v1) | 22 条核心规则单测 |
| `traces/**`（12 目录） | recorded | LICENSE (v1) | 由本包 dist/game.js 的确定性模拟 + Chrome 逐帧渲染 + ffmpeg 7.1 编码；state/input/result 由 make_trace.js 写出 |
| `reviews/reviews.jsonl`、`reviews/issues/*` | doc | LICENSE (v1) | 试玩评审条目与问题复现（基于轨迹数据） |
| `README.md`、`ACCEPTANCE_MATRIX.md`、`AVAILABILITY.md`、`CHANGELOG.md`、`SOURCES.md`、`LICENSE`、`docs/*`、`versions/VERSIONS.json`、`verify.py` | doc / self-written | LICENSE (v1) | 说明文档与自检脚本 |
| `verification/*` | generated | LICENSE (v1) | 本次交付跑 verify.py 的原始输出 |

## 2. 工具链（只用于生成，不随包分发）

- Node.js v24.19.0、TypeScript 5.6.3（`npm install` 装入，Apache-2.0）
- Python 3.12（verify.py 仅用标准库）
- ffmpeg / ffprobe 7.1（编码 mp4 与复核帧数）
- Google Chrome 158（通过 DevTools 协议逐帧截 640×360 JPEG）

## 3. 授权

- `LICENSE` 授予客户 / ClawHunt 及其评审方：用于 AI 模型训练与评测、可改写加工、可再分发（详见 LICENSE 正文）。
- 无版权风险的第三方素材：**本包未引入任何第三方素材或代码**。
- 无真实生产数据 / 无有效凭证 / 无个人隐私：轨迹中的坐标、分数、时间戳全部是本包代码生成的合成数据。