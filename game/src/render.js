// Everything the eye sees: the night pier, the keeper's skiff, the tide-beasts,
// the lantern glow and every screen — title, play, pause and game over.
// The HUD is painted on the canvas itself, so every screenshot carries it:
// SCORE across the top, LANTERNS in the left corner, WAVE and the dawn clock right.
import { ENEMY_TYPES, FIELD, PLAYER, POWERUPS, TOTAL_WAVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const STARS = [];
for (let i = 0; i < 90; i += 1) {
  const seed = i * 2654435761 % 4294967296;
  const rand = ((seed >>> 0) / 4294967296);
  const rand2 = (((seed * 97) >>> 0) / 4294967296);
  STARS.push({ x: rand * FIELD.width, y: rand2 * 320, size: 0.6 + rand2 * 1.6, twinkle: rand * 6 });
}

function padScore(value) {
  return String(Math.max(0, Math.floor(value))).padStart(6, '0');
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, '#070b24');
    sky.addColorStop(0.45, '#131a3d');
    sky.addColorStop(0.62, '#1d2b52');
    sky.addColorStop(0.63, '#0a2036');
    sky.addColorStop(1, '#06121f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars, twinkling on their own slow clock.
    for (const star of STARS) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
      ctx.fillStyle = '#dfe8ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    // The moon over the water.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1120, 92, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.18)';
    ctx.beginPath();
    ctx.arc(1120, 92, 66, 0, Math.PI * 2);
    ctx.fill();
    // Moonlight shimmering on the water, in broken dashes.
    ctx.fillStyle = 'rgba(255,233,168,0.28)';
    for (let row = 0; row < 6; row += 1) {
      const y = 470 + row * 34;
      const w = 60 - row * 6;
      const shift = Math.sin(time * 0.9 + row * 1.9) * 14;
      ctx.fillRect(1120 - w / 2 + shift, y, w, 4);
    }

    // The sea: slow neon shimmer.
    ctx.fillStyle = '#0a2036';
    ctx.fillRect(0, 452, FIELD.width, 268);
    for (let row = 0; row < 7; row += 1) {
      const y = 470 + row * 34;
      ctx.strokeStyle = `rgba(77,227,255,${0.10 + 0.05 * Math.sin(time * 1.3 + row)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 32) {
        const waveY = y + Math.sin(x * 0.02 + time * 1.6 + row * 2) * 4;
        if (x === 0) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();
    }

    // The pier boards the keeper sails along.
    ctx.fillStyle = '#2a1d12';
    ctx.fillRect(0, 668, FIELD.width, 52);
    ctx.fillStyle = '#3a2a18';
    for (let x = 0; x < FIELD.width; x += 64) {
      ctx.fillRect(x + 2, 668, 60, 52);
    }
    ctx.fillStyle = '#ff9de2';
    ctx.fillRect(0, 666, FIELD.width, 3);
    ctx.fillStyle = 'rgba(255,157,226,0.25)';
    ctx.fillRect(0, 669, FIELD.width, 2);

    // Paper lanterns strung along the pier, glowing.
    for (let i = 0; i < 9; i += 1) {
      const x = 70 + i * 145;
      const sway = Math.sin(time * 1.1 + i * 1.7) * 4;
      const glow = ctx.createRadialGradient(x + sway, 636, 2, x + sway, 636, 42);
      glow.addColorStop(0, 'rgba(255,210,63,0.5)');
      glow.addColorStop(1, 'rgba(255,210,63,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + sway - 42, 594, 84, 84);
      ctx.fillStyle = i % 2 === 0 ? '#ffd23f' : '#ff6b81';
      ctx.beginPath();
      ctx.ellipse(x + sway, 636, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x + sway - 13, 632, 26, 3);
    }
  }

  function drawSkiff(state) {
    const p = state.player;
    const cx = p.x + p.width / 2;
    const blink = state.time < p.invulnerableUntil && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    // Lantern glow under the skiff.
    const glow = ctx.createRadialGradient(cx, p.y + 20, 4, cx, p.y + 20, 70);
    glow.addColorStop(0, 'rgba(255,210,63,0.55)');
    glow.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 70, p.y - 50, 140, 140);
    // Hull.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 18);
    ctx.lineTo(p.x + p.width, p.y + 18);
    ctx.lineTo(p.x + p.width - 12, p.y + p.height);
    ctx.lineTo(p.x + 12, p.y + p.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(p.x + 4, p.y + 18, p.width - 8, 5);
    // The keeper's lantern mast.
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(cx - 2, p.y - 14, 4, 34);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(cx, p.y - 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,63,0.4)';
    ctx.beginPath();
    ctx.arc(cx, p.y - 18, 15, 0, Math.PI * 2);
    ctx.fill();
    // Shield ring while the Harbour Shield holds.
    if (state.time < p.shieldUntil) {
      ctx.strokeStyle = 'rgba(125,255,158,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, p.y + 20, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemy(enemy) {
    const def = enemy.def;
    const x = enemy.x;
    const y = enemy.y;
    ctx.save();
    ctx.translate(x, y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, def.radius * 2.1);
    glow.addColorStop(0, def.color + '66');
    glow.addColorStop(1, def.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, def.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    if (enemy.type === 'eel') {
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = -3; i <= 3; i += 1) {
        const px = i * 8;
        const py = Math.sin(enemy.t * 6 + i) * 7;
        if (i === -3) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, Math.sin(enemy.t * 6 + 3) * 7, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'crab') {
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-def.radius, -6);
      ctx.lineTo(-def.radius - 12, -16);
      ctx.moveTo(def.radius, -6);
      ctx.lineTo(def.radius + 12, -16);
      ctx.stroke();
      ctx.fillStyle = '#1a0f14';
      ctx.beginPath();
      ctx.arc(-7, -4, 3, 0, Math.PI * 2);
      ctx.arc(7, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'wisp') {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(0, 4, def.radius + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (enemy.type === 'jelly') {
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = -2; i <= 2; i += 1) {
        ctx.moveTo(i * 7, 2);
        ctx.quadraticCurveTo(i * 7 + 4, 14 + Math.sin(enemy.t * 5 + i) * 4, i * 7, 20);
      }
      ctx.stroke();
      ctx.fillStyle = '#0b1a12';
      ctx.beginPath();
      ctx.arc(-6, -6, 3, 0, Math.PI * 2);
      ctx.arc(6, -6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'mine') {
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a5a00';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * def.radius, Math.sin(a) * def.radius);
        ctx.lineTo(Math.cos(a) * (def.radius + 7), Math.sin(a) * (def.radius + 7));
        ctx.stroke();
      }
      ctx.fillStyle = '#7a5a00';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'gull') {
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const flap = Math.sin(enemy.t * 14) * 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-16, -12 - flap, -26, -4 - flap);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16, -12 - flap, 26, -4 - flap);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.type === 'king') {
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 5;
      for (let i = 0; i < 9; i += 1) {
        const a = (Math.PI * 2 * i) / 9 + enemy.t * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (def.radius - 6), Math.sin(a) * (def.radius - 6));
        ctx.lineTo(Math.cos(a) * (def.radius + 16), Math.sin(a) * (def.radius + 16));
        ctx.stroke();
      }
      ctx.fillStyle = '#1a0510';
      ctx.beginPath();
      ctx.arc(-24, -12, 9, 0, Math.PI * 2);
      ctx.arc(24, -12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(-24, -12, 4, 0, Math.PI * 2);
      ctx.arc(24, -12, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a0510';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 18, 26, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
    } else {
      // Ember Mote: a small pulsing coal.
      const pulse = 1 + Math.sin(enemy.t * 5) * 0.15;
      ctx.beginPath();
      ctx.arc(0, 0, def.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-4, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hit points over a tough beast.
    if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(-18, -def.radius - 14, 36, 5);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-18, -def.radius - 14, 36 * (enemy.hp / enemy.maxHp), 5);
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(4,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = '#ff9de2';
    ctx.fillRect(0, 64, FIELD.width, 2);

    // Lanterns (lives) in the left corner.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('LANTERNS', 24, 24);
    for (let i = 0; i < PLAYER.maxLives; i += 1) {
      const x = 34 + i * 30;
      const y = 46;
      ctx.globalAlpha = i < state.lives ? 1 : 0.22;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(x, y, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(x - 8, y - 3, 16, 2);
    }
    ctx.globalAlpha = 1;

    // Score across the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.fillText(`SCORE ${padScore(state.score)}`, FIELD.width / 2, 26);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText(`HI ${padScore(Math.max(best, state.score))}`, FIELD.width / 2, 50);

    // Wave and the dawn clock on the right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4de3ff';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText(`WAVE ${state.wave}/${TOTAL_WAVES}`, FIELD.width - 24, 22);
    const urgent = state.dawn < 60;
    ctx.fillStyle = urgent ? '#ff4d6d' : '#ffd23f';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText(`DAWN IN ${formatClock(state.dawn)}`, FIELD.width - 24, 48);

    // Combo meter under the score.
    if (state.combo >= 2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = state.combo >= 5 ? '#ffd23f' : '#ffffff';
      ctx.font = 'bold 22px "Courier New", monospace';
      ctx.fillText(`COMBO x${Math.min(state.combo, 8)}`, FIELD.width / 2, 92);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(FIELD.width / 2 - 60, 102, 120, 5);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(FIELD.width / 2 - 60, 102, 120 * (state.comboTimer / 2.5), 5);
    }

    // The Tide King's health bar.
    if (state.boss) {
      const boss = state.boss;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff4d6d';
      ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillText('THE TIDE KING', FIELD.width / 2, 128);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(FIELD.width / 2 - 220, 138, 440, 12);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(FIELD.width / 2 - 220, 138, 440 * Math.max(0, boss.hp / boss.maxHp), 12);
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      ctx.strokeRect(FIELD.width / 2 - 220, 138, 440, 12);
    }

    // Active lantern powers, bottom-left.
    const powers = [];
    if (state.time < state.player.spreadUntil) powers.push(['SPREAD', '#ff9de2', state.player.spreadUntil - state.time]);
    if (state.time < state.player.rapidUntil) powers.push(['RAPID', '#4de3ff', state.player.rapidUntil - state.time]);
    if (state.time < state.player.shieldUntil) powers.push(['SHIELD', '#7dff9e', state.player.shieldUntil - state.time]);
    if (state.time < state.player.magnetUntil) powers.push(['MAGNET', '#ffb347', state.player.magnetUntil - state.time]);
    ctx.textAlign = 'left';
    powers.forEach(([name, color, left], i) => {
      const y = FIELD.height - 24 - i * 24;
      ctx.fillStyle = color;
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.fillText(`${name} ${Math.ceil(left)}s`, 24, y);
    });
  }

  function drawBanner(state) {
    if (!state.banner) return;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,8,20,0.78)';
    ctx.font = 'bold 30px "Courier New", monospace';
    const titleW = ctx.measureText(state.banner).width;
    let subW = 0;
    if (state.bannerSub) {
      ctx.font = 'italic 17px "Courier New", monospace';
      subW = ctx.measureText(state.bannerSub).width;
    }
    const w = Math.min(1160, Math.max(titleW, subW) + 80);
    ctx.fillRect(FIELD.width / 2 - w / 2, 210, w, state.bannerSub ? 96 : 62);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.strokeRect(FIELD.width / 2 - w / 2, 210, w, state.bannerSub ? 96 : 62);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillText(state.banner, FIELD.width / 2, 242);
    if (state.bannerSub) {
      ctx.fillStyle = '#dfe8ff';
      ctx.font = 'italic 17px "Courier New", monospace';
      ctx.fillText(state.bannerSub, FIELD.width / 2, 280);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4,8,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9de2';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('S I K S U K  7 2   P R E S E N T S', FIELD.width / 2, 118);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 96px "Courier New", monospace';
    ctx.shadowColor = '#ff9de2';
    ctx.shadowBlur = 34;
    ctx.fillText('NEON TIDE', FIELD.width / 2, 216);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#4de3ff';
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillText('12 WAVES AT LANTERN PIER', FIELD.width / 2, 262);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '19px "Courier New", monospace';
    ctx.fillText('Hold the pier until dawn. 8 tide-beasts · 6 lantern powers · 5 pier regulars · 10 feats', FIELD.width / 2, 306);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '17px "Courier New", monospace';
    ctx.fillText('Suro the harbormaster · Nia the net-mender · Bimo the ferry boy · Ratna the tea seller · Koko the pier cat', FIELD.width / 2, 334);

    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Courier New", monospace';
      ctx.fillText('PRESS SPACE OR CLICK TO PLAY', FIELD.width / 2, 420);
    }
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText('← → / A D or MOUSE to steer   ·   SPACE / CLICK to fire   ·   P pause   ·   R restart', FIELD.width / 2, 470);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('Chain kills for a combo up to x8. Catch embers. Do not let the beasts reach the pier.', FIELD.width / 2, 500);
    if (best > 0) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText(`BEST SCORE ${padScore(best)}`, FIELD.width / 2, 548);
    }
    ctx.fillStyle = '#7d8aa8';
    ctx.font = '14px "Courier New", monospace';
    ctx.fillText('An original arcade game — its own art, sounds, names and story. No network, no build step.', FIELD.width / 2, 640);
  }

  function drawGameOver(state, best) {
    ctx.fillStyle = state.won ? 'rgba(6,24,12,0.72)' : 'rgba(20,4,10,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? '#7dff9e' : '#ff4d6d';
    ctx.font = 'bold 64px "Courier New", monospace';
    ctx.fillText('GAME OVER', FIELD.width / 2, 150);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillText(state.overReason || 'THE TIDE TAKES THE PIER', FIELD.width / 2, 196);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Courier New", monospace';
    ctx.fillText(`FINAL SCORE ${padScore(state.score)}`, FIELD.width / 2, 268);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '20px "Courier New", monospace';
    ctx.fillText(`WAVE REACHED ${state.wave}/${TOTAL_WAVES}   ·   BEASTS SUNK ${state.kills}   ·   EMBERS ${state.embersCollected}`, FIELD.width / 2, 312);
    ctx.fillStyle = state.score >= best && state.score > 0 ? '#ffd23f' : '#9fb4d8';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText(state.score >= best && state.score > 0 ? 'NEW BEST SCORE!' : `BEST ${padScore(best)}`, FIELD.width / 2, 346);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillText(`FEATS EARNED ${state.feats.size}/10`, FIELD.width / 2, 396);
    ctx.font = '16px "Courier New", monospace';
    const names = [...state.feats].map((id) => {
      const feat = { 'first-light': 'FIRST LIGHT', combo5: 'FIVE IN A ROW', combo8: 'UNBROKEN CHAIN', wave5: 'HALFWAY TO DAWN', wave10: 'THE DEEP END', 'clean-wave': 'UNTOUCHED', hoard: 'EMBER HOARD', bombardier: 'BOMBARDIER', shieldbearer: 'SHIELDBEARER', 'king-slayer': 'KINGSLAYER' }[id];
      return feat;
    });
    ctx.fillText(names.length > 0 ? names.join('  ·  ') : 'No feats this run — the tide is patient. Try again.', FIELD.width / 2, 424);
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px "Courier New", monospace';
      ctx.fillText('PRESS SPACE TO PLAY AGAIN', FIELD.width / 2, 500);
    }
    ctx.fillStyle = '#7d8aa8';
    ctx.font = '15px "Courier New", monospace';
    ctx.fillText('NEON TIDE — 12 WAVES AT LANTERN PIER', FIELD.width / 2, 620);
  }

  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
      }
      drawBackground(state.time);
      for (const ember of state.embers) {
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,179,71,0.35)';
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const power of state.powerups) {
        const def = POWERUPS[power.kind];
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(power.x, power.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b1020';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(power.kind === 'heart' ? '+' : power.kind[0].toUpperCase(), power.x, power.y + 1);
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(power.x, power.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const enemy of state.enemies) drawEnemy(enemy);
      for (const bullet of state.bullets) {
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(bullet.x - 3, bullet.y - 10, 6, 18);
        ctx.fillStyle = 'rgba(255,233,168,0.4)';
        ctx.fillRect(bullet.x - 5, bullet.y - 14, 10, 26);
      }
      for (const shot of state.enemyBullets) {
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.ttl * 1.6);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (screen !== SCREEN_TITLE) drawSkiff(state);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const f of state.floaters) {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.ttl));
        ctx.fillStyle = f.color;
        ctx.font = 'bold 19px "Courier New", monospace';
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'alphabetic';
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawHud(state, best);
        if (state.phase === 'clear') drawBanner(state);
        else if (state.banner && state.time < state.bannerUntil) drawBanner(state);
      }
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      if (screen === SCREEN_OVER) {
        drawHud(state, best);
        drawGameOver(state, best);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(4,8,20,0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 56px "Courier New", monospace';
        ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
        ctx.fillStyle = '#9fb4d8';
        ctx.font = '20px "Courier New", monospace';
        ctx.fillText('Press P to keep playing', FIELD.width / 2, FIELD.height / 2 + 40);
      }
      ctx.restore();
    },
  };
}
