// 核心规则单测（node tests/run_tests.js）
const path = require("path");
const AC = require(path.join(__dirname, "..", "dist", "game.js"));
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log("ok   " + name + (detail ? "  " + detail : "")); }
  else { fail++; console.log("FAIL " + name + "  " + (detail || "")); }
}
// 1 rng 确定性
{
  const a = AC.makeRng(42), b = AC.makeRng(42);
  let same = true;
  for (let i = 0; i < 5; i++) if (a() !== b()) same = false;
  ok("rng deterministic", same);
}
// 2 初始场景
{
  const s = AC.createSim("hall", 1);
  ok("hall 3 enemies", s.enemies.length === 3, "n=" + s.enemies.length);
  ok("player hp 100", s.player.hp === 100);
  ok("player start", s.player.x === 100 && s.player.y === 290, s.player.x + "," + s.player.y);
}
// 3 快照时间基
{
  const s = AC.createSim("hall", 1);
  const sn = AC.snapshot(s, 0);
  ok("snapshot t0", sn.t_ms === 0 && sn.frame === 0);
  ok("snapshot meta", sn.version === AC.GAME_VERSION && sn.tag === AC.GAME_TAG && sn.scene_id === "hall");
}
// 4 ascii 首帧
{
  const s = AC.createSim("hall", 1);
  const a = AC.asciiFrame(AC.snapshot(s, 0));
  const rows = a.split("\n");
  ok("ascii 12 rows", rows.length === 12, "rows=" + rows.length);
  ok("ascii has player", a.indexOf("@") >= 0);
}
// 5 评级
{
  ok("rank S", AC.rankFor(true, 230, 100) === "S");
  ok("rank A", AC.rankFor(true, 200, 60) === "A");
  ok("rank B", AC.rankFor(true, 120, 10) === "B");
  ok("rank C", AC.rankFor(true, 50, 10) === "C");
  ok("rank none", AC.rankFor(false, 999, 100) === "-");
}
// 6 攻击伤害
{
  const s = AC.createSim("hall", 1);
  const e = s.enemies[0];
  e.x = s.player.x + 20; e.y = s.player.y;
  const inp = AC.emptyInput(); inp.attack = true;
  AC.step(s, inp);
  ok("light attack 18 dmg", e.hp === 12, "hp=" + e.hp);
}
// 7 击杀计分
{
  const s = AC.createSim("hall", 1);
  const e = s.enemies[0];
  e.hp = 5; e.x = s.player.x + 20; e.y = s.player.y;
  const inp = AC.emptyInput(); inp.attack = true;
  AC.step(s, inp);
  ok("kill counted", s.kills === 1 && s.score === 10, "kills=" + s.kills + " score=" + s.score);
}
// 8 闪避冷却
{
  const s = AC.createSim("hall", 1);
  const inp = AC.emptyInput(); inp.right = true; inp.dash = true;
  AC.step(s, inp);
  ok("dash cd set", s.player.dashCd > 0 && s.player.dashT > 0, "cd=" + s.player.dashCd.toFixed(2));
}
// 9 熔岩伤害
{
  const s = AC.createSim("forge", 1);
  const h = s.scene.hazards[0];
  s.player.x = h.x + h.w / 2; s.player.y = h.y + h.h / 2;
  const hp0 = s.player.hp;
  AC.step(s, AC.emptyInput());
  ok("lava hurts", s.player.hp < hp0, "hp=" + s.player.hp);
}
// 10 危险区判定
{
  const sc = AC.sceneById("forge");
  ok("inHazard lava", !!AC.inHazard(sc, sc.hazards[0].x + 1, sc.hazards[0].y + 1, "lava"));
  ok("inHazard miss", !AC.inHazard(sc, 20, 20, "lava"));
}
// 11 轨迹确定性
{
  const t1 = AC.Trace.recordTrace("hall", 16699, 400);
  const t2 = AC.Trace.recordTrace("hall", 16699, 400);
  ok("trace deterministic", AC.Trace.traceDigest(t1) === AC.Trace.traceDigest(t2), AC.Trace.traceDigest(t1));
  ok("trace ends", t1.result.outcome === "clear" || t1.result.outcome === "defeat", t1.result.outcome);
}
// 12 四场景都能被机器人打通
{
  let allClear = true; const det = [];
  for (const sc of AC.SCENE_ORDER) {
    const tr = AC.Trace.recordTrace(sc, 16699, 1200);
    if (tr.result.outcome !== "clear") allClear = false;
    det.push(sc + ":" + tr.frames);
  }
  ok("all scenes clear by bot", allClear, det.join(" "));
}
console.log("TESTS " + (fail === 0 ? "PASS" : "FAIL") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail === 0 ? 0 : 1);