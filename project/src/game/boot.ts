namespace AC {
  export function boot(canvas: any): void {
    const ctx = canvas.getContext("2d");
    const keys: { [k: string]: boolean } = {};
    let sceneIdx = 0;
    let sim: Sim = createSim(SCENE_ORDER[0], 16699);
    let frame = 0;
    let acc = 0;
    let last = 0;
    let clearTimer = 0;
    let settlement: any = null;
    let totalScore = 0;
    let clearedCount = 0;

    function loadScene(i: number): void {
      sceneIdx = i; sim = createSim(SCENE_ORDER[i], 16699 + i); frame = 0; clearTimer = 0;
    }
    window.addEventListener("keydown", function (ev: any) {
      const k = String(ev.key).toLowerCase();
      keys[k === " " ? "space" : k] = true;
      if (k === "r") { settlement = null; totalScore = 0; clearedCount = 0; loadScene(0); }
      if (k === "enter" && settlement) { settlement = null; totalScore = 0; clearedCount = 0; loadScene(0); }
      if (k >= "1" && k <= "4") { const i = Number(k) - 1; if (i < SCENE_ORDER.length) { settlement = null; loadScene(i); } }
      if (k === " " || k === "arrowup" || k === "arrowdown" || k === "arrowleft" || k === "arrowright") ev.preventDefault();
    });
    window.addEventListener("keyup", function (ev: any) {
      const k = String(ev.key).toLowerCase();
      keys[k === " " ? "space" : k] = false;
    });

    function loop(ts: number): void {
      if (!last) last = ts;
      acc += Math.min(100, ts - last); last = ts;
      while (acc >= 1000 / 60) {
        acc -= 1000 / 60;
        if (sim.phase === "combat" && !settlement) {
          const kk: KeyMap = { w: keys["w"] || keys["arrowup"], s: keys["s"] || keys["arrowdown"],
            a: keys["a"] || keys["arrowleft"], d: keys["d"] || keys["arrowright"],
            j: keys["j"], k: keys["k"], space: keys["space"] };
          step(sim, keysToInput(kk));
        }
      }
      if (sim.phase === "clear" && !settlement) {
        clearTimer += 16.7;
        if (clearTimer > 1200) {
          totalScore += sim.score; clearedCount += 1;
          if (CAPS.floors && sceneIdx >= SCENE_ORDER.length - 1) {
            settlement = { score: totalScore, rank: rankFor(true, totalScore, sim.player.hp) };
            drawSettlement(settlement);
          } else { loadScene((sceneIdx + 1) % SCENE_ORDER.length); }
        }
      }
      if (!settlement) {
        const snap = snapshot(sim, frame);
        snap.rank = CAPS.settlement && sim.phase === "clear" ? rankFor(true, sim.score + Math.round(sim.player.hp), sim.player.hp) : undefined;
        draw(ctx, snap);
        frame += 1;
      }
      requestAnimationFrame(loop);
    }

    function drawSettlement(st: any): void {
      ctx.fillStyle = "#0b0a12"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 36px 'Microsoft YaHei', system-ui, sans-serif";
      ctx.fillText("通关结算 · RUN COMPLETE", 120, 130);
      ctx.fillStyle = "#f7f3ff"; ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillText("总分 " + st.score + "   评级 " + st.rank, 210, 180);
      if (CAPS.settlement) { ctx.fillStyle = "#cfc8e6"; ctx.font = "16px 'Microsoft YaHei', system-ui, sans-serif"; ctx.fillText("按 Enter 或 R 再来一局", 230, 230); }
    }

    loadScene(0);
    draw(ctx, snapshot(sim, 0));
    requestAnimationFrame(loop);
  }
}

namespace AC {
  // Node 环境下的冒烟/轨迹工具用：require('dist/game.js') 拿到 AC 命名空间
  declare const module: any;
  if (typeof module !== "undefined" && module.exports) { module.exports = AC; }
}
