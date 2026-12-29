# ACCEPTANCE_MATRIX — 验收标准逐条对照（clawhunt #16699）

客户验收标准（原文，来自题目 acceptance_criteria）：

1. 交付一套「独立中型项目·游玩轨迹」材料并附结构/格式说明。
2. 工程能运行 / 轨迹三要素可对齐 / 评审可定位到版本场景（按类别取用）。
3. 写明可供量。
4. 附来源与授权说明。

## 1. 交付一套「独立中型项目·游玩轨迹」材料并附结构/格式说明

- 交付位置：仓库根（`traces/index.json` 为总入口）。
- 内容：自研 2D 动作 Roguelite《灰烬回廊》**游玩轨迹** 14 条 = 3 个版本 tag × 4 个场景的 12 条场景轨迹（v0.1 / v0.2 / v0.3 × hall / forge / sink / throne）+ 1 条 v0.3 四场景连战整局 `v0.3__fullrun`（607 帧）+ 1 条 v0.3 挂机败北 `v0.3__throne_defeat`（628 帧）。
  每条：`video.mp4`（640×360 / 30fps / H.264）、`state.jsonl`（逐帧状态）、`input.json`（输入事件 + 逐帧按键）、
  `result.json`（结局/分数/评级）、`keyframes/`（首/中/末 3 张 PNG）。
- 结构/格式说明：`docs/format_spec.md`（目录结构、命名规范、时间对齐规则、字段字典）+ `README.md`。
- 数字：`traces/index.json` → `total_frames: 3033`，`total_duration_ms: 101099`，`traces: 14`。
- 证据：`python verify.py --structure`（结构 + 索引 + sha256 + reviews 字段）

## 2. 工程能运行 / 轨迹三要素可对齐 / 评审可定位到版本场景（按类别取用）

- 工程能运行：`project/`（TypeScript + HTML5 Canvas，无外部运行时依赖）。
  - 构建：`cd project && npm ci && npm run build`（tsc → `dist/game.js`，三个 tag 各自提交了可运行 dist）
  - 冒烟：`node project/tools/smoke.js hall 150` → `SMOKE PASS ... checks=5 failed=0`（含 `first_frame_render`）
  - 单测：`node project/tests/run_tests.js` → `TESTS PASS: 22 passed, 0 failed`
  - 证据：`python verify.py --run`（对 v0.1 / v0.2 / v0.3 逐个 `git archive` 解包后跑 smoke + tests）
- 轨迹三要素可对齐：画面 = video 帧 i；操作 = input.json events[].frame / per_frame_keys[i]；结果 = state.jsonl 第 i 行 + result.json。
  同一 t0=0，`t_ms = round(frame*1000/30)`，误差 ≤ 0.5 帧；三个 tag 的 12 条轨迹全部满足。
  - 证据：`python verify.py --align`（帧连续性 / t_ms 公式 / 事件区间 / result 一致 / ffprobe 帧数=state 行数；fullrun 另查 scene 序列 hall→forge→sink→throne 与 scene_index 1..4）
- 评审可定位到版本场景：`reviews/reviews.jsonl` 18 条，每条 `version`（tag）+ `scene_id` + `frame`（轨迹帧号）
  + `evidence`（存在的文件路径）；3 篇 `reviews/issues/ISSUE-0x.md`。
  - 证据：`python verify.py --locate`（tag/scene 存在、frame 在范围内、t_ms 匹配、evidence 存在、evidence 关键帧号 == frame）

## 3. 写明可供量

- 位置：`AVAILABILITY.md`（+ `README.md` 的「可供量」段）。
- 内容：本单 1 套 = 3 tag × 4 场景的 12 条场景轨迹 + 1 条四场景连战整局 + 1 条挂机败北 = 14 条（3,033 帧 / 101,099 ms）；同类可供量 1–2 套/周；场景数/难度/版本数/轨迹时长可调。

## 4. 附来源与授权说明

- 位置：`SOURCES.md`（逐文件：self-written / generated / recorded / doc + 许可）、`LICENSE`（AI 训练、评测、改写加工、再分发）、
  `docs/compliance.md`（无真实数据 / 无凭证 / 无隐私 / 无第三方素材）。
- 证据：`python verify.py --sources`（LICENSE 授予词、SOURCES 覆盖 assets/src/tools、文档无本地地址/网盘链接）

## 一键全检

```
python verify.py --all
```
期望结尾：`VERIFY ALL: PASS`