// 离线生成一段轨迹的 state/input/result（需要传入对应版本的 dist：node tools/make_trace.js <dist/game.js> <outRoot> <seed>）
const fs = require("fs"), path = require("path");
const distPath = path.resolve(process.argv[2]);
const outRoot = path.resolve(process.argv[3]);
const seed = Number(process.argv[4] || 16699);
const AC = require(distPath);
const tag = AC.GAME_TAG;
for (const sc of AC.SCENE_ORDER) {
  const tr = AC.Trace.recordTrace(sc, seed, 1500);
  const dir = path.join(outRoot, tag + "__" + sc);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "state.jsonl"), tr.states.map(function (s) { return JSON.stringify(s); }).join("\n") + "\n");
  const input = { fps: AC.FPS, tick_hz: AC.TICK_HZ, t0_ms: 0, events: tr.events, per_frame_keys: tr.per_frame_keys };
  fs.writeFileSync(path.join(dir, "input.json"), JSON.stringify(input, null, 1) + "\n");
  const result = Object.assign({ tag: tag, version: AC.GAME_VERSION, scene_id: sc, seed: seed, frames: tr.frames, digest: AC.Trace.traceDigest(tr) }, tr.result);
  fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(result, null, 1) + "\n");
  console.log(tag, sc, "frames", tr.frames, tr.result.outcome, "score", tr.result.score, "rank", tr.result.rank || "-", "digest", AC.Trace.traceDigest(tr));
}