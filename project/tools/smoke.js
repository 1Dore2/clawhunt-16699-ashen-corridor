// 冒烟自检：加载 dist/game.js，用固定种子跑一段确定性模拟，打印首帧 ASCII 渲染与摘要。
// 用法: node tools/smoke.js [scene] [frames]
const path = require("path");
const AC = require(path.join(__dirname, "..", "dist", "game.js"));
const scene = process.argv[2] || "hall";
const frames = Number(process.argv[3] || 150);
let fails = 0, checks = 0;
function check(name, ok, detail) {
  checks++;
  if (!ok) { fails++; console.log("[smoke] FAIL " + name + " " + (detail || "")); }
  else console.log("[smoke] ok   " + name + (detail ? " " + detail : ""));
}
console.log("[smoke] build=" + AC.GAME_VERSION + " tag=" + AC.GAME_TAG + " scene=" + scene + " frames=" + frames);
const tr = AC.Trace.recordTrace(scene, 16699, frames);
const tr2 = AC.Trace.recordTrace(scene, 16699, frames);
check("loaded", !!AC.GAME_VERSION, "version=" + AC.GAME_VERSION);
check("frames>0", tr.frames > 0, "frames=" + tr.frames);
const ascii = AC.Trace.asciiFrame(tr.states[0]);
const asciiLines = ascii.split("\n");
const hasPlayer = ascii.indexOf("@") >= 0;
check("first_frame_render", asciiLines.length === 12 && hasPlayer, "rows=" + asciiLines.length + " cols=" + asciiLines[0].length + " has_player=" + hasPlayer);
check("deterministic", AC.Trace.traceDigest(tr) === AC.Trace.traceDigest(tr2), "digest=" + AC.Trace.traceDigest(tr));
check("result_outcome", ["clear", "defeat", "combat"].indexOf(tr.result.outcome) >= 0, "outcome=" + tr.result.outcome);
console.log("[smoke] first_frame ascii (rows 4-7):");
console.log(asciiLines.slice(4, 8).join("\n"));
if (fails === 0) {
  console.log("SMOKE PASS build=" + AC.GAME_VERSION + " scene=" + scene + " frames=" + tr.frames + " checks=" + checks + " failed=0");
  process.exit(0);
} else {
  console.log("SMOKE FAIL checks=" + checks + " failed=" + fails);
  process.exit(1);
}