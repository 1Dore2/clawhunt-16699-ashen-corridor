# 灰烬回廊 Ashen Corridor — ClawHunt #16699「B3 游玩轨迹·独立中型项目·困难·#07687」

自研 2D 动作 Roguelite（TypeScript + HTML5 Canvas，轻量引擎，**无外部运行时依赖**）的
**游玩轨迹** 交付包：3 个版本 tag × 4 个场景 = 12 条「画面·操作·结果」按时间对齐的录制，
附带可运行工程、版本历史、试玩评审与五项自检脚本。

## 目录

| 路径 | 内容 |
|---|---|
| `project/` | 可运行工程：`src/core/{sim,trace,version}.ts`、`src/render/render.ts`、`src/game/boot.ts`、`dist/game.js`、`index.html`、`assets/`、`design/gdd.md`、`tools/`、`tests/` |
| `traces/` | 12 条轨迹：`v0.1__hall` … `v0.3__throne`；每条 video.mp4 + state.jsonl + input.json + result.json + keyframes/；入口 `traces/index.json` |
| `reviews/` | `reviews.jsonl` 16 条评审 + `issues/ISSUE-01..03.md` + `README.md`（字段字典） |
| `versions/VERSIONS.json` | tag → commit → 能力开关 → 构建/运行命令 |
| `docs/format_spec.md` | 结构 / 格式 / 时间对齐规则 / 字段字典 |
| `docs/compliance.md`、`SOURCES.md`、`LICENSE` | 合规、逐文件来源、授权（含 AI 训练与评测） |
| `AVAILABILITY.md` | 可供量：本单 1 套（12 条轨迹），同类 1–2 套/周 |
| `ACCEPTANCE_MATRIX.md` | 4 条验收标准逐条 → 交付位置 + 证据 |
| `verify.py` | 自检：`--structure / --run / --align / --locate / --sources / --all` |
| `verification/` | 本次交付运行 verify 的原始输出 |

## 版本历史（3 个可运行里程碑 tag）

| tag | version | 里程碑 | 能力 |
|---|---|---|---|
| v0.1 | 0.1.0 | 核心循环 | 移动 / 普攻 / 闪避 + 四场景基础 slime |
| v0.2 | 0.2.0 | 战斗与敌人 | + K 技能 AoE + 熔铁兽 charger + 沉溺弓手 archer |
| v0.3 | 0.3.0 | 关卡与结算 | + 四场景连战 + Boss 灰烬之王 + 通关评分评级 |

完整 commit 与能力开关见 `versions/VERSIONS.json`；设计与数值表见 `project/design/gdd.md`。

## 轨迹数据（每条）

| 文件 | 说明 |
|---|---|
| `video.mp4` | 640×360, 30fps, H.264, 无音轨；帧数 = `frames`（由同一确定性状态逐帧渲染） |
| `state.jsonl` | 每行一帧：`frame, t_ms, version, tag, scene_id, phase, score, kills, player{x,y,hp}, enemies[[kind,x,y,hp,st]], bullets[[x,y]]` |
| `input.json` | `fps=30, tick_hz=60, t0_ms=0`；`events[{tick,t_ms,frame,keys}]` + `per_frame_keys[]` |
| `result.json` | `tag, version, scene_id, seed, frames, duration_ms, outcome(clear/defeat), kills, score, hp_end, rank(v0.3), digest` |
| `keyframes/frame_%05d.png` | 首 / 中 / 末 三张关键帧 |

时间对齐规则：逻辑 60Hz，每 2 tick 采 1 帧（30fps）；`t_ms = round(frame*1000/30)`（误差 ≤0.5 帧）；
视频第 i 张截图 = state 第 i 行 = input 的 `frame=i`。

## 复现命令

```
python verify.py --all          # 结构 + 三个 tag 运行 + 对齐 + 评审定位 + 来源授权
cd project && npm ci && npm run build && npm run smoke && npm test
node project/tools/smoke.js hall 150          # SMOKE PASS ...
node project/tests/run_tests.js               # TESTS PASS: 22 passed, 0 failed
```

## 可供量

本单 1 套 = 3 版本 × 4 场景 = 12 条轨迹（1,798 帧 / 59,933 ms）；同类可供量 **1–2 套/周**，
场景数 / 难度 / 版本数 / 轨迹时长可按客户要求调整。详见 `AVAILABILITY.md`。

## 来源与授权

- 全部代码、素材、轨迹、评审为本单新写 / 自生成 / 自录制，无第三方代码或素材；逐文件清单见 `SOURCES.md`。
- 授权客户与 ClawHunt 用于 AI 模型训练与评测，并允许改写加工、再分发；详见 `LICENSE`。
- 不含真实生产数据、凭证、个人隐私。