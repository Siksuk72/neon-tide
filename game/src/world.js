// The simulation: one fixed-step world that knows nothing about the canvas.
// It moves the keeper, the tide-beasts, the bullets, the embers and the dawn
// clock, and it hands the renderer a plain state object to paint.
import {
  COMBO_MAX, COMBO_WINDOW_SECONDS, DAWN_SECONDS, DROP_CHANCE, EMBER_SCORE,
  ENEMY_TYPES, FIELD, FEATS, PLAYER, POWERUPS, REGULARS, TOTAL_WAVES,
  WAVE_CLEAR_BONUS_SECONDS, WAVES,
} from './config.js';

export const EVENT_HIT = 'hit';
export const EVENT_OVER = 'over';
export const EVENT_KILL = 'kill';
export const EVENT_COIN = 'coin';
export const EVENT_POWER = 'power';
export const EVENT_WAVE = 'wave';
export const EVENT_CLEAR = 'clear';
export const EVENT_SHOOT = 'shoot';
export const EVENT_WON = 'won';

function makePlayer() {
  return {
    x: FIELD.width / 2 - PLAYER.width / 2,
    y: PLAYER.y,
    width: PLAYER.width,
    height: PLAYER.height,
    fireTimer: 0,
    invulnerableUntil: 0,
    spreadUntil: 0,
    rapidUntil: 0,
    shieldUntil: 0,
    magnetUntil: 0,
  };
}

