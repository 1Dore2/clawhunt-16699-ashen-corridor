# reviews/ — 试玩评审

- `reviews.jsonl`：18 条评审条目（12 条按版本×场景 + 4 条跨场景 note + RV-17 整局 fullrun + RV-18 挂机败北）
- `issues/ISSUE-01..03.md`：3 条问题的完整复现文档

## reviews.jsonl 字段字典

| 字段 | 含义 |
|---|---|
| `id` | 评审编号（RV-01 … RV-18） |
| `trace_id` | 可选；引用 traces/index.json 里的非场景轨迹（RV-17 → v0.3__fullrun，RV-18 → v0.3__throne_defeat） |
| `kind` | `player_review` / `issue` / `note` |
| `version` | 游戏版本 tag（`v0.1` / `v0.2` / `v0.3`） |
| `scene_id` | 场景 id（`hall` / `forge` / `sink` / `throne`） |
| `frame` | 引用的轨迹帧号（0 起；必须落在该 version+scene 轨迹的 `0..frames-1` 内） |
| `t_ms` | 该帧对应的时间戳（= round(frame*1000/30)） |
| `severity` | `info` / `minor` / `major` |
| `title` / `body` | 一句话结论 / 依据 |
| `steps` | 复现步骤（文件与帧号） |
| `expected` / `actual` | 期望 / 实际 |
| `evidence` | 证据文件（相对仓库根）。若为关键帧 png，文件名 `frame_%05d.png` 的编号必须 == `frame` |

## 定位校验
`python verify.py --locate` 会检查每条评审：version 是已知 tag、scene_id 在 traces/index.json 里存在、
frame 在对应轨迹的帧数范围内、evidence 文件存在。