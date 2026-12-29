namespace AC {
  export const VIEW = { w: 640, h: 360 };

  function rr(ctx: any, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawEnemy(ctx: any, e: any[], t: number): void {
    const k = e[0], x = e[1], y = e[2], hp = e[3], st = e[4];
    ctx.save();
    if (k === "slime") {
      ctx.fillStyle = "#8f3a52";
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffcfd8"; ctx.fillRect(x - 5, y - 3, 3, 3); ctx.fillRect(x + 2, y - 3, 3, 3);
    } else if (k === "charger") {
      ctx.fillStyle = st === "tele" ? "#ffd166" : "#c9482c";
      ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 13); ctx.lineTo(x - 13, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff3c4"; ctx.fillRect(x - 3, y - 3, 6, 6);
    } else if (k === "archer") {
      ctx.fillStyle = "#3aa8c9";
      ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 11, y + 9); ctx.lineTo(x - 11, y + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d9f7ff"; ctx.beginPath(); ctx.arc(x, y + 1, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = st === "tele" ? "#ffb3ff" : "#7a3bb5";
      ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#e7b6ff"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 10, y - 6, 6, 6); ctx.fillRect(x + 4, y - 6, 6, 6);
    }
    ctx.restore();
    if (hp < (k === "boss" ? 260 : 52) && k !== "slime") {
      const w = k === "boss" ? 48 : 24;
      ctx.fillStyle = "#0008"; ctx.fillRect(x - w / 2, y - (k === "boss" ? 34 : 20), w, 4);
      ctx.fillStyle = "#e64c65"; ctx.fillRect(x - w / 2, y - (k === "boss" ? 34 : 20), w * Math.max(0, hp / (k === "boss" ? 260 : (k === "archer" ? 26 : 52))), 4);
    }
  }

  export function draw(ctx: any, s: any): void {
    const sc = sceneById(s.scene_id);
    const th = sc.theme;
    const W = VIEW.w, H = VIEW.h;
    // 背景
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
    // 地面
    ctx.fillStyle = th.floor; ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    ctx.strokeStyle = "#ffffff10"; ctx.lineWidth = 1;
    for (let gx = ARENA.x; gx <= ARENA.x + ARENA.w; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, ARENA.y); ctx.lineTo(gx, ARENA.y + ARENA.h); ctx.stroke(); }
    for (let gy = ARENA.y; gy <= ARENA.y + ARENA.h; gy += 32) { ctx.beginPath(); ctx.moveTo(ARENA.x, gy); ctx.lineTo(ARENA.x + ARENA.w, gy); ctx.stroke(); }
    // 墙
    ctx.strokeStyle = th.wall; ctx.lineWidth = 4;
    ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    // 危险区域
    for (let i = 0; i < sc.hazards.length; i++) {
      const h = sc.hazards[i];
      if (h.kind === "lava") {
        const g = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
        g.addColorStop(0, "#ff7a18"); g.addColorStop(1, "#a1230b");
        ctx.fillStyle = g; ctx.fillRect(h.x, h.y, h.w, h.h);
      } else {
        ctx.fillStyle = "#2e94d866"; ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeStyle = "#7fd8ff88"; ctx.lineWidth = 2; ctx.strokeRect(h.x + 1, h.y + 1, h.w - 2, h.h - 2);
      }
    }
    // 子弹
    ctx.fillStyle = th.accent;
    for (let i = 0; i < s.bullets.length; i++) { ctx.beginPath(); ctx.arc(s.bullets[i][0], s.bullets[i][1], 4, 0, Math.PI * 2); ctx.fill(); }
    // 敌人
    for (let i = 0; i < s.enemies.length; i++) drawEnemy(ctx, s.enemies[i], s.t_ms / 1000);
    // 玩家
    const p = s.player;
    ctx.save();
    ctx.fillStyle = "#f7f3ff";
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 12); ctx.lineTo(p.x + 10, p.y + 10); ctx.lineTo(p.x, p.y + 5); ctx.lineTo(p.x - 10, p.y + 10); ctx.closePath(); ctx.fill();
    ctx.restore();

    // —— HUD ——
    ctx.fillStyle = "#0b0a12cc"; ctx.fillRect(0, 0, W, 40);
    ctx.fillStyle = th.accent; ctx.font = "bold 16px 'Microsoft YaHei', system-ui, sans-serif";
    ctx.fillText("灰烬回廊 · Ashen Corridor", 16, 26);
    ctx.fillStyle = "#cfc8e6"; ctx.font = "12px 'Microsoft YaHei', system-ui, sans-serif";
    const idx = SCENE_ORDER.indexOf(s.scene_id) + 1;
    ctx.fillText("场景 " + idx + "/4 · " + sc.name + " (" + sc.id + ")", 256, 25);
    ctx.fillStyle = "#ffd166";
    ctx.fillText("v" + s.version + "  [" + GAME_TAG + "]", 536, 25);
    // HP 条
    ctx.fillStyle = "#222"; ctx.fillRect(16, 32, 160, 6);
    ctx.fillStyle = "#56d364"; ctx.fillRect(16, 32, 160 * Math.max(0, Math.min(1, p.hp / 100)), 6);
    ctx.fillStyle = "#cfc8e6"; ctx.font = "11px system-ui, sans-serif";
    ctx.fillText("HP " + Math.round(p.hp) + "/100", 184, 39);
    ctx.fillText("SCORE " + s.score + "  KILLS " + s.kills, 480, 39);

    // —— 相位覆盖 ——
    if (s.phase === "clear") {
      ctx.fillStyle = "#00000088"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 34px 'Microsoft YaHei', system-ui, sans-serif";
      ctx.fillText("场景清除  SCENE CLEAR", 132, 180);
      if (s.rank) { ctx.fillStyle = "#f7f3ff"; ctx.font = "bold 20px system-ui, sans-serif"; ctx.fillText("评级 RANK " + s.rank, 260, 216); }
    } else if (s.phase === "defeat") {
      ctx.fillStyle = "#200008cc"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ff6b6b"; ctx.font = "bold 34px 'Microsoft YaHei', system-ui, sans-serif";
      ctx.fillText("你倒下了  DEFEATED", 150, 180);
    }
  }
}