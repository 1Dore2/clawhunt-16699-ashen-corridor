# 交付结构与格式说明（clawhunt #16699 · 游玩轨迹）

## 1. 目录结构

```
.
├─ README.md                 总说明（结构 / 格式 / 复现命令 / 可供量）
├─ ACCEPTANCE_MATRIX.md      验收标准逐条 → 交付位置 + 证据
├─ SOURCES.md                逐文件来源与许可
├─ LICENSE                   AI 训练 / 评测 / 改写授权
├─ AVAILABILITY.md           可供量说明
├─ CHANGELOG.md              版本里程碑 v0.1 → v0.3 → 交付包
├─ verify.py                 五项自检（--structure / --run / --align / --locate / --sources）
├─ versions/VERSIONS.json    tag → commit → 能力
├─ docs/format_spec.md       本文件
├─ docs/compliance.md        合规与权利声明
├─ project/                  可运行工程（TypeScript，v0.3）
│   ├─ src/core/{version,sim,trace}.ts
│   ├─ src/render/render.ts
│   ├─ src/game/boot.ts
│   ├─ dist/game.js          编译产物（tsc --outFile，同一份也作为 tag 里的可运行构建）
│   ├─ index.html           浏览器试玩入口
│   ├─ record.html          录轨迹用页面（CDP 渲染帧）
│   ├─ assets/{palette,sprites}.json   自生成素材（tools/gen_assets.mjs）
│   ├─ design/gdd.md         设计草案
│   ├─ tools/{smoke,make_trace,serve,gen_assets}.js|mjs
│   └─ tests/run_tests.js     22 条核心规则单测
├─ traces/
│   ├─ index.json            14 条轨迹的索引（frames / score / digest / sha256 / commit …）
│   ├─ <tag>__<scene>/        v0.1__hall … v0.3__throne（3×4=12）
│   └─ v0.3__fullrun/、v0.3__throne_defeat/   四场景连战整局（scene_id=fullrun）/ 挂机败北（scene_id=throne）
│       ├─ video.mp4         640×360, 30fps, H.264, 无音轨, 帧数 = frames
│       ├─ state.jsonl        逐帧状态快照（每行一帧）
│       ├─ input.json         输入事件 + 逐帧按键
│       ├─ result.json        结局 / 分数 / 评级
│       └─ keyframes/frame_XXXXX.png   首 / 中 / 末 关键帧
├─ reviews/
│   ├─ reviews.jsonl          18 条评审条目
│   ├─ issues/ISSUE-01..03.md 3 条问题复现
│   └─ README.md              字段字典
├─ verification/              本次交付跑过的原始输出（verify-*.txt）
└─ _work/                     录轨迹的临时文件（.gitignore，不入库）
```

## 2. 命名规范

- 目录：`<tag>__<scene_id>`，例如 `v0.2__sink`。`tag ∈ {v0.1, v0.2, v0.3}`，`scene_id ∈ {hall, forge, sink, throne}`。
- 关键帧：`keyframes/frame_%05d.png`（帧号补零 5 位，0 起）。
- 评审：`RV-01` … `RV-16`；问题文档：`ISSUE-01` … `ISSUE-03`。

## 3. 时间对齐规则

- 逻辑步进 60Hz（`tick_hz=60`），视频 30fps（`fps=30`）→ 每 2 tick 采 1 帧：第 `frame` 帧 = 第 `2*frame+1` 个 tick 结束时的状态快照。
- 所有时间戳从同一 `t0 = 0 ms` 起算：`t_ms = round(frame * 1000 / 30)`。
  帧 `i` 的状态 = 第 `2i` 与 `2i+1` 两个 tick 执行完之后；采样时刻与 `t_ms` 的偏差 ≤ 1 个 tick（16.7ms，即 ≤ 0.5 帧），
  视频第 `i` 帧显示的就是这一状态 → 三要素按「帧号相等」对齐，误差 ≤ 1 帧（承诺指标）。
  例：frame 15 → 500 ms；frame 30 → 1000 ms。
- 视频由同样的 640×360 画布逐帧截图后 `ffmpeg -framerate 30` 编码，第 i 张截图 = 第 i 帧
  → 视频帧号 == state.jsonl 的 `frame` 列 == `input.json` 的 `frame` 字段。
- `input.json` 的 `events[].tick` 是 60Hz tick（0 起），`events[].t_ms = round(tick*1000/60)`，
  `events[].frame = floor(tick/2)` —— 表示该 tick 开始生效的按键组合（tick 级权威操作流）。
- 两条额外轨迹：`v0.3__fullrun`（seed 20261229，四场景依序 hall→forge→sink→throne，每场景独立 createSim；
  state 额外带 `scene_index` 1..4，result 带 `scenes[]` 分场景明细，outcome=clear / score 904 / rank S）；
  `v0.3__throne_defeat`（seed 16701，throne 空输入挂机 → 628 帧 defeat）。v0.3 的 12 条场景轨迹之外另计。
- 校验：`python verify.py --align`（单调、t_ms 公式、视频帧数=state 行数=result.frames、
  输入事件落在 [0, frames-1]、ffprobe 实测）。

## 4. 字段字典

### state.jsonl（每行一帧，JSON）

| 字段 | 类型 | 含义 |
|---|---|---|
| `frame` | int | 帧号，0 起，连续 |
| `t_ms` | int | `round(frame*1000/30)` |
| `version` | str | 语义版本 `0.1.0` / `0.2.0` / `0.3.0` |
| `tag` | str | `v0.1` / `v0.2` / `v0.3` |
| `scene_id` | str | `hall` / `forge` / `sink` / `throne` |
| `phase` | str | `combat` / `clear` / `defeat` |
| `score` | int | 当前分数（击杀×10 + 清场 100） |
| `kills` | int | 已击杀敌人数 |
| `player` | obj | `{x, y, hp}`（像素坐标；arena 为 x∈[16,624] y∈[44,336]） |
| `enemies` | array | `[[kind, x, y, hp, state], ...]`；kind = slime/charger/archer/boss |
| `bullets` | array | `[[x, y], ...]` 敌人的弹幕位置 |

### input.json

| 字段 | 含义 |
|---|---|
| `fps` / `tick_hz` / `t0_ms` | 30 / 60 / 0 |
| `events[]` | `{tick, t_ms, frame, keys}`，`keys` 为空格分隔的按下键（`w a s d j k space`），空串 = 全松开 |
| `per_frame_keys[]` | 长度 = frames；每帧第二个 tick 的按键数组。**完整操作流以 `events` 为权威源**（tick 级，含两次 tick 之间的变化） |

### result.json

| 字段 | 含义 |
|---|---|
| `tag` / `version` / `scene_id` / `seed` | 元信息（seed 固定：v0.1=16699, v0.2=16700, v0.3=16701） |
| `frames` / `duration_ms` | 帧数 / `round(frames*1000/30)` |
| `outcome` | `clear` / `defeat` |
| `kills` / `score` / `hp_end` | 击杀 / 总分（含 HP 奖励）/ 结束时 HP |
| `rank` | 仅 v0.3 有：`S`/`A`/`B`/`C` |
| `digest` | `traceDigest(tr)`：state 序列的 FNV-1a 32 位摘要 |

### traces/index.json

`versions[]`（tag → commit）、`scenes[]`、`traces[]` 每项含：
`id, tag, version, commit, scene_id, scene_name, seed, fps, tick_hz, frames, duration_ms, outcome, score, kills, hp_end, rank, digest, input_events, keyframes[], files{ video, state, input, result: {path, bytes, sha256} }`。

## 5. 复现

```
python verify.py --structure        # 结构 + 格式
python verify.py --run              # 三个 tag 逐个 git archive 后 node project/tools/smoke.js
python verify.py --align            # 三要素对齐
python verify.py --locate           # 评审可定位
python verify.py --sources          # 来源与授权
python verify.py --all              # 以上全部
```