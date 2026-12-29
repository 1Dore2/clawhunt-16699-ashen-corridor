namespace AC {
  // ============================== 常量 ==============================
  export const TICK_HZ = 60;
  export const FPS = 30;
  export const DT = 1 / 60;
  export const ARENA = { x: 16, y: 44, w: 608, h: 292 };
  export const P_RADIUS = 10;
  export const SCENE_ORDER = ["hall", "forge", "sink", "throne"];

  export type EnemyKind = "slime" | "charger" | "archer" | "boss";
  export interface HazardDef { kind: "lava" | "water"; x: number; y: number; w: number; h: number; }
  export interface SceneDef {
    id: string; name: string; nameEn: string;
    theme: { bg: string; floor: string; wall: string; accent: string };
    hazards: HazardDef[];
  }

  export const SCENES: SceneDef[] = [
    { id: "hall", name: "灰烬前厅", nameEn: "Ashen Hall",
      theme: { bg: "#141024", floor: "#211a36", wall: "#3b2f63", accent: "#f2b45a" }, hazards: [] },
    { id: "forge", name: "熔炉回廊", nameEn: "Forge Gallery",
      theme: { bg: "#1c0f0e", floor: "#2c1a15", wall: "#5a2a1a", accent: "#ff8a3d" },
      hazards: [ { kind: "lava", x: 210, y: 176, w: 130, h: 30 }, { kind: "lava", x: 430, y: 96, w: 30, h: 130 } ] },
    { id: "sink", name: "沉没回廊", nameEn: "Sunken Gallery",
      theme: { bg: "#07131c", floor: "#0f2230", wall: "#1e4258", accent: "#5fd0ff" },
      hazards: [ { kind: "water", x: 190, y: 120, w: 260, h: 170 } ] },
    { id: "throne", name: "终末王座", nameEn: "Final Throne",
      theme: { bg: "#0d0710", floor: "#1a0f1c", wall: "#3a1a3a", accent: "#d46bff" }, hazards: [] }
  ];

  export function sceneById(id: string): SceneDef {
    for (let i = 0; i < SCENES.length; i++) if (SCENES[i].id === id) return SCENES[i];
    return SCENES[0];
  }

  export interface EnemyStat { hp: number; dmg: number; speed: number; }
  export const ESTAT: { [k: string]: EnemyStat } = {
    slime:   { hp: 30,  dmg: 8,  speed: 46 },
    charger: { hp: 52,  dmg: 14, speed: 62 },
    archer:  { hp: 26,  dmg: 0,  speed: 70 },
    boss:    { hp: 260, dmg: 16, speed: 52 }
  };

  export const PLAYER = { maxHp: 100, speed: 150, dashSpeed: 520, dashTime: 0.18, dashCd: 1.2,
    atkDmg: 18, atkCd: 0.28, atkRange: 54, skillDmg: 34, skillCd: 2.5, skillRange: 70 };

  // ============================== 随机数 ==============================
  export function makeRng(seed: number): () => number {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ============================== 场景刷怪 ==============================
  export interface SpawnDef { k: EnemyKind; x: number; y: number; }

  export function playerStart(sceneId: string): { x: number; y: number } {
    if (sceneId === "hall") return { x: 100, y: 290 };
    if (sceneId === "forge") return { x: 84, y: 300 };
    if (sceneId === "sink") return { x: 320, y: 312 };
    return { x: 100, y: 300 };
  }

  export function spawnList(sceneId: string): SpawnDef[] {
    const slime = (x: number, y: number): SpawnDef => ({ k: "slime", x: x, y: y });
    const charger = (x: number, y: number): SpawnDef => ({ k: "charger", x: x, y: y });
    const archer = (x: number, y: number): SpawnDef => ({ k: "archer", x: x, y: y });
    if (sceneId === "hall") {
      return [ slime(300, 120), slime(430, 200), slime(530, 110) ];
    }
    if (sceneId === "forge") {
      if (CAPS.charger) return [ slime(280, 90), slime(480, 250), charger(560, 120), charger(340, 300) ];
      return [ slime(280, 90), slime(480, 250), slime(560, 120), slime(340, 300) ];
    }
    if (sceneId === "sink") {
      if (CAPS.archer) return [ slime(120, 84), slime(540, 300), archer(560, 84), archer(120, 300) ];
      return [ slime(120, 84), slime(540, 300), slime(560, 84), slime(120, 300) ];
    }
    // throne
    if (CAPS.boss) return [ { k: "boss", x: 470, y: 130 } ];
    if (CAPS.charger) return [ slime(300, 100), slime(470, 120), charger(560, 260), charger(320, 300) ];
    return [ slime(300, 100), slime(470, 120), slime(560, 260), slime(320, 300) ];
  }

  // ============================== 状态 ==============================
  export interface PlayerState {
    x: number; y: number; hp: number; maxHp: number;
    fx: number; fy: number;
    atkCd: number; dashCd: number; dashT: number; inv: number; skillCd: number;
    dvx: number; dvy: number;
  }
  export interface EnemyState {
    id: number; k: EnemyKind; x: number; y: number; hp: number; maxHp: number;
    st: string; t: number; cd: number; vx: number; vy: number; flash: number; dir: number;
  }
  export interface BulletState { x: number; y: number; vx: number; vy: number; dmg: number; ttl: number; }
  export interface Sim {
    sceneId: string; scene: SceneDef; seed: number; rng: () => number;
    tick: number; player: PlayerState; enemies: EnemyState[]; bullets: BulletState[];
    phase: string; score: number; kills: number; nextId: number; hazardCd: number;
  }

  export function createSim(sceneId: string, seed: number): Sim {
    const sim: Sim = {
      sceneId: sceneId, scene: sceneById(sceneId), seed: seed, rng: makeRng(seed),
      tick: 0, player: null as any, enemies: [], bullets: [],
      phase: "combat", score: 0, kills: 0, nextId: 0, hazardCd: 0
    };
    const ps = playerStart(sceneId);
    sim.player = { x: ps.x, y: ps.y, hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, fx: 1, fy: 0,
      atkCd: 0, dashCd: 0, dashT: 0, inv: 0, skillCd: 0, dvx: 0, dvy: 0 };
    const list = spawnList(sceneId);
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const hp = ESTAT[d.k].hp;
      sim.nextId += 1;
      sim.enemies.push({ id: sim.nextId, k: d.k, x: d.x, y: d.y, hp: hp, maxHp: hp,
        st: "approach", t: 0, cd: 0.35 + sim.rng() * 0.5, vx: 0, vy: 0, flash: 0,
        dir: sim.rng() < 0.5 ? 1 : -1 });
    }
    return sim;
  }

  // ============================== 工具 ==============================
  export function inHazard(scene: SceneDef, x: number, y: number, kind: string): HazardDef | null {
    for (let i = 0; i < scene.hazards.length; i++) {
      const h = scene.hazards[i];
      if (h.kind === kind && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }
  function clamp(v: number, a: number, b: number): number { return v < a ? a : (v > b ? b : v); }
  function dist(ax: number, ay: number, bx: number, by: number): number { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  export function r1(v: number): number { return Math.round(v * 10) / 10; }
  export function r2(v: number): number { return Math.round(v * 100) / 100; }

  // ============================== 伤害 ==============================
  function damageEnemy(sim: Sim, e: EnemyState, dmg: number): void {
    if (e.hp <= 0) return;
    e.hp -= dmg; e.flash = 0.12;
    if (e.hp <= 0) { e.hp = 0; sim.kills += 1; sim.score += 10; }
  }
  function hurtPlayer(sim: Sim, dmg: number): void {
    const p = sim.player;
    if (p.inv > 0 || sim.phase !== "combat") return;
    p.hp -= dmg; p.inv = 0.45;
    if (p.hp <= 0) { p.hp = 0; sim.phase = "defeat"; }
  }

  // ============================== 主步进 ==============================
  export interface InputState {
    up: boolean; down: boolean; left: boolean; right: boolean;
    attack: boolean; dash: boolean; skill: boolean;
  }
  export function emptyInput(): InputState {
    return { up: false, down: false, left: false, right: false, attack: false, dash: false, skill: false };
  }

  export function step(sim: Sim, inp: InputState): void {
    if (sim.phase !== "combat") return;
    const p = sim.player;
    sim.tick += 1;
    p.atkCd = Math.max(0, p.atkCd - DT);
    p.dashCd = Math.max(0, p.dashCd - DT);
    p.skillCd = Math.max(0, p.skillCd - DT);
    p.inv = Math.max(0, p.inv - DT);

    // --- 玩家移动 ---
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const ml = Math.sqrt(mx * mx + my * my);
    if (ml > 0) { mx /= ml; my /= ml; p.fx = mx; p.fy = my; }

    if (inp.dash && p.dashCd <= 0 && p.dashT <= 0 && ml > 0) {
      p.dashT = PLAYER.dashTime; p.dashCd = PLAYER.dashCd; p.inv = 0.26;
      p.dvx = mx; p.dvy = my;
    }
    if (p.dashT > 0) {
      p.dashT -= DT;
      p.x += p.dvx * PLAYER.dashSpeed * DT;
      p.y += p.dvy * PLAYER.dashSpeed * DT;
    } else if (ml > 0) {
      let sp = PLAYER.speed;
      if (inHazard(sim.scene, p.x, p.y, "water")) sp = 90;
      p.x += mx * sp * DT; p.y += my * sp * DT;
    }
    p.x = clamp(p.x, ARENA.x + P_RADIUS + 4, ARENA.x + ARENA.w - P_RADIUS - 4);
    p.y = clamp(p.y, ARENA.y + P_RADIUS + 4, ARENA.y + ARENA.h - P_RADIUS - 4);

    // --- 攻击 ---
    if (inp.attack && p.atkCd <= 0) {
      p.atkCd = PLAYER.atkCd;
      for (let i = 0; i < sim.enemies.length; i++) {
        const e = sim.enemies[i];
        const d = dist(e.x, e.y, p.x, p.y);
        if (d > PLAYER.atkRange) continue;
        const dot = (e.x - p.x) * p.fx + (e.y - p.y) * p.fy;
        if (d < 30 || dot > 0.25 * d) damageEnemy(sim, e, PLAYER.atkDmg);
      }
    }
    // --- 技能（v0.2+）---
    if (CAPS.skills && inp.skill && p.skillCd <= 0) {
      p.skillCd = PLAYER.skillCd;
      for (let i = 0; i < sim.enemies.length; i++) {
        const e = sim.enemies[i];
        if (dist(e.x, e.y, p.x, p.y) <= PLAYER.skillRange) damageEnemy(sim, e, PLAYER.skillDmg);
      }
    }

    // --- 敌人 ---
    for (let i = 0; i < sim.enemies.length; i++) {
      const e = sim.enemies[i];
      if (e.hp <= 0) continue;
      if (e.flash > 0) e.flash = Math.max(0, e.flash - DT);
      const dx = p.x - e.x, dy = p.y - e.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / d, uy = dy / d;
      if (e.k === "slime") {
        const sp = ESTAT.slime.speed;
        e.x += ux * sp * DT; e.y += uy * sp * DT;
        e.cd -= DT;
        if (d < P_RADIUS + 12 && e.cd <= 0) { hurtPlayer(sim, ESTAT.slime.dmg); e.cd = 0.8; }
      } else if (e.k === "charger") {
        if (e.st === "approach") {
          e.x += ux * ESTAT.charger.speed * DT; e.y += uy * ESTAT.charger.speed * DT;
          e.cd -= DT;
          if (e.cd <= 0 && d < 190) { e.st = "tele"; e.t = 0.55; e.vx = ux; e.vy = uy; }
        } else if (e.st === "tele") {
          e.t -= DT;
          if (e.t <= 0) { e.st = "dash"; e.t = 0.36; }
        } else if (e.st === "dash") {
          e.x += e.vx * 320 * DT; e.y += e.vy * 320 * DT;
          e.t -= DT; e.cd -= DT;
          if (d < P_RADIUS + 14 && e.cd <= 0) { hurtPlayer(sim, ESTAT.charger.dmg); e.cd = 0.6; }
          if (e.t <= 0) { e.st = "rest"; e.t = 0.8; }
        } else if (e.st === "rest") {
          e.t -= DT;
          if (e.t <= 0) { e.st = "approach"; e.cd = 0.25; }
        }
      } else if (e.k === "archer") {
        if (d < 140) { e.x -= ux * ESTAT.archer.speed * DT; e.y -= uy * ESTAT.archer.speed * DT; }
        else if (d > 240) { e.x += ux * ESTAT.archer.speed * DT; e.y += uy * ESTAT.archer.speed * DT; }
        else { e.x += -uy * e.dir * 55 * DT; e.y += ux * e.dir * 55 * DT; }
        e.cd -= DT;
        if (e.cd <= 0) {
          e.cd = 2.2;
          sim.bullets.push({ x: e.x, y: e.y, vx: ux * 200, vy: uy * 200, dmg: 8, ttl: 3.2 });
        }
      } else if (e.k === "boss") {
        if (e.st === "approach") {
          if (d > 120) { e.x += ux * ESTAT.boss.speed * DT; e.y += uy * ESTAT.boss.speed * DT; }
          e.cd -= DT;
          if (e.cd <= 0) {
            if (e.dir % 2 === 0) { e.st = "tele"; e.t = 0.65; e.vx = ux; e.vy = uy; }
            else {
              e.st = "ring"; e.t = 0.45;
              for (let a = 0; a < 10; a++) {
                const ang = (a / 10) * Math.PI * 2 + 0.3;
                sim.bullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 140, vy: Math.sin(ang) * 140, dmg: 10, ttl: 3.5 });
              }
            }
          }
        } else if (e.st === "tele") {
          e.t -= DT;
          if (e.t <= 0) { e.st = "dash"; e.t = 0.42; }
        } else if (e.st === "dash") {
          e.x += e.vx * 330 * DT; e.y += e.vy * 330 * DT; e.t -= DT;
          if (d < P_RADIUS + 18) hurtPlayer(sim, ESTAT.boss.dmg);
          if (e.t <= 0) { e.st = "approach"; e.cd = 1.25; e.dir += 1; }
        } else if (e.st === "ring") {
          e.t -= DT;
          if (e.t <= 0) { e.st = "approach"; e.cd = 1.6; e.dir += 1; }
        }
      }
      e.x = clamp(e.x, ARENA.x + 12, ARENA.x + ARENA.w - 12);
      e.y = clamp(e.y, ARENA.y + 12, ARENA.y + ARENA.h - 12);
    }

    // --- 子弹 ---
    for (let i = 0; i < sim.bullets.length; i++) {
      const b = sim.bullets[i];
      b.x += b.vx * DT; b.y += b.vy * DT; b.ttl -= DT;
      if (b.ttl <= 0) continue;
      if (b.x < ARENA.x || b.x > ARENA.x + ARENA.w || b.y < ARENA.y || b.y > ARENA.y + ARENA.h) { b.ttl = 0; continue; }
      if (dist(b.x, b.y, p.x, p.y) < P_RADIUS + 6) { hurtPlayer(sim, b.dmg); b.ttl = 0; }
    }
    sim.bullets = sim.bullets.filter(function (b) { return b.ttl > 0; });

    // --- 环境伤害 ---
    if (inHazard(sim.scene, p.x, p.y, "lava")) {
      sim.hazardCd -= DT;
      if (sim.hazardCd <= 0) { hurtPlayer(sim, 8); sim.hazardCd = 0.45; }
    } else sim.hazardCd = 0;

    // --- 结算相位 ---
    sim.enemies = sim.enemies.filter(function (e) { return e.hp > 0; });
    if (sim.enemies.length === 0 && sim.phase === "combat") {
      sim.phase = "clear";
      sim.score += 100;
    }
  }

  // ============================== 快照 / 结果 ==============================
  export function snapshot(sim: Sim, frame: number): any {
    const p = sim.player;
    const es: any[] = [];
    for (let i = 0; i < sim.enemies.length; i++) {
      const e = sim.enemies[i];
      es.push([e.k, r1(e.x), r1(e.y), Math.max(0, Math.round(e.hp)), e.st]);
    }
    const bs: any[] = [];
    for (let i = 0; i < sim.bullets.length; i++) bs.push([r1(sim.bullets[i].x), r1(sim.bullets[i].y)]);
    return {
      frame: frame, t_ms: Math.round(frame * 1000 / FPS),
      version: GAME_VERSION, tag: GAME_TAG, scene_id: sim.sceneId,
      phase: sim.phase, score: sim.score, kills: sim.kills,
      player: { x: r1(p.x), y: r1(p.y), hp: Math.max(0, Math.round(p.hp)) },
      enemies: es, bullets: bs
    };
  }

  export function rankFor(cleared: boolean, score: number, hp: number): string {
    if (!cleared) return "-";
    if (score >= 200 && hp >= 80) return "S";
    if (score >= 180) return "A";
    if (score >= 100) return "B";
    return "C";
  }

  export function resultOf(sim: Sim, frames: number, hpEnd: number): any {
    const cleared = sim.phase === "clear";
    const hpBonus = cleared ? Math.max(0, Math.round(hpEnd)) : 0;
    const finalScore = sim.score + hpBonus;
    const res: any = {
      outcome: sim.phase, frames: frames,
      duration_ms: Math.round(frames * 1000 / FPS),
      kills: sim.kills, score: finalScore, hp_end: Math.max(0, Math.round(hpEnd)),
      cleared: cleared
    };
    if (CAPS.settlement) res.rank = rankFor(cleared, finalScore, hpEnd);
    return res;
  }
}