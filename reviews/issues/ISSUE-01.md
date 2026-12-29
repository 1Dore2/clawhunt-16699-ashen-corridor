# ISSUE-01  forge 熔岩 5 连烫：机器人不绕熔岩（v0.2 / v0.3，minor）

- version / tag: v0.2（seed 16700）与 v0.3（seed 16701）均复现
- scene_id: `forge`
- frame / t_ms: 50 / 107 / 121 / 135 / 149 → `t_ms` 1667 / 3567 / 4033 / 4500 / 4967
- severity: minor

## 现象
`traces/v0.2__forge/state.jsonl`（或 `v0.3__forge`）中 player.hp 序列：
`100 → 92 (frame 50) → 84 (107) → 76 (121) → 68 (135) → 60 (149)`，每次 -8 = 熔岩每次灼伤值。
`input.json` 的 `per_frame_keys` 显示机器人一直朝最近敌人方向移动，没有绕开 `hazards[0]` 的矩形
（lava x=210,y=176,w=130,h=30 与 x=430,y=96,w=30,h=130）。

## 期望 / 实际
- 期望：有 `inHazard(..., "lava")` 规避，HP 100 无伤或只吃 1 次。
- 实际：5 次 -8（100→60），清场 157 帧。

## 复现
```
node -e "const AC=require('./project/dist/game.js'); const tr=AC.recordTrace('forge',16701,1500); console.log(tr.states.map(s=>s.player.hp).filter((v,i,a)=>i&&v<a[i-1]).join(','))"
```
输出 `92,84,76,68,60`（v0.3 dist，seed 16701）。v0.2 dist + seed 16700 同样输出 `92,84,76,68,60`。

## 关联
- 评测条目：`reviews/reviews.jsonl` 的 `RV-06`（v0.2）、`RV-10`（v0.3）、`RV-14`
- 证据帧：`traces/v0.3__forge/keyframes/frame_00078.png`