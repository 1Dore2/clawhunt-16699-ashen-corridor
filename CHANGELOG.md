# CHANGELOG — 灰烬回廊 Ashen Corridor

## v0.3（tag v0.3，version 0.3.0）— 关卡与结算
- `CAPS.floors = true`：4 场景连战（清场 → 下一场景 → 通关）
- `CAPS.settlement = true`：通关结算界面 + 评级（S/A/B/C，`rankFor`）
- `CAPS.boss = true`：终末王座 Boss「灰烬之王」（260 HP，冲撞 + 10 发环形弹幕交替）
- `result.json` 增加 `rank` 字段

## v0.2（tag v0.2，version 0.2.0）— 战斗与敌人
- `CAPS.skills = true`：K 键 AoE 技能（34 伤害 / 70 半径 / 2.5s 冷却）
- `CAPS.charger = true`：熔铁兽（蓄力 → 冲刺 → 歇）
- `CAPS.archer = true`：沉溺弓手（保持距离 + 2.2s 一发子弹）

## v0.1（tag v0.1，version 0.1.0）— 核心循环
- 玩家：WASD 移动 / J 普攻（18 伤害）/ Space 闪避（0.18s、无敌 0.26s、冷却 1.2s）
- 四场景（hall/forge/sink/throne）基础敌人：slime ×3 / ×4；无技能、无 Boss、无结算
- 60Hz 确定性模拟 + mulberry32 种子 + 机器人可重放轨迹

## 交付包（final commit，main HEAD）
- `traces/`：12 条轨迹（3 tag × 4 场景）：video.mp4 + state.jsonl + input.json + result.json + keyframes
- `reviews/`：16 条评审条目 + 3 篇 ISSUE 复现
- `verify.py`：--structure / --run / --align / --locate / --sources / --all
- README / ACCEPTANCE_MATRIX / SOURCES / LICENSE / AVAILABILITY / docs / versions