export function createWorld(random) {
  const state = {
    phase: 'title',
    time: 0,
    score: 0,
    lives: PLAYER.startLives,
    wave: 1,
    dawn: DAWN_SECONDS,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    embersCollected: 0,
    waveHitsTaken: 0,
    player: makePlayer(),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    embers: [],
    powerups: [],
    particles: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    clearTimer: 0,
    banner: '',
    bannerSub: '',
    bannerUntil: 0,
    regular: null,
    feats: new Set(),
    boss: null,
    shake: 0,
    won: false,
    overReason: '',
  };

  function earnFeat(id) {
    if (state.feats.has(id)) return;
    state.feats.add(id);
    state.floaters.push({ x: FIELD.width / 2, y: 300, text: `FEAT — ${FEATS.find((f) => f.id === id).name}`, color: '#ffd23f', ttl: 2.2 });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, ttl: random.range(0.3, 0.8), color, size: random.range(2, 5) });
    }
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x: Math.max(110, Math.min(FIELD.width - 110, x)), y, text, color, ttl: 1.1 });
  }

  function startWave(index) {
    const plan = WAVES[index - 1];
    state.wave = index;
    state.spawnQueue = [];
    for (const [type, count] of plan.plan) {
      for (let i = 0; i < count; i += 1) state.spawnQueue.push(type);
    }
    // Shuffle the queue so the wave never arrives in one neat column.
    for (let i = state.spawnQueue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random.next() * (i + 1));
      [state.spawnQueue[i], state.spawnQueue[j]] = [state.spawnQueue[j], state.spawnQueue[i]];
    }
    state.spawnTimer = 0.6;
    state.waveHitsTaken = 0;
    state.banner = `WAVE ${index} / ${TOTAL_WAVES} — ${plan.name}`;
    state.bannerSub = index === TOTAL_WAVES ? 'Something huge rises from the deep…' : '';
    state.bannerUntil = state.time + 2.8;
    state.phase = 'play';
  }

  function spawnEnemy(type) {
    const def = ENEMY_TYPES[type];
    const speedScale = 1 + (state.wave - 1) * 0.045;
    const enemy = {
      type, def,
      x: random.range(40, FIELD.width - 40),
      y: -30,
      hp: def.hp,
      maxHp: def.hp,
      speed: def.speed * speedScale * random.range(0.9, 1.1),
      t: random.range(0, Math.PI * 2),
      shootTimer: random.range(1.2, 2.4),
      diveTimer: random.range(1.5, 3),
      diving: false,
      vx: 0,
    };
    if (type === 'king') {
      enemy.x = FIELD.width / 2;
      enemy.y = -90;
      state.boss = enemy;
    }
    state.enemies.push(enemy);
    return enemy;
  }

  function dropLoot(x, y, kind) {
    const roll = random.next();
    if (kind === 'king') {
      state.powerups.push({ kind: 'heart', x, y, vy: 70 });
      return;
    }
    if (roll < DROP_CHANCE.heart) {
      state.powerups.push({ kind: 'heart', x, y, vy: 70 });
    } else if (roll < DROP_CHANCE.heart + DROP_CHANCE.powerup) {
      const kinds = Object.keys(POWERUPS).filter((k) => k !== 'heart');
      state.powerups.push({ kind: random.pick(kinds), x, y, vy: 70 });
    } else if (roll < DROP_CHANCE.heart + DROP_CHANCE.powerup + DROP_CHANCE.ember) {
      const count = random.int(1, 3);
      for (let i = 0; i < count; i += 1) {
        state.embers.push({ x: x + random.range(-18, 18), y: y + random.range(-8, 8), vx: random.range(-30, 30), vy: random.range(30, 70) });
      }
    }
  }

  function killEnemy(enemy, award) {
    const index = state.enemies.indexOf(enemy);
    if (index === -1) return;
    state.enemies.splice(index, 1);
    if (state.boss === enemy) state.boss = null;
    burst(enemy.x, enemy.y, enemy.def.color, enemy.type === 'king' ? 60 : 16, 260);
    if (award) {
      state.kills += 1;
      state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
      state.comboTimer = COMBO_WINDOW_SECONDS;
      const mult = Math.min(state.combo, COMBO_MAX);
      const points = enemy.def.score * mult;
      state.score += points;
      floater(enemy.x, enemy.y, `+${points}`, mult >= 4 ? '#ffd23f' : '#ffffff');
      if (state.combo >= 5) earnFeat('combo5');
      if (state.combo >= 8) earnFeat('combo8');
      if (state.kills === 1) earnFeat('first-light');
      dropLoot(enemy.x, enemy.y, enemy.type);
      if (enemy.type === 'mine') {
        // A lantern mine bursts into three shots when it pops.
        for (let i = -1; i <= 1; i += 1) {
          state.enemyBullets.push({ x: enemy.x, y: enemy.y, vx: i * 90, vy: 160, radius: 6 });
        }
      }
    }
  }

  function applyPowerup(kind) {
    const now = state.time;
    if (kind === 'bomb') {
      earnFeat('bombardier');
      burst(state.player.x + 33, state.player.y, '#ff4d6d', 40, 420);
      for (const enemy of [...state.enemies]) {
        if (enemy.type !== 'king') killEnemy(enemy, true);
        else {
          enemy.hp -= 20;
          if (enemy.hp <= 0) killEnemy(enemy, true);
        }
      }
      state.enemyBullets.length = 0;
      state.shake = 0.5;
      return;
    }
    if (kind === 'heart') {
      state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
      floater(state.player.x + 33, state.player.y - 20, '+1 LANTERN', '#ff6b81');
      return;
    }
    const def = POWERUPS[kind];
    if (kind === 'spread') state.player.spreadUntil = now + def.seconds;
    if (kind === 'rapid') state.player.rapidUntil = now + def.seconds;
    if (kind === 'shield') state.player.shieldUntil = now + def.seconds;
    if (kind === 'magnet') state.player.magnetUntil = now + def.seconds;
    floater(state.player.x + 33, state.player.y - 20, def.name, def.color);
  }

  function hurtPlayer(source) {
    const now = state.time;
    if (now < state.player.invulnerableUntil) return null;
    if (now < state.player.shieldUntil) {
      state.player.shieldUntil = 0;
      earnFeat('shieldbearer');
      burst(state.player.x + 33, state.player.y, '#7dff9e', 18, 240);
      floater(state.player.x + 33, state.player.y - 24, 'SHIELD HELD', '#7dff9e');
      return 'blocked';
    }
    state.lives -= 1;
    state.waveHitsTaken += 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.player.invulnerableUntil = now + PLAYER.invulnerableSeconds;
    state.shake = 0.45;
    burst(state.player.x + 33, state.player.y + 10, '#ff4d6d', 26, 320);
    if (source) floater(state.player.x + 33, state.player.y - 24, source, '#ff4d6d');
    if (state.lives <= 0) {
      state.phase = 'over';
      state.overReason = 'THE TIDE TAKES THE PIER';
      return EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function updateEnemy(enemy, dt) {
    enemy.t += dt;
    const def = enemy.def;
    if (def.kind === 'zigzag') {
      enemy.y += enemy.speed * dt;
      enemy.x += Math.sin(enemy.t * 4) * 130 * dt;
    } else if (def.kind === 'sine') {
      enemy.y += enemy.speed * dt;
      enemy.x += Math.cos(enemy.t * 3) * 170 * dt;
    } else if (def.kind === 'diver') {
      enemy.diveTimer -= dt;
      if (!enemy.diving && enemy.diveTimer <= 0 && enemy.y > 60) {
        enemy.diving = true;
        const dx = (state.player.x + 33) - enemy.x;
        const dy = (state.player.y) - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        enemy.vx = (dx / len) * 340;
        enemy.vy = (dy / len) * 340;
      }
      if (enemy.diving) {
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
      } else {
        enemy.y += enemy.speed * dt;
      }
    } else if (def.kind === 'shooter') {
      enemy.y += enemy.speed * dt;
      enemy.x += Math.sin(enemy.t * 2) * 40 * dt;
      enemy.shootTimer -= dt;
      if (enemy.shootTimer <= 0 && enemy.y > 30 && enemy.y < 420) {
        enemy.shootTimer = random.range(1.8, 2.8);
        const dx = (state.player.x + 33) - enemy.x;
        const dy = state.player.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        state.enemyBullets.push({ x: enemy.x, y: enemy.y + 10, vx: (dx / len) * 190, vy: (dy / len) * 190, radius: 6 });
      }
    } else if (def.kind === 'boss') {
      if (enemy.y < 150) {
        enemy.y += 60 * dt;
      } else {
        enemy.x += Math.sin(enemy.t * 0.7) * 150 * dt;
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0) {
          enemy.shootTimer = 1.7;
          for (let i = 0; i < 7; i += 1) {
            const angle = (Math.PI * 2 * i) / 7 + enemy.t;
            state.enemyBullets.push({ x: enemy.x, y: enemy.y + 40, vx: Math.cos(angle) * 150, vy: Math.abs(Math.sin(angle)) * 150 + 60, radius: 7 });
          }
        }
        enemy.diveTimer -= dt;
        if (enemy.diveTimer <= 0) {
          enemy.diveTimer = 6;
          for (let i = 0; i < 2; i += 1) spawnEnemy('eel');
        }
      }
    } else {
      enemy.y += enemy.speed * dt;
      enemy.x += Math.sin(enemy.t * 1.5) * 25 * dt;
    }
    enemy.x = Math.max(20, Math.min(FIELD.width - 20, enemy.x));
  }

  function stepPlay(dt, moveDir, firing, events) {
    const now = state.time;
    state.dawn -= dt;
    if (state.dawn <= 0) {
      state.dawn = 0;
      state.phase = 'over';
      state.overReason = 'DAWN BREAKS — THE TIDE TAKES THE PIER';
      events.push(EVENT_OVER);
      return;
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Spawn the wave's queue on its interval.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = WAVES[state.wave - 1].interval;
        spawnEnemy(state.spawnQueue.shift());
      }
    }

    // Steer the keeper.
    const player = state.player;
    player.x += moveDir * PLAYER.speed * dt;
    player.x = Math.max(0, Math.min(FIELD.width - player.width, player.x));

    // Fire the lantern.
    player.fireTimer -= dt;
    const interval = now < player.rapidUntil ? PLAYER.rapidInterval : PLAYER.fireInterval;
    if (firing && player.fireTimer <= 0) {
      player.fireTimer = interval;
      const cx = player.x + player.width / 2;
      const spread = now < player.spreadUntil;
      state.bullets.push({ x: cx, y: player.y - 6, vx: 0, vy: -PLAYER.bulletSpeed });
      if (spread) {
        state.bullets.push({ x: cx - 14, y: player.y, vx: -140, vy: -PLAYER.bulletSpeed * 0.92 });
        state.bullets.push({ x: cx + 14, y: player.y, vx: 140, vy: -PLAYER.bulletSpeed * 0.92 });
      }
      events.push(EVENT_SHOOT);
    }

    // Bullets fly and meet beasts.
    for (const bullet of [...state.bullets]) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) {
        state.bullets.splice(state.bullets.indexOf(bullet), 1);
        continue;
      }
      for (const enemy of [...state.enemies]) {
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const r = enemy.def.radius + 6;
        if (dx * dx + dy * dy < r * r) {
          state.bullets.splice(state.bullets.indexOf(bullet), 1);
          enemy.hp -= 1;
          burst(bullet.x, bullet.y, enemy.def.color, 4, 140);
          events.push(EVENT_HIT);
          if (enemy.hp <= 0) killEnemy(enemy, true);
          break;
        }
      }
    }

    // Beasts move, shoot, dive — and crash into the keeper or slip past the pier.
    for (const enemy of [...state.enemies]) {
      updateEnemy(enemy, dt);
      const dx = (player.x + player.width / 2) - enemy.x;
      const dy = (player.y + player.height / 2) - enemy.y;
      const r = enemy.def.radius + 24;
      if (dx * dx + dy * dy < r * r) {
        const result = hurtPlayer(enemy.def.name.toUpperCase());
        if (result === EVENT_OVER) events.push(EVENT_OVER);
        else if (result === EVENT_HIT) events.push(EVENT_HIT);
        if (enemy.type !== 'king') killEnemy(enemy, false);
        if (state.phase !== 'play') return;
        continue;
      }
      if (enemy.y > FIELD.height + 40) {
        state.enemies.splice(state.enemies.indexOf(enemy), 1);
        if (state.boss === enemy) state.boss = null;
        state.score = Math.max(0, state.score - 50);
        floater(enemy.x, FIELD.height - 60, 'SLIPPED PAST −50', '#ff9de2');
      }
    }

    // Enemy shots fall.
    for (const shot of [...state.enemyBullets]) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.y > FIELD.height + 20 || shot.x < -20 || shot.x > FIELD.width + 20) {
        state.enemyBullets.splice(state.enemyBullets.indexOf(shot), 1);
        continue;
      }
      const dx = (player.x + player.width / 2) - shot.x;
      const dy = (player.y + player.height / 2) - shot.y;
      if (dx * dx + dy * dy < 30 * 30) {
        state.enemyBullets.splice(state.enemyBullets.indexOf(shot), 1);
        const result = hurtPlayer('CAUGHT BY A SHOT');
        if (result === EVENT_OVER) events.push(EVENT_OVER);
        else if (result === EVENT_HIT) events.push(EVENT_HIT);
        if (state.phase !== 'play') return;
      }
    }

    // Embers drift down; the magnet pulls them home.
    for (const ember of [...state.embers]) {
      if (now < player.magnetUntil) {
        const dx = (player.x + 33) - ember.x;
        const dy = (player.y + 10) - ember.y;
        const len = Math.hypot(dx, dy) || 1;
        ember.vx += (dx / len) * 900 * dt;
        ember.vy += (dy / len) * 900 * dt;
      }
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      if (ember.y > FIELD.height + 10) {
        state.embers.splice(state.embers.indexOf(ember), 1);
        continue;
      }
      const dx = (player.x + 33) - ember.x;
      const dy = (player.y + 10) - ember.y;
      if (dx * dx + dy * dy < 34 * 34) {
        state.embers.splice(state.embers.indexOf(ember), 1);
        state.embersCollected += 1;
        state.score += EMBER_SCORE;
        events.push(EVENT_COIN);
        if (state.embersCollected >= 50) earnFeat('hoard');
      }
    }

    // Lantern powers drift down to be caught.
    for (const power of [...state.powerups]) {
      power.y += power.vy * dt;
      if (power.y > FIELD.height + 10) {
        state.powerups.splice(state.powerups.indexOf(power), 1);
        continue;
      }
      const dx = (player.x + 33) - power.x;
      const dy = (player.y + 10) - power.y;
      if (dx * dx + dy * dy < 36 * 36) {
        state.powerups.splice(state.powerups.indexOf(power), 1);
        applyPowerup(power.kind);
        events.push(EVENT_POWER);
        if (state.phase !== 'play') return;
      }
    }

    // Wave cleared: bonus, a regular speaks, the next wave rolls in.
    if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
      const bonus = 200 + 50 * state.wave;
      state.score += bonus;
      state.dawn = Math.min(DAWN_SECONDS, state.dawn + WAVE_CLEAR_BONUS_SECONDS);
      if (state.wave >= 5) earnFeat('wave5');
      if (state.wave >= 10) earnFeat('wave10');
      if (state.waveHitsTaken === 0) earnFeat('clean-wave');
      if (state.wave === TOTAL_WAVES) {
        earnFeat('king-slayer');
        state.won = true;
        state.phase = 'over';
        state.overReason = 'DAWN BREAKS — THE PIER HOLDS!';
        events.push(EVENT_WON);
        return;
      }
      state.regular = REGULARS[(state.wave - 1) % REGULARS.length];
      state.banner = `WAVE ${state.wave} CLEAR — +${bonus}`;
      state.bannerSub = `${state.regular.name} (${state.regular.role}): “${state.regular.line}”`;
      state.bannerUntil = state.time + 2.6;
      state.phase = 'clear';
      state.clearTimer = 2.6;
      events.push(EVENT_CLEAR);
    }
  }

  return {
    state,

    reset() {
      const keep = state;
      Object.assign(keep, {
        phase: 'title', time: 0, score: 0, lives: PLAYER.startLives, wave: 1,
        dawn: DAWN_SECONDS, combo: 0, comboTimer: 0, kills: 0, embersCollected: 0,
        waveHitsTaken: 0, player: makePlayer(), bullets: [], enemyBullets: [],
        enemies: [], embers: [], powerups: [], particles: [], floaters: [],
        spawnQueue: [], spawnTimer: 0, clearTimer: 0, banner: '', bannerSub: '',
        bannerUntil: 0,
        regular: null, feats: new Set(), boss: null, shake: 0, won: false, overReason: '',
      });
    },

    startRun() {
      this.reset();
      startWave(1);
    },

    /** Jump straight to a wave (the boss screenshot stages wave 12 this way). */
    jumpToWave(index) {
      this.reset();
      startWave(index);
    },

    /** Wave 12 with THE TIDE KING already rising (the boss screenshot). */
    stageBoss() {
      this.reset();
      startWave(TOTAL_WAVES);
      const kingAt = state.spawnQueue.indexOf('king');
      if (kingAt !== -1) state.spawnQueue.splice(kingAt, 1);
      const king = spawnEnemy('king');
      king.y = 40;
    },

    step(dt, moveDir, firing) {
      const events = [];
      state.time += dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
      for (const p of [...state.particles]) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.ttl -= dt;
        if (p.ttl <= 0) state.particles.splice(state.particles.indexOf(p), 1);
      }
      for (const f of [...state.floaters]) {
        f.y -= 26 * dt;
        f.ttl -= dt;
        if (f.ttl <= 0) state.floaters.splice(state.floaters.indexOf(f), 1);
      }
      if (state.phase === 'play') {
        stepPlay(dt, moveDir, firing, events);
      } else if (state.phase === 'clear') {
        state.clearTimer -= dt;
        for (const ember of [...state.embers]) {
          ember.y += ember.vy * dt;
          if (ember.y > FIELD.height + 10) state.embers.splice(state.embers.indexOf(ember), 1);
        }
        if (state.clearTimer <= 0) {
          startWave(state.wave + 1);
          events.push(EVENT_WAVE);
        }
      } else if (state.phase === 'title') {
        // Ambient tide behind the title: a few motes drift by.
        if (state.enemies.length < 5 && random.next() < dt * 0.5) {
          const mote = spawnEnemy('mote');
          mote.y = random.range(80, 300);
        }
        for (const enemy of [...state.enemies]) {
          enemy.y += enemy.speed * 0.5 * dt;
          if (enemy.y > FIELD.height + 40) state.enemies.splice(state.enemies.indexOf(enemy), 1);
        }
      }
      return events;
    },
  };
}
