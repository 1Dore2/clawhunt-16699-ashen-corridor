# 《灰烬回廊》Ashen Corridor — 设计草案 (GDD)

> 自研 2D 动作 Roguelite，TypeScript 编写，HTML5 Canvas 渲染，无外部运行时依赖。
> 本文件对应 v0.3 能力集；三个里程碑 tag 的能力开关见 `src/core/version.ts` 的 `CAPS`。

## 1. 核心循环

```
进场（场景 hall/forge/sink/throne） → 清场（击杀全部敌人） → [v0.3+] 进入下一场景
        ↑                                   ↓
        └──── 死亡 → defeat（重开） ←── 4 场景全清 → 结算（评分 + 评级 S/A/B/C）
```

- 操作：`WASD` 移动，`J` 普攻，`K` 技能（v0.2+），`Space` 闪避（带 0.26s 无敌帧），`1-4` 切场景，`R` 重开。
- 单局目标：在 4 个场景里靠走位、普攻与闪避清掉所有敌人；v0.3 起通关后按分数与剩余 HP 给评级。

## 2. 数值表

玩家：HP 100，移速 150 px/s，闪避 0.18s / 速度 520 / 冷却 1.2s / 无敌 0.26s；
普攻 18 伤害 / 冷却 0.28s / 范围 54；技能 34 伤害 / 冷却 2.5s / 半径 70（v0.2+）。

| 敌人 | HP | 接触/弹幕伤害 | 速度 | 行为 |
|---|---|---|---|---|
| 烬蛆 slime | 30 | 8 | 46 | 直线追人，接触后 0.8s 冷却 |
| 熔铁兽 charger (v0.2+) | 52 | 14 | 62（冲 320） | 近 190 蓄力 0.55s → 冲 0.36s → 歇 0.8s |
| 沉溺弓手 archer (v0.2+) | 26 | 8（子弹） | 70 | 保持 140~240 距离，每 2.2s 射一发（200 速度） |
| 灰烬之王 boss (v0.3+) | 260 | 16 接触 / 10 弹幕 | 52（冲 330） | 冲撞（0.65s 蓄力）与 10 发环形弹幕交替 |

环境：熔岩（forge）→ 站在里面每 0.45s -8 HP；水面（sink）→ 玩家移速 150→90。

## 3. 四个场景

| # | scene_id | 名称 | 特色 | 敌人（v0.3 / 早期版本降级） |
|---|---|---|---|---|
| 1 | hall | 灰烬前厅 | 无机关，教学 | 3×slime |
| 2 | forge | 熔炉回廊 | 2 片熔岩（210,176,130×30 / 430,96,30×130） | 2×slime + 2×charger（早期：4×slime） |
| 3 | sink | 沉没回廊 | 1 片水区（190,120,260×170）减速 | 2×slime + 2×archer（早期：4×slime） |
| 4 | throne | 终末王座 | Boss | boss（v0.2：2×slime+2×charger；v0.1：4×slime） |

## 4. 状态机

- 场景相位 `phase`: `combat` → `clear`（敌人清空）/ `defeat`（玩家 HP ≤ 0）
- 敌人状态 `st`: `approach` → `tele`（蓄力）→ `dash` → `rest` → `approach`；archer 常驻 `approach`；
  boss 额外有 `ring`（环形弹幕释放）。
- 玩家计时器：`atkCd`、`dashCd`、`dashT`、`inv`、`skillCd`，均在 `step(sim, input)` 里按 1/60s 步进。

## 5. 评分与评级（v0.3+）

- `sim.score` = 击杀数×10 + 清场 100
- `result.score` = `sim.score` + 清场时剩余 HP
- `rankFor(cleared, score, hp)`：S = score≥200 且 hp≥80；A = score≥180；B = score≥100；C = 其它；未清场为 `-`

## 6. 版本里程碑

| tag | 版本 | 能力（CAPS） |
|---|---|---|
| v0.1 | 0.1.0 | 移动 / 普攻 / 闪避 + 四场景基础 slime；无技能、无 charger/archer、无 boss、无结算 |
| v0.2 | 0.2.0 | + K AoE 技能、+ charger / archer |
| v0.3 | 0.3.0 | + 四场景连战（floors）、+ boss、+ 结算与评级（settlement） |

## 7. 确定性

- 固定 1/60s 逻辑步进（`TICK_HZ=60`），录轨迹时每 2 tick 采 1 帧（30fps）。
- `makeRng(seed)` = mulberry32；同 seed / 同输入 → 同状态序列（`Trace.traceDigest` 可复算）。
- 机器人 `botKeys(sim)` 只读当前状态，不依赖时钟 → 轨迹可重放。