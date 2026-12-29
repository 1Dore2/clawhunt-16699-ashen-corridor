namespace AC {
  // ============================== 确定性机器人（录轨迹用） ==============================
  export type KeyMap = { [k: string]: boolean };

  export function keysToInput(k: KeyMap): InputState {
    return {
      up: !!k["w"], down: !!k["s"], left: !!k["a"], right: !!k["d"],
      attack: !!k["j"], dash: !!k["space"], skill: !!k["k"]
    };
  }

  export function botKeys(sim: Sim): KeyMap {
    const keys: KeyMap = {};
    if (sim.phase !== "combat") return keys;
    const p = sim.player;
    let tgt: EnemyState = null as any;
    let bd = 1e9;
    for (let i = 0; i < sim.enemies.length; i++) {
      const e = sim.enemies[i];
      if (e.hp <= 0) continue;
      const d = Math.sqrt((e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y));
      if (d < bd) { bd = d; tgt = e; }
    }
    if (!tgt) return keys;
    const dx = tgt.x - p.x, dy = tgt.y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / d, uy = dy / d;

    // 站在熔岩里 → 先往熔岩中心反方向走
    const lava = inHazard(sim.scene, p.x, p.y, "lava");
    if (lava) {
      const cx = lava.x + lava.w / 2, cy = lava.y + lava.h / 2;
      const ex = p.x - cx, ey = p.y - cy;
      if (ex > 0) keys["d"] = true; else if (ex < 0) keys["a"] = true;
      if (ey > 0) keys["s"] = true; else if (ey < 0) keys["w"] = true;
      if (Math.abs(ex) < 2 && Math.abs(ey) < 2) keys["w"] = true;
      return keys;
    }

    if (d < 34 && p.dashCd <= 0) {
      // 近身就往后闪
      keys["space"] = true;
      if (ux > 0) keys["a"] = true; else if (ux < 0) keys["d"] = true;
      if (uy > 0) keys["w"] = true; else if (uy < 0) keys["s"] = true;
      if (!keys["a"] && !keys["d"] && !keys["w"] && !keys["s"]) keys["a"] = true;
      return keys;
    }
    if (d > 46) {
      if (ux > 0.2) keys["d"] = true; else if (ux < -0.2) keys["a"] = true;
      if (uy > 0.2) keys["s"] = true; else if (uy < -0.2) keys["w"] = true;
    }
    if (d <= 56) keys["j"] = true;
    if (CAPS.skills && d <= 62 && p.skillCd <= 0) keys["k"] = true;
    return keys;
  }

  // ============================== 轨迹录制（不依赖 DOM） ==============================
  export interface RecordedTrace {
    scene_id: string; version: string; tag: string; seed: number;
    fps: number; tick_hz: number; frames: number;
    states: any[]; events: any[]; per_frame_keys: string[][];
    result: any;
  }

  export function recordTrace(sceneId: string, seed: number, maxFrames: number): RecordedTrace {
    const sim = createSim(sceneId, seed);
    const states: any[] = [];
    const events: any[] = [];
    const perFrameKeys: string[][] = [];
    let prevSig = "";
    let lastArr: string[] = [];
    let f = 0;
    for (f = 0; f < maxFrames; f++) {
      for (let k = 0; k < 2; k++) {
        const tick = f * 2 + k;
        const keys = botKeys(sim);
        const arr: string[] = [];
        for (const kk in keys) if (keys[kk]) arr.push(kk);
        arr.sort();
        const sig = arr.join("+");
        if (sig !== prevSig) {
          events.push({ tick: tick, t_ms: Math.round(tick * 1000 / TICK_HZ), frame: f, keys: arr.join(" ") });
          prevSig = sig;
        }
        lastArr = arr;
        step(sim, keysToInput(keys));
      }
      states.push(snapshot(sim, f));
      perFrameKeys.push(lastArr);
      if (sim.phase !== "combat") break;
    }
    const frames = states.length;
    const hpEnd = sim.player.hp;
    return {
      scene_id: sceneId, version: GAME_VERSION, tag: GAME_TAG, seed: seed,
      fps: FPS, tick_hz: TICK_HZ, frames: frames,
      states: states, events: events, per_frame_keys: perFrameKeys,
      result: resultOf(sim, frames, hpEnd)
    };
  }

  // ============================== 哈希 / ASCII 首帧 ==============================
  export function fnv1a(s: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    let hex = (h >>> 0).toString(16);
    while (hex.length < 8) hex = "0" + hex;
    return hex;
  }

  export function asciiFrame(s: any): string {
    const sc = sceneById(s.scene_id);
    const cols = 48, rows = 12;
    const grid: string[][] = [];
    for (let r = 0; r < rows; r++) { const row: string[] = []; for (let c = 0; c < cols; c++) row.push("."); grid.push(row); }
    const cell = function (x: number, y: number): number[] {
      const c = Math.max(0, Math.min(cols - 1, Math.floor((x - ARENA.x) / ARENA.w * cols)));
      const r = Math.max(0, Math.min(rows - 1, Math.floor((y - ARENA.y) / ARENA.h * rows)));
      return [r, c];
    };
    for (let i = 0; i < sc.hazards.length; i++) {
      const h = sc.hazards[i];
      const a = cell(h.x, h.y); const b = cell(h.x + h.w - 0.01, h.y + h.h - 0.01);
      const ch = h.kind === "lava" ? "^" : "~";
      for (let r = a[0]; r <= b[0]; r++) for (let c = a[1]; c <= b[1]; c++) grid[r][c] = ch;
    }
    for (let i = 0; i < s.enemies.length; i++) {
      const e = s.enemies[i];
      const rc = cell(e[1], e[2]);
      grid[rc[0]][rc[1]] = e[0].charAt(0).toUpperCase();
    }
    for (let i = 0; i < s.bullets.length; i++) {
      const b = s.bullets[i];
      const rc = cell(b[0], b[1]);
      grid[rc[0]][rc[1]] = "*";
    }
    const pr = cell(s.player.x, s.player.y);
    grid[pr[0]][pr[1]] = "@";
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) lines.push(grid[r].join(""));
    return lines.join("\n");
  }

  export function traceDigest(tr: RecordedTrace): string {
    let h = 0x811c9dc5;
    const feed = function (s: string): void {
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    };
    for (let i = 0; i < tr.states.length; i++) feed(JSON.stringify(tr.states[i]) + "\n");
    return ((h >>> 0).toString(16)).padStart(8, "0");
  }
}

namespace AC {
  // ============================== 额外轨迹：整局（四场景连战）/ 败北（挂机） ==============================
  export function recordIdleTrace(sceneId: string, seed: number, maxFrames: number): RecordedTrace {
    const sim = createSim(sceneId, seed);
    const states: any[] = []; const events: any[] = []; const perFrameKeys: string[][] = [];
    const zero = emptyInput();
    events.push({ tick: 0, t_ms: 0, frame: 0, keys: "" });
    let f = 0;
    for (f = 0; f < maxFrames; f++) {
      for (let k = 0; k < 2; k++) step(sim, zero);
      states.push(snapshot(sim, f));
      perFrameKeys.push([]);
      if (sim.phase !== "combat") break;
    }
    const frames = states.length;
    return { scene_id: sceneId, version: GAME_VERSION, tag: GAME_TAG, seed: seed,
      fps: FPS, tick_hz: TICK_HZ, frames: frames, states: states, events: events,
      per_frame_keys: perFrameKeys, result: resultOf(sim, frames, sim.player.hp) };
  }

  export function recordFullRun(seed: number, maxFramesPerScene: number): RecordedTrace {
    const states: any[] = []; const events: any[] = []; const perFrameKeys: string[][] = [];
    let gframe = 0; let prevSig = ""; let lastArr: string[] = [];
    const scene_results: any[] = [];
    let totalKills = 0; let totalScore = 0; let clearedAll = true; let finalHp = 0;
    for (let si = 0; si < SCENE_ORDER.length; si++) {
      const sid = SCENE_ORDER[si];
      const sim = createSim(sid, seed);
      let f = 0;
      for (f = 0; f < maxFramesPerScene; f++) {
        for (let k = 0; k < 2; k++) {
          const tick = gframe * 2 + k;
          const keys = botKeys(sim);
          const arr: string[] = [];
          for (const kk in keys) if (keys[kk]) arr.push(kk);
          arr.sort();
          const sig = arr.join("+");
          if (sig !== prevSig) {
            events.push({ tick: tick, t_ms: Math.round(tick * 1000 / TICK_HZ), frame: gframe, keys: arr.join(" ") });
            prevSig = sig;
          }
          lastArr = arr;
          step(sim, keysToInput(keys));
        }
        const sn = snapshot(sim, gframe);
        sn.scene_index = si + 1;
        states.push(sn);
        perFrameKeys.push(lastArr);
        gframe++;
        if (sim.phase !== "combat") break;
      }
      const hpEnd = Math.max(0, Math.round(sim.player.hp));
      const sscore = sim.score + (sim.phase === "clear" ? hpEnd : 0);
      scene_results.push({ scene_id: sid, frames: f + 1, outcome: sim.phase, kills: sim.kills, score: sscore, hp_end: hpEnd });
      totalKills += sim.kills; totalScore += sscore; finalHp = hpEnd;
      if (sim.phase !== "clear") { clearedAll = false; break; }
    }
    const frames = states.length;
    const res: any = { outcome: clearedAll ? "clear" : "defeat", frames: frames,
      duration_ms: Math.round(frames * 1000 / FPS), kills: totalKills, score: totalScore,
      hp_end: finalHp, cleared: clearedAll, scenes: scene_results };
    if (CAPS.settlement) res.rank = rankFor(clearedAll, totalScore, finalHp);
    return { scene_id: "fullrun", version: GAME_VERSION, tag: GAME_TAG, seed: seed,
      fps: FPS, tick_hz: TICK_HZ, frames: frames, states: states, events: events,
      per_frame_keys: perFrameKeys, result: res };
  }
}

namespace AC {
  export namespace Trace {
    export const recordTrace = AC.recordTrace;
    export const asciiFrame = AC.asciiFrame;
    export const traceDigest = AC.traceDigest;
    export const botKeys = AC.botKeys;
    export const keysToInput = AC.keysToInput;
    export const recordIdleTrace = AC.recordIdleTrace;
    export const recordFullRun = AC.recordFullRun;
  }
}