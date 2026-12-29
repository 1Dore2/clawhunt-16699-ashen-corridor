# ISSUE-02  sink 沉溺弓手 3 发命中（v0.2 / v0.3，minor）

- version / tag: v0.2（seed 16700）、v0.3（seed 16701）复现
- scene_id: `sink`
- frame / t_ms: v0.2 30 / 167 / 222；v0.3 32 / 112 / 167
- severity: minor

## 现象
`v0.2__sink/state.jsonl`：player.hp `100 → 92 (30) → 84 (167) → 76 (222)`，每次 -8 = 弓手子弹伤害。
`bullets` 数组在 frame 20 首次出现（`bullets.len=1`），弓手每 2.2s 射一发（速度 200，伤害 8）。
`v0.3__sink`：`100 → 92 (32) → 84 (112) → 76 (167)`。清场 224 / 226 帧，`score 216`，v0.3 `rank=A`。

## 期望 / 实际
- 期望：机器人对直线子弹有闪避动作（dash），仍可能吃 1~2 发。
- 实际：3 发全中，HP 100→76。

## 复现
```
node -e "const AC=require('./project/dist/game.js'); const tr=AC.recordTrace('sink', 16701, 1500); console.log(tr.states.filter((s,i,a)=>i&&s.player.hp<a[i-1].player.hp).map(s=>s.frame+':'+s.player.hp).join(' '))"
```
输出 `32:92 112:84 167:76`。

## 关联
- `reviews/reviews.jsonl` 的 `RV-07`（v0.2）、`RV-11`（v0.3）
- 证据帧：`traces/v0.3__sink/keyframes/frame_00113.png`