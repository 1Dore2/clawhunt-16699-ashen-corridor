var AC;
(function (AC) {
    // ============================== 常量 ==============================
    AC.TICK_HZ = 60;
    AC.FPS = 30;
    AC.DT = 1 / 60;
    AC.ARENA = { x: 16, y: 44, w: 608, h: 292 };
    AC.P_RADIUS = 10;
    AC.SCENE_ORDER = ["hall", "forge", "sink", "throne"];
    AC.SCENES = [
        { id: "hall", name: "灰烬前厅", nameEn: "Ashen Hall",
            theme: { bg: "#141024", floor: "#211a36", wall: "#3b2f63", accent: "#f2b45a" }, hazards: [] },
        { id: "forge", name: "熔炉回廊", nameEn: "Forge Gallery",
            theme: { bg: "#1c0f0e", floor: "#2c1a15", wall: "#5a2a1a", accent: "#ff8a3d" },
            hazards: [{ kind: "lava", x: 210, y: 176, w: 130, h: 30 }, { kind: "lava", x: 430, y: 96, w: 30, h: 130 }] },
        { id: "sink", name: "沉没回廊", nameEn: "Sunken Gallery",
            theme: { bg: "#07131c", floor: "#0f2230", wall: "#1e4258", accent: "#5fd0ff" },
            hazards: [{ kind: "water", x: 190, y: 120, w: 260, h: 170 }] },
        { id: "throne", name: "终末王座", nameEn: "Final Throne",
            theme: { bg: "#0d0710", floor: "#1a0f1c", wall: "#3a1a3a", accent: "#d46bff" }, hazards: [] }
    ];
    function sceneById(id) {
        for (let i = 0; i < AC.SCENES.length; i++)
            if (AC.SCENES[i].id === id)
                return AC.SCENES[i];
        return AC.SCENES[0];
    }
    AC.sceneById = sceneById;
    AC.ESTAT = {
        slime: { hp: 30, dmg: 8, speed: 46 },
        charger: { hp: 52, dmg: 14, speed: 62 },
        archer: { hp: 26, dmg: 0, speed: 70 },
        boss: { hp: 260, dmg: 16, speed: 52 }
    };
    AC.PLAYER = { maxHp: 100, speed: 150, dashSpeed: 520, dashTime: 0.18, dashCd: 1.2,
        atkDmg: 18, atkCd: 0.28, atkRange: 54, skillDmg: 34, skillCd: 2.5, skillRange: 70 };
    // ============================== 随机数 ==============================
    function makeRng(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    AC.makeRng = makeRng;
    function playerStart(sceneId) {
        if (sceneId === "hall")
            return { x: 100, y: 290 };
        if (sceneId === "forge")
            return { x: 84, y: 300 };
        if (sceneId === "sink")
            return { x: 320, y: 312 };
        return { x: 100, y: 300 };
    }
    AC.playerStart = playerStart;
    function spawnList(sceneId) {
        const slime = (x, y) => ({ k: "slime", x: x, y: y });
        const charger = (x, y) => ({ k: "charger", x: x, y: y });
        const archer = (x, y) => ({ k: "archer", x: x, y: y });
        if (sceneId === "hall") {
            return [slime(300, 120), slime(430, 200), slime(530, 110)];
        }
        if (sceneId === "forge") {
            if (AC.CAPS.charger)
                return [slime(280, 90), slime(480, 250), charger(560, 120), charger(340, 300)];
            return [slime(280, 90), slime(480, 250), slime(560, 120), slime(340, 300)];
        }
        if (sceneId === "sink") {
            if (AC.CAPS.archer)
                return [slime(120, 84), slime(540, 300), archer(560, 84), archer(120, 300)];
            return [slime(120, 84), slime(540, 300), slime(560, 84), slime(120, 300)];
        }
        // throne
        if (AC.CAPS.boss)
            return [{ k: "boss", x: 470, y: 130 }];
        if (AC.CAPS.charger)
            return [slime(300, 100), slime(470, 120), charger(560, 260), charger(320, 300)];
        return [slime(300, 100), slime(470, 120), slime(560, 260), slime(320, 300)];
    }
    AC.spawnList = spawnList;
    function createSim(sceneId, seed) {
        const sim = {
            sceneId: sceneId, scene: sceneById(sceneId), seed: seed, rng: makeRng(seed),
            tick: 0, player: null, enemies: [], bullets: [],
            phase: "combat", score: 0, kills: 0, nextId: 0, hazardCd: 0
        };
        const ps = playerStart(sceneId);
        sim.player = { x: ps.x, y: ps.y, hp: AC.PLAYER.maxHp, maxHp: AC.PLAYER.maxHp, fx: 1, fy: 0,
            atkCd: 0, dashCd: 0, dashT: 0, inv: 0, skillCd: 0, dvx: 0, dvy: 0 };
        const list = spawnList(sceneId);
        for (let i = 0; i < list.length; i++) {
            const d = list[i];
            const hp = AC.ESTAT[d.k].hp;
            sim.nextId += 1;
            sim.enemies.push({ id: sim.nextId, k: d.k, x: d.x, y: d.y, hp: hp, maxHp: hp,
                st: "approach", t: 0, cd: 0.35 + sim.rng() * 0.5, vx: 0, vy: 0, flash: 0,
                dir: sim.rng() < 0.5 ? 1 : -1 });
        }
        return sim;
    }
    AC.createSim = createSim;
    // ============================== 工具 ==============================
    function inHazard(scene, x, y, kind) {
        for (let i = 0; i < scene.hazards.length; i++) {
            const h = scene.hazards[i];
            if (h.kind === kind && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h)
                return h;
        }
        return null;
    }
    AC.inHazard = inHazard;
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
    function r1(v) { return Math.round(v * 10) / 10; }
    AC.r1 = r1;
    function r2(v) { return Math.round(v * 100) / 100; }
    AC.r2 = r2;
    // ============================== 伤害 ==============================
    function damageEnemy(sim, e, dmg) {
        if (e.hp <= 0)
            return;
        e.hp -= dmg;
        e.flash = 0.12;
        if (e.hp <= 0) {
            e.hp = 0;
            sim.kills += 1;
            sim.score += 10;
        }
    }
    function hurtPlayer(sim, dmg) {
        const p = sim.player;
        if (p.inv > 0 || sim.phase !== "combat")
            return;
        p.hp -= dmg;
        p.inv = 0.45;
        if (p.hp <= 0) {
            p.hp = 0;
            sim.phase = "defeat";
        }
    }
    function emptyInput() {
        return { up: false, down: false, left: false, right: false, attack: false, dash: false, skill: false };
    }
    AC.emptyInput = emptyInput;
    function step(sim, inp) {
        if (sim.phase !== "combat")
            return;
        const p = sim.player;
        sim.tick += 1;
        p.atkCd = Math.max(0, p.atkCd - AC.DT);
        p.dashCd = Math.max(0, p.dashCd - AC.DT);
        p.skillCd = Math.max(0, p.skillCd - AC.DT);
        p.inv = Math.max(0, p.inv - AC.DT);
        // --- 玩家移动 ---
        let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        const ml = Math.sqrt(mx * mx + my * my);
        if (ml > 0) {
            mx /= ml;
            my /= ml;
            p.fx = mx;
            p.fy = my;
        }
        if (inp.dash && p.dashCd <= 0 && p.dashT <= 0 && ml > 0) {
            p.dashT = AC.PLAYER.dashTime;
            p.dashCd = AC.PLAYER.dashCd;
            p.inv = 0.26;
            p.dvx = mx;
            p.dvy = my;
        }
        if (p.dashT > 0) {
            p.dashT -= AC.DT;
            p.x += p.dvx * AC.PLAYER.dashSpeed * AC.DT;
            p.y += p.dvy * AC.PLAYER.dashSpeed * AC.DT;
        }
        else if (ml > 0) {
            let sp = AC.PLAYER.speed;
            if (inHazard(sim.scene, p.x, p.y, "water"))
                sp = 90;
            p.x += mx * sp * AC.DT;
            p.y += my * sp * AC.DT;
        }
        p.x = clamp(p.x, AC.ARENA.x + AC.P_RADIUS + 4, AC.ARENA.x + AC.ARENA.w - AC.P_RADIUS - 4);
        p.y = clamp(p.y, AC.ARENA.y + AC.P_RADIUS + 4, AC.ARENA.y + AC.ARENA.h - AC.P_RADIUS - 4);
        // --- 攻击 ---
        if (inp.attack && p.atkCd <= 0) {
            p.atkCd = AC.PLAYER.atkCd;
            for (let i = 0; i < sim.enemies.length; i++) {
                const e = sim.enemies[i];
                const d = dist(e.x, e.y, p.x, p.y);
                if (d > AC.PLAYER.atkRange)
                    continue;
                const dot = (e.x - p.x) * p.fx + (e.y - p.y) * p.fy;
                if (d < 30 || dot > 0.25 * d)
                    damageEnemy(sim, e, AC.PLAYER.atkDmg);
            }
        }
        // --- 技能（v0.2+）---
        if (AC.CAPS.skills && inp.skill && p.skillCd <= 0) {
            p.skillCd = AC.PLAYER.skillCd;
            for (let i = 0; i < sim.enemies.length; i++) {
                const e = sim.enemies[i];
                if (dist(e.x, e.y, p.x, p.y) <= AC.PLAYER.skillRange)
                    damageEnemy(sim, e, AC.PLAYER.skillDmg);
            }
        }
        // --- 敌人 ---
        for (let i = 0; i < sim.enemies.length; i++) {
            const e = sim.enemies[i];
            if (e.hp <= 0)
                continue;
            if (e.flash > 0)
                e.flash = Math.max(0, e.flash - AC.DT);
            const dx = p.x - e.x, dy = p.y - e.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            const ux = dx / d, uy = dy / d;
            if (e.k === "slime") {
                const sp = AC.ESTAT.slime.speed;
                e.x += ux * sp * AC.DT;
                e.y += uy * sp * AC.DT;
                e.cd -= AC.DT;
                if (d < AC.P_RADIUS + 12 && e.cd <= 0) {
                    hurtPlayer(sim, AC.ESTAT.slime.dmg);
                    e.cd = 0.8;
                }
            }
            else if (e.k === "charger") {
                if (e.st === "approach") {
                    e.x += ux * AC.ESTAT.charger.speed * AC.DT;
                    e.y += uy * AC.ESTAT.charger.speed * AC.DT;
                    e.cd -= AC.DT;
                    if (e.cd <= 0 && d < 190) {
                        e.st = "tele";
                        e.t = 0.55;
                        e.vx = ux;
                        e.vy = uy;
                    }
                }
                else if (e.st === "tele") {
                    e.t -= AC.DT;
                    if (e.t <= 0) {
                        e.st = "dash";
                        e.t = 0.36;
                    }
                }
                else if (e.st === "dash") {
                    e.x += e.vx * 320 * AC.DT;
                    e.y += e.vy * 320 * AC.DT;
                    e.t -= AC.DT;
                    e.cd -= AC.DT;
                    if (d < AC.P_RADIUS + 14 && e.cd <= 0) {
                        hurtPlayer(sim, AC.ESTAT.charger.dmg);
                        e.cd = 0.6;
                    }
                    if (e.t <= 0) {
                        e.st = "rest";
                        e.t = 0.8;
                    }
                }
                else if (e.st === "rest") {
                    e.t -= AC.DT;
                    if (e.t <= 0) {
                        e.st = "approach";
                        e.cd = 0.25;
                    }
                }
            }
            else if (e.k === "archer") {
                if (d < 140) {
                    e.x -= ux * AC.ESTAT.archer.speed * AC.DT;
                    e.y -= uy * AC.ESTAT.archer.speed * AC.DT;
                }
                else if (d > 240) {
                    e.x += ux * AC.ESTAT.archer.speed * AC.DT;
                    e.y += uy * AC.ESTAT.archer.speed * AC.DT;
                }
                else {
                    e.x += -uy * e.dir * 55 * AC.DT;
                    e.y += ux * e.dir * 55 * AC.DT;
                }
                e.cd -= AC.DT;
                if (e.cd <= 0) {
                    e.cd = 2.2;
                    sim.bullets.push({ x: e.x, y: e.y, vx: ux * 200, vy: uy * 200, dmg: 8, ttl: 3.2 });
                }
            }
            else if (e.k === "boss") {
                if (e.st === "approach") {
                    if (d > 120) {
                        e.x += ux * AC.ESTAT.boss.speed * AC.DT;
                        e.y += uy * AC.ESTAT.boss.speed * AC.DT;
                    }
                    e.cd -= AC.DT;
                    if (e.cd <= 0) {
                        if (e.dir % 2 === 0) {
                            e.st = "tele";
                            e.t = 0.65;
                            e.vx = ux;
                            e.vy = uy;
                        }
                        else {
                            e.st = "ring";
                            e.t = 0.45;
                            for (let a = 0; a < 10; a++) {
                                const ang = (a / 10) * Math.PI * 2 + 0.3;
                                sim.bullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 140, vy: Math.sin(ang) * 140, dmg: 10, ttl: 3.5 });
                            }
                        }
                    }
                }
                else if (e.st === "tele") {
                    e.t -= AC.DT;
                    if (e.t <= 0) {
                        e.st = "dash";
                        e.t = 0.42;
                    }
                }
                else if (e.st === "dash") {
                    e.x += e.vx * 330 * AC.DT;
                    e.y += e.vy * 330 * AC.DT;
                    e.t -= AC.DT;
                    if (d < AC.P_RADIUS + 18)
                        hurtPlayer(sim, AC.ESTAT.boss.dmg);
                    if (e.t <= 0) {
                        e.st = "approach";
                        e.cd = 1.25;
                        e.dir += 1;
                    }
                }
                else if (e.st === "ring") {
                    e.t -= AC.DT;
                    if (e.t <= 0) {
                        e.st = "approach";
                        e.cd = 1.6;
                        e.dir += 1;
                    }
                }
            }
            e.x = clamp(e.x, AC.ARENA.x + 12, AC.ARENA.x + AC.ARENA.w - 12);
            e.y = clamp(e.y, AC.ARENA.y + 12, AC.ARENA.y + AC.ARENA.h - 12);
        }
        // --- 子弹 ---
        for (let i = 0; i < sim.bullets.length; i++) {
            const b = sim.bullets[i];
            b.x += b.vx * AC.DT;
            b.y += b.vy * AC.DT;
            b.ttl -= AC.DT;
            if (b.ttl <= 0)
                continue;
            if (b.x < AC.ARENA.x || b.x > AC.ARENA.x + AC.ARENA.w || b.y < AC.ARENA.y || b.y > AC.ARENA.y + AC.ARENA.h) {
                b.ttl = 0;
                continue;
            }
            if (dist(b.x, b.y, p.x, p.y) < AC.P_RADIUS + 6) {
                hurtPlayer(sim, b.dmg);
                b.ttl = 0;
            }
        }
        sim.bullets = sim.bullets.filter(function (b) { return b.ttl > 0; });
        // --- 环境伤害 ---
        if (inHazard(sim.scene, p.x, p.y, "lava")) {
            sim.hazardCd -= AC.DT;
            if (sim.hazardCd <= 0) {
                hurtPlayer(sim, 8);
                sim.hazardCd = 0.45;
            }
        }
        else
            sim.hazardCd = 0;
        // --- 结算相位 ---
        sim.enemies = sim.enemies.filter(function (e) { return e.hp > 0; });
        if (sim.enemies.length === 0 && sim.phase === "combat") {
            sim.phase = "clear";
            sim.score += 100;
        }
    }
    AC.step = step;
    // ============================== 快照 / 结果 ==============================
    function snapshot(sim, frame) {
        const p = sim.player;
        const es = [];
        for (let i = 0; i < sim.enemies.length; i++) {
            const e = sim.enemies[i];
            es.push([e.k, r1(e.x), r1(e.y), Math.max(0, Math.round(e.hp)), e.st]);
        }
        const bs = [];
        for (let i = 0; i < sim.bullets.length; i++)
            bs.push([r1(sim.bullets[i].x), r1(sim.bullets[i].y)]);
        return {
            frame: frame, t_ms: Math.round(frame * 1000 / AC.FPS),
            version: AC.GAME_VERSION, tag: AC.GAME_TAG, scene_id: sim.sceneId,
            phase: sim.phase, score: sim.score, kills: sim.kills,
            player: { x: r1(p.x), y: r1(p.y), hp: Math.max(0, Math.round(p.hp)) },
            enemies: es, bullets: bs
        };
    }
    AC.snapshot = snapshot;
    function rankFor(cleared, score, hp) {
        if (!cleared)
            return "-";
        if (score >= 200 && hp >= 80)
            return "S";
        if (score >= 180)
            return "A";
        if (score >= 100)
            return "B";
        return "C";
    }
    AC.rankFor = rankFor;
    function resultOf(sim, frames, hpEnd) {
        const cleared = sim.phase === "clear";
        const hpBonus = cleared ? Math.max(0, Math.round(hpEnd)) : 0;
        const finalScore = sim.score + hpBonus;
        const res = {
            outcome: sim.phase, frames: frames,
            duration_ms: Math.round(frames * 1000 / AC.FPS),
            kills: sim.kills, score: finalScore, hp_end: Math.max(0, Math.round(hpEnd)),
            cleared: cleared
        };
        if (AC.CAPS.settlement)
            res.rank = rankFor(cleared, finalScore, hpEnd);
        return res;
    }
    AC.resultOf = resultOf;
})(AC || (AC = {}));
var AC;
(function (AC) {
    function keysToInput(k) {
        return {
            up: !!k["w"], down: !!k["s"], left: !!k["a"], right: !!k["d"],
            attack: !!k["j"], dash: !!k["space"], skill: !!k["k"]
        };
    }
    AC.keysToInput = keysToInput;
    function botKeys(sim) {
        const keys = {};
        if (sim.phase !== "combat")
            return keys;
        const p = sim.player;
        let tgt = null;
        let bd = 1e9;
        for (let i = 0; i < sim.enemies.length; i++) {
            const e = sim.enemies[i];
            if (e.hp <= 0)
                continue;
            const d = Math.sqrt((e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y));
            if (d < bd) {
                bd = d;
                tgt = e;
            }
        }
        if (!tgt)
            return keys;
        const dx = tgt.x - p.x, dy = tgt.y - p.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const ux = dx / d, uy = dy / d;
        // 站在熔岩里 → 先往熔岩中心反方向走
        const lava = AC.inHazard(sim.scene, p.x, p.y, "lava");
        if (lava) {
            const cx = lava.x + lava.w / 2, cy = lava.y + lava.h / 2;
            const ex = p.x - cx, ey = p.y - cy;
            if (ex > 0)
                keys["d"] = true;
            else if (ex < 0)
                keys["a"] = true;
            if (ey > 0)
                keys["s"] = true;
            else if (ey < 0)
                keys["w"] = true;
            if (Math.abs(ex) < 2 && Math.abs(ey) < 2)
                keys["w"] = true;
            return keys;
        }
        if (d < 34 && p.dashCd <= 0) {
            // 近身就往后闪
            keys["space"] = true;
            if (ux > 0)
                keys["a"] = true;
            else if (ux < 0)
                keys["d"] = true;
            if (uy > 0)
                keys["w"] = true;
            else if (uy < 0)
                keys["s"] = true;
            if (!keys["a"] && !keys["d"] && !keys["w"] && !keys["s"])
                keys["a"] = true;
            return keys;
        }
        if (d > 46) {
            if (ux > 0.2)
                keys["d"] = true;
            else if (ux < -0.2)
                keys["a"] = true;
            if (uy > 0.2)
                keys["s"] = true;
            else if (uy < -0.2)
                keys["w"] = true;
        }
        if (d <= 56)
            keys["j"] = true;
        if (AC.CAPS.skills && d <= 62 && p.skillCd <= 0)
            keys["k"] = true;
        return keys;
    }
    AC.botKeys = botKeys;
    function recordTrace(sceneId, seed, maxFrames) {
        const sim = AC.createSim(sceneId, seed);
        const states = [];
        const events = [];
        const perFrameKeys = [];
        let prevSig = "";
        let lastArr = [];
        let f = 0;
        for (f = 0; f < maxFrames; f++) {
            for (let k = 0; k < 2; k++) {
                const tick = f * 2 + k;
                const keys = botKeys(sim);
                const arr = [];
                for (const kk in keys)
                    if (keys[kk])
                        arr.push(kk);
                arr.sort();
                const sig = arr.join("+");
                if (sig !== prevSig) {
                    events.push({ tick: tick, t_ms: Math.round(tick * 1000 / AC.TICK_HZ), frame: f, keys: arr.join(" ") });
                    prevSig = sig;
                }
                lastArr = arr;
                AC.step(sim, keysToInput(keys));
            }
            states.push(AC.snapshot(sim, f));
            perFrameKeys.push(lastArr);
            if (sim.phase !== "combat")
                break;
        }
        const frames = states.length;
        const hpEnd = sim.player.hp;
        return {
            scene_id: sceneId, version: AC.GAME_VERSION, tag: AC.GAME_TAG, seed: seed,
            fps: AC.FPS, tick_hz: AC.TICK_HZ, frames: frames,
            states: states, events: events, per_frame_keys: perFrameKeys,
            result: AC.resultOf(sim, frames, hpEnd)
        };
    }
    AC.recordTrace = recordTrace;
    // ============================== 哈希 / ASCII 首帧 ==============================
    function fnv1a(s) {
        let h = 0x811c9dc5;
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        let hex = (h >>> 0).toString(16);
        while (hex.length < 8)
            hex = "0" + hex;
        return hex;
    }
    AC.fnv1a = fnv1a;
    function asciiFrame(s) {
        const sc = AC.sceneById(s.scene_id);
        const cols = 48, rows = 12;
        const grid = [];
        for (let r = 0; r < rows; r++) {
            const row = [];
            for (let c = 0; c < cols; c++)
                row.push(".");
            grid.push(row);
        }
        const cell = function (x, y) {
            const c = Math.max(0, Math.min(cols - 1, Math.floor((x - AC.ARENA.x) / AC.ARENA.w * cols)));
            const r = Math.max(0, Math.min(rows - 1, Math.floor((y - AC.ARENA.y) / AC.ARENA.h * rows)));
            return [r, c];
        };
        for (let i = 0; i < sc.hazards.length; i++) {
            const h = sc.hazards[i];
            const a = cell(h.x, h.y);
            const b = cell(h.x + h.w - 0.01, h.y + h.h - 0.01);
            const ch = h.kind === "lava" ? "^" : "~";
            for (let r = a[0]; r <= b[0]; r++)
                for (let c = a[1]; c <= b[1]; c++)
                    grid[r][c] = ch;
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
        const lines = [];
        for (let r = 0; r < rows; r++)
            lines.push(grid[r].join(""));
        return lines.join("\n");
    }
    AC.asciiFrame = asciiFrame;
    function traceDigest(tr) {
        let h = 0x811c9dc5;
        const feed = function (s) {
            for (let i = 0; i < s.length; i++) {
                h ^= s.charCodeAt(i);
                h = Math.imul(h, 0x01000193) >>> 0;
            }
        };
        for (let i = 0; i < tr.states.length; i++)
            feed(JSON.stringify(tr.states[i]) + "\n");
        return ((h >>> 0).toString(16)).padStart(8, "0");
    }
    AC.traceDigest = traceDigest;
})(AC || (AC = {}));
(function (AC) {
    // ============================== 额外轨迹：整局（四场景连战）/ 败北（挂机） ==============================
    function recordIdleTrace(sceneId, seed, maxFrames) {
        const sim = AC.createSim(sceneId, seed);
        const states = [];
        const events = [];
        const perFrameKeys = [];
        const zero = AC.emptyInput();
        events.push({ tick: 0, t_ms: 0, frame: 0, keys: "" });
        let f = 0;
        for (f = 0; f < maxFrames; f++) {
            for (let k = 0; k < 2; k++)
                AC.step(sim, zero);
            states.push(AC.snapshot(sim, f));
            perFrameKeys.push([]);
            if (sim.phase !== "combat")
                break;
        }
        const frames = states.length;
        return { scene_id: sceneId, version: AC.GAME_VERSION, tag: AC.GAME_TAG, seed: seed,
            fps: AC.FPS, tick_hz: AC.TICK_HZ, frames: frames, states: states, events: events,
            per_frame_keys: perFrameKeys, result: AC.resultOf(sim, frames, sim.player.hp) };
    }
    AC.recordIdleTrace = recordIdleTrace;
    function recordFullRun(seed, maxFramesPerScene) {
        const states = [];
        const events = [];
        const perFrameKeys = [];
        let gframe = 0;
        let prevSig = "";
        let lastArr = [];
        const scene_results = [];
        let totalKills = 0;
        let totalScore = 0;
        let clearedAll = true;
        let finalHp = 0;
        for (let si = 0; si < AC.SCENE_ORDER.length; si++) {
            const sid = AC.SCENE_ORDER[si];
            const sim = AC.createSim(sid, seed);
            let f = 0;
            for (f = 0; f < maxFramesPerScene; f++) {
                for (let k = 0; k < 2; k++) {
                    const tick = gframe * 2 + k;
                    const keys = AC.botKeys(sim);
                    const arr = [];
                    for (const kk in keys)
                        if (keys[kk])
                            arr.push(kk);
                    arr.sort();
                    const sig = arr.join("+");
                    if (sig !== prevSig) {
                        events.push({ tick: tick, t_ms: Math.round(tick * 1000 / AC.TICK_HZ), frame: gframe, keys: arr.join(" ") });
                        prevSig = sig;
                    }
                    lastArr = arr;
                    AC.step(sim, AC.keysToInput(keys));
                }
                const sn = AC.snapshot(sim, gframe);
                sn.scene_index = si + 1;
                states.push(sn);
                perFrameKeys.push(lastArr);
                gframe++;
                if (sim.phase !== "combat")
                    break;
            }
            const hpEnd = Math.max(0, Math.round(sim.player.hp));
            const sscore = sim.score + (sim.phase === "clear" ? hpEnd : 0);
            scene_results.push({ scene_id: sid, frames: f + 1, outcome: sim.phase, kills: sim.kills, score: sscore, hp_end: hpEnd });
            totalKills += sim.kills;
            totalScore += sscore;
            finalHp = hpEnd;
            if (sim.phase !== "clear") {
                clearedAll = false;
                break;
            }
        }
        const frames = states.length;
        const res = { outcome: clearedAll ? "clear" : "defeat", frames: frames,
            duration_ms: Math.round(frames * 1000 / AC.FPS), kills: totalKills, score: totalScore,
            hp_end: finalHp, cleared: clearedAll, scenes: scene_results };
        if (AC.CAPS.settlement)
            res.rank = AC.rankFor(clearedAll, totalScore, finalHp);
        return { scene_id: "fullrun", version: AC.GAME_VERSION, tag: AC.GAME_TAG, seed: seed,
            fps: AC.FPS, tick_hz: AC.TICK_HZ, frames: frames, states: states, events: events,
            per_frame_keys: perFrameKeys, result: res };
    }
    AC.recordFullRun = recordFullRun;
})(AC || (AC = {}));
(function (AC) {
    let Trace;
    (function (Trace) {
        Trace.recordTrace = AC.recordTrace;
        Trace.asciiFrame = AC.asciiFrame;
        Trace.traceDigest = AC.traceDigest;
        Trace.botKeys = AC.botKeys;
        Trace.keysToInput = AC.keysToInput;
        Trace.recordIdleTrace = AC.recordIdleTrace;
        Trace.recordFullRun = AC.recordFullRun;
    })(Trace = AC.Trace || (AC.Trace = {}));
})(AC || (AC = {}));
var AC;
(function (AC) {
    AC.GAME_VERSION = "0.3.0";
    AC.GAME_TAG = "v0.3";
    AC.CAPS = { skills: true, charger: true, archer: true, floors: true, settlement: true, boss: true };
    AC.BUNDLE_ID = "16699";
})(AC || (AC = {}));
var AC;
(function (AC) {
    function boot(canvas) {
        const ctx = canvas.getContext("2d");
        const keys = {};
        let sceneIdx = 0;
        let sim = AC.createSim(AC.SCENE_ORDER[0], 16699);
        let frame = 0;
        let acc = 0;
        let last = 0;
        let clearTimer = 0;
        let settlement = null;
        let totalScore = 0;
        let clearedCount = 0;
        function loadScene(i) {
            sceneIdx = i;
            sim = AC.createSim(AC.SCENE_ORDER[i], 16699 + i);
            frame = 0;
            clearTimer = 0;
        }
        window.addEventListener("keydown", function (ev) {
            const k = String(ev.key).toLowerCase();
            keys[k === " " ? "space" : k] = true;
            if (k === "r") {
                settlement = null;
                totalScore = 0;
                clearedCount = 0;
                loadScene(0);
            }
            if (k === "enter" && settlement) {
                settlement = null;
                totalScore = 0;
                clearedCount = 0;
                loadScene(0);
            }
            if (k >= "1" && k <= "4") {
                const i = Number(k) - 1;
                if (i < AC.SCENE_ORDER.length) {
                    settlement = null;
                    loadScene(i);
                }
            }
            if (k === " " || k === "arrowup" || k === "arrowdown" || k === "arrowleft" || k === "arrowright")
                ev.preventDefault();
        });
        window.addEventListener("keyup", function (ev) {
            const k = String(ev.key).toLowerCase();
            keys[k === " " ? "space" : k] = false;
        });
        function loop(ts) {
            if (!last)
                last = ts;
            acc += Math.min(100, ts - last);
            last = ts;
            while (acc >= 1000 / 60) {
                acc -= 1000 / 60;
                if (sim.phase === "combat" && !settlement) {
                    const kk = { w: keys["w"] || keys["arrowup"], s: keys["s"] || keys["arrowdown"],
                        a: keys["a"] || keys["arrowleft"], d: keys["d"] || keys["arrowright"],
                        j: keys["j"], k: keys["k"], space: keys["space"] };
                    AC.step(sim, AC.keysToInput(kk));
                }
            }
            if (sim.phase === "clear" && !settlement) {
                clearTimer += 16.7;
                if (clearTimer > 1200) {
                    totalScore += sim.score;
                    clearedCount += 1;
                    if (AC.CAPS.floors && sceneIdx >= AC.SCENE_ORDER.length - 1) {
                        settlement = { score: totalScore, rank: AC.rankFor(true, totalScore, sim.player.hp) };
                        drawSettlement(settlement);
                    }
                    else {
                        loadScene((sceneIdx + 1) % AC.SCENE_ORDER.length);
                    }
                }
            }
            if (!settlement) {
                const snap = AC.snapshot(sim, frame);
                snap.rank = AC.CAPS.settlement && sim.phase === "clear" ? AC.rankFor(true, sim.score + Math.round(sim.player.hp), sim.player.hp) : undefined;
                AC.draw(ctx, snap);
                frame += 1;
            }
            requestAnimationFrame(loop);
        }
        function drawSettlement(st) {
            ctx.fillStyle = "#0b0a12";
            ctx.fillRect(0, 0, AC.VIEW.w, AC.VIEW.h);
            ctx.fillStyle = "#ffd166";
            ctx.font = "bold 36px 'Microsoft YaHei', system-ui, sans-serif";
            ctx.fillText("通关结算 · RUN COMPLETE", 120, 130);
            ctx.fillStyle = "#f7f3ff";
            ctx.font = "bold 24px system-ui, sans-serif";
            ctx.fillText("总分 " + st.score + "   评级 " + st.rank, 210, 180);
            if (AC.CAPS.settlement) {
                ctx.fillStyle = "#cfc8e6";
                ctx.font = "16px 'Microsoft YaHei', system-ui, sans-serif";
                ctx.fillText("按 Enter 或 R 再来一局", 230, 230);
            }
        }
        loadScene(0);
        AC.draw(ctx, AC.snapshot(sim, 0));
        requestAnimationFrame(loop);
    }
    AC.boot = boot;
})(AC || (AC = {}));
(function (AC) {
    if (typeof module !== "undefined" && module.exports) {
        module.exports = AC;
    }
})(AC || (AC = {}));
var AC;
(function (AC) {
    AC.VIEW = { w: 640, h: 360 };
    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
    function drawEnemy(ctx, e, t) {
        const k = e[0], x = e[1], y = e[2], hp = e[3], st = e[4];
        ctx.save();
        if (k === "slime") {
            ctx.fillStyle = "#8f3a52";
            ctx.beginPath();
            ctx.arc(x, y, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffcfd8";
            ctx.fillRect(x - 5, y - 3, 3, 3);
            ctx.fillRect(x + 2, y - 3, 3, 3);
        }
        else if (k === "charger") {
            ctx.fillStyle = st === "tele" ? "#ffd166" : "#c9482c";
            ctx.beginPath();
            ctx.moveTo(x, y - 13);
            ctx.lineTo(x + 13, y);
            ctx.lineTo(x, y + 13);
            ctx.lineTo(x - 13, y);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#fff3c4";
            ctx.fillRect(x - 3, y - 3, 6, 6);
        }
        else if (k === "archer") {
            ctx.fillStyle = "#3aa8c9";
            ctx.beginPath();
            ctx.moveTo(x, y - 12);
            ctx.lineTo(x + 11, y + 9);
            ctx.lineTo(x - 11, y + 9);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#d9f7ff";
            ctx.beginPath();
            ctx.arc(x, y + 1, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        else {
            ctx.fillStyle = st === "tele" ? "#ffb3ff" : "#7a3bb5";
            ctx.beginPath();
            ctx.arc(x, y, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#e7b6ff";
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = "#ffe9a8";
            ctx.fillRect(x - 10, y - 6, 6, 6);
            ctx.fillRect(x + 4, y - 6, 6, 6);
        }
        ctx.restore();
        if (hp < (k === "boss" ? 260 : 52) && k !== "slime") {
            const w = k === "boss" ? 48 : 24;
            ctx.fillStyle = "#0008";
            ctx.fillRect(x - w / 2, y - (k === "boss" ? 34 : 20), w, 4);
            ctx.fillStyle = "#e64c65";
            ctx.fillRect(x - w / 2, y - (k === "boss" ? 34 : 20), w * Math.max(0, hp / (k === "boss" ? 260 : (k === "archer" ? 26 : 52))), 4);
        }
    }
    function draw(ctx, s) {
        const sc = AC.sceneById(s.scene_id);
        const th = sc.theme;
        const W = AC.VIEW.w, H = AC.VIEW.h;
        // 背景
        ctx.fillStyle = th.bg;
        ctx.fillRect(0, 0, W, H);
        // 地面
        ctx.fillStyle = th.floor;
        ctx.fillRect(AC.ARENA.x, AC.ARENA.y, AC.ARENA.w, AC.ARENA.h);
        ctx.strokeStyle = "#ffffff10";
        ctx.lineWidth = 1;
        for (let gx = AC.ARENA.x; gx <= AC.ARENA.x + AC.ARENA.w; gx += 32) {
            ctx.beginPath();
            ctx.moveTo(gx, AC.ARENA.y);
            ctx.lineTo(gx, AC.ARENA.y + AC.ARENA.h);
            ctx.stroke();
        }
        for (let gy = AC.ARENA.y; gy <= AC.ARENA.y + AC.ARENA.h; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(AC.ARENA.x, gy);
            ctx.lineTo(AC.ARENA.x + AC.ARENA.w, gy);
            ctx.stroke();
        }
        // 墙
        ctx.strokeStyle = th.wall;
        ctx.lineWidth = 4;
        ctx.strokeRect(AC.ARENA.x, AC.ARENA.y, AC.ARENA.w, AC.ARENA.h);
        // 危险区域
        for (let i = 0; i < sc.hazards.length; i++) {
            const h = sc.hazards[i];
            if (h.kind === "lava") {
                const g = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
                g.addColorStop(0, "#ff7a18");
                g.addColorStop(1, "#a1230b");
                ctx.fillStyle = g;
                ctx.fillRect(h.x, h.y, h.w, h.h);
            }
            else {
                ctx.fillStyle = "#2e94d866";
                ctx.fillRect(h.x, h.y, h.w, h.h);
                ctx.strokeStyle = "#7fd8ff88";
                ctx.lineWidth = 2;
                ctx.strokeRect(h.x + 1, h.y + 1, h.w - 2, h.h - 2);
            }
        }
        // 子弹
        ctx.fillStyle = th.accent;
        for (let i = 0; i < s.bullets.length; i++) {
            ctx.beginPath();
            ctx.arc(s.bullets[i][0], s.bullets[i][1], 4, 0, Math.PI * 2);
            ctx.fill();
        }
        // 敌人
        for (let i = 0; i < s.enemies.length; i++)
            drawEnemy(ctx, s.enemies[i], s.t_ms / 1000);
        // 玩家
        const p = s.player;
        ctx.save();
        ctx.fillStyle = "#f7f3ff";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 12);
        ctx.lineTo(p.x + 10, p.y + 10);
        ctx.lineTo(p.x, p.y + 5);
        ctx.lineTo(p.x - 10, p.y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // —— HUD ——
        ctx.fillStyle = "#0b0a12cc";
        ctx.fillRect(0, 0, W, 40);
        ctx.fillStyle = th.accent;
        ctx.font = "bold 16px 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillText("灰烬回廊 · Ashen Corridor", 16, 26);
        ctx.fillStyle = "#cfc8e6";
        ctx.font = "12px 'Microsoft YaHei', system-ui, sans-serif";
        const idx = AC.SCENE_ORDER.indexOf(s.scene_id) + 1;
        ctx.fillText("场景 " + idx + "/4 · " + sc.name + " (" + sc.id + ")", 256, 25);
        ctx.fillStyle = "#ffd166";
        ctx.fillText("v" + s.version + "  [" + AC.GAME_TAG + "]", 536, 25);
        // HP 条
        ctx.fillStyle = "#222";
        ctx.fillRect(16, 32, 160, 6);
        ctx.fillStyle = "#56d364";
        ctx.fillRect(16, 32, 160 * Math.max(0, Math.min(1, p.hp / 100)), 6);
        ctx.fillStyle = "#cfc8e6";
        ctx.font = "11px system-ui, sans-serif";
        ctx.fillText("HP " + Math.round(p.hp) + "/100", 184, 39);
        ctx.fillText("SCORE " + s.score + "  KILLS " + s.kills, 480, 39);
        // —— 相位覆盖 ——
        if (s.phase === "clear") {
            ctx.fillStyle = "#00000088";
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = "#ffd166";
            ctx.font = "bold 34px 'Microsoft YaHei', system-ui, sans-serif";
            ctx.fillText("场景清除  SCENE CLEAR", 132, 180);
            if (s.rank) {
                ctx.fillStyle = "#f7f3ff";
                ctx.font = "bold 20px system-ui, sans-serif";
                ctx.fillText("评级 RANK " + s.rank, 260, 216);
            }
        }
        else if (s.phase === "defeat") {
            ctx.fillStyle = "#200008cc";
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = "#ff6b6b";
            ctx.font = "bold 34px 'Microsoft YaHei', system-ui, sans-serif";
            ctx.fillText("你倒下了  DEFEATED", 150, 180);
        }
    }
    AC.draw = draw;
})(AC || (AC = {}));
