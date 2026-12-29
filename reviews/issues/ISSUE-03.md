# ISSUE-03  v0.1 四个场景全是烬蛆，难度曲线未铺开（v0.1，info）

- version / tag: v0.1（seed 16699）
- scene_id: 全部四个（hall/forge/sink/throne）
- severity: info（设计观察，非缺陷）

## 现象
v0.1 能力位：`CAPS = {skills:false, charger:false, archer:false, floors:false, settlement:false, boss:false}`。
`spawnList()` 在 v0.1 对 forge/sink/throne 全部降级为 4 只 slime（hall 3 只）。
四条轨迹 HP 全程 100：hall 104 帧、forge 171、sink 155、throne 132。
v0.2 起才出现 charger / archer；v0.3 才出现 boss。

## 期望 / 实际
- 期望（作为 v0.1 里程碑）：只有基础动作与一种敌人 → 可清场。
- 实际：符合里程碑定义，但作为「困难」难度演示不够。

## 关联
- `reviews/reviews.jsonl` 的 `RV-01..RV-04`