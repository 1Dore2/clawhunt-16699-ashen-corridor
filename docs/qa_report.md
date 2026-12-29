# 独立质检报告（新会话 QA）+ 处置记录

- 质检方式：另起一个全新会话（不带交付会话上下文），只给订单原文 + 投标承诺，让它读仓库并跑 verify。
- 质检结论（首轮）：**62/100**（结构 9/10、可复现 8/10、对齐 7/10、评审定位 6/10、来源授权 9/10）
  实跑：structure 269/269、run 27/27、align 192/192、locate 129/129、sources 23/23，合计 640/640。
- QA 一句话结论：包装、授权与机器校验扎实，但体量（707 行 TS / 约 60 秒轨迹 / 全通关）对“中型·困难”偏小。

## QA 硬伤 → 处置

| # | QA 结论 | 级别 | 处置 |
|---|---|---|---|
| 1 | 体量小：707 行 TS、12 条轨迹 1798 帧、全部 clear、无失败分支 | blocker | 新增 2 条整局轨迹：`v0.3__fullrun`（四场景连战 607 帧 / 20.2s，scene_index 1→4）+ `v0.3__throne_defeat`（挂机 628 帧 → defeat）；总 14 条 / 3033 帧 / 101,099 ms。代码体量（约 750 行 TS）未变，仍如实标注为“独立中型项目（困难）”的自评级规模（见 README「规模说明」） |
| 2 | 14/16 条评审 evidence 帧号对不上 | major | 全部改为 `keyframes/frame_%05d.png` 且编号 == `frame`；verify --locate 新增「evidence 帧号 == frame」检查 |
| 3 | v0.3 “四场景连战/floors” 未进轨迹 | major | `v0.3__fullrun` 提供连续 4 场景 state（scene_id 逐段切换、scene_index 1..4、result.scenes[] 明细） |
| 4 | 版本历史薄（v0.1→v0.2→v0.3 各只改 version.ts + dist） | major | 保留 CAPS 能力开关方案（每版本真实切换行为，有 12 条轨迹实证）；已在 GDD/CHANGELOG 明说机制，README 加「版本说明」 |
| 5 | 对齐文案 “≤0.5 帧” 自相矛盾 | minor | 改为：帧 i 含 tick 2i/2i+1，采样偏差 ≤16.7ms（0.5 帧），按帧号对齐承诺 ≤1 帧；events 为 tick 级权威操作流 |
| 6 | 无干净环境 npm ci && npm run build 实测 | minor | 已做：`git archive HEAD` → 临时目录 → `npm ci` → `npm run build` → `npm test` → `npm run smoke`，日志在 `verification/build_clean.txt` |
| 7 | RV-14 次数表述含混 | minor | 改为：首击 frame 50，其后 107/121/135/149 四次间隔（合计 5 次 −8） |

## 仍未消、如实说明

- 代码体量约 750 行（TS），场景 4 个、敌人 4 种、Boss 1 个，属于「单机可玩 + 可复算轨迹」的最小完整形态，
  客户若要求更大体量（更多敌人/关卡/系统），可在同流水线按 `AVAILABILITY.md` 扩量。
- v0.1→v0.2→v0.3 的差异通过 `CAPS` 能力开关实现（同一套代码 3 个可运行快照），不是 3 次大的重写。