const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, STEP, FLOOR, MEMORY, perks } = require('../combat.js');

// Leave a pending spawn so isolated movement and attack tests never clear the wave.
function practice() {
  const game = new Battle(640);
  game.schedule = [{ at: Infinity, char: 'D' }];
  return game;
}

function until(game, done, input = {}) {
  for (let i = 0; i < 30 / STEP; i++) {
    if (done()) return;
    game.tick(input);
  }
  assert.fail('Simulation timed out waiting for ' + done);
}

function incoming(game, x = game.hero.x) {
  game.shots.push({ x, y: game.hero.y - 18, vx: -10, vy: 0 });
}

test('running stops at both roof edges and releasing movement returns to idle', () => {
  const g = practice(), p = g.hero;
  const middle = p.x;
  g.tick({ right: true });
  assert.ok(p.x > middle);
  assert.equal(p.pose, 'run');
  for (let i = 0; i < 4 / STEP; i++) g.tick({ right: true });
  assert.ok(p.x > middle && p.x < g.w);
  const edge = p.x;
  g.tick({ right: true });
  assert.equal(p.x, edge);
  for (let i = 0; i < 4 / STEP; i++) g.tick({ left: true });
  assert.ok(p.x > 0 && p.x < middle);
  assert.equal(p.dir, -1);
  until(g, () => p.pose === 'idle');
  assert.equal(p.y, FLOOR);
});

test('a second jump reverses the fall, a third fails, landing resets both', () => {
  const g = practice(), p = g.hero;
  g.tick({ jump: true });
  assert.ok(p.y < FLOOR && p.vy < 0);
  until(g, () => p.pose === 'fall');
  g.tick({ jump: true });
  assert.ok(p.vy < 0);
  assert.equal(p.jumps, 2);
  until(g, () => p.pose === 'fall');
  g.tick({ jump: true });
  assert.ok(p.vy > 0);
  until(g, () => p.y === FLOOR);
  assert.equal(p.jumps, 0);
  g.tick({ jump: true });
  assert.equal(p.jumps, 1);
});

test('a slash turns toward the nearest live on-screen enemy and deals damage', () => {
  const g = practice(), p = g.hero;
  for (const symbol of ['D', 'd', 'h', 'T']) g.spawn(symbol);
  const [far, near, dead, entering] = g.enemies;
  Object.assign(far, { x: p.x + 195, y: FLOOR - 80 });
  Object.assign(near, { x: p.x - 75, y: FLOOR - 80 });
  Object.assign(dead, { x: p.x, dead: true });
  Object.assign(entering, { x: p.x, y: -1 });
  assert.equal(g.target(p.x, p.y), near);
  assert.equal(g.target(p.x, p.y, near), far);
  assert.equal(g.target(entering.x, entering.y), near);
  const hp = near.hp;
  g.tick({ attack: true });
  assert.equal(p.dir, -1);
  assert.ok(Math.cos(g.bolts[0].angle) < 0 && Math.sin(g.bolts[0].angle) < 0);
  until(g, () => near.hp < hp);
  assert.equal(far.hp, far.maxHp);
  assert.equal(g.bolts.length, 0);
});

test('a timed slash turns a hostile shot into a friendly bolt and charges Echo', () => {
  const g = practice(), hp = g.hp, charge = g.energy;
  g.tick({ attack: true });
  until(g, () => g.hero.swing >= .2);
  incoming(g, g.hero.x + 5);
  g.tick();
  assert.equal(g.shots.length, 0);
  assert.equal(g.hp, hp);
  assert.ok(g.bolts.some(b => b.small && Math.cos(b.angle) > 0));
  assert.ok(g.energy > charge);
  until(g, () => g.hero.swing < 0);
  incoming(g);
  g.tick();
  assert.ok(g.hp < hp);
  const wounded = g.hp;
  incoming(g);
  g.tick();
  assert.equal(g.hp, wounded);
});

test('rewind requires history and full charge, spends it once and clears hazards', () => {
  const g = practice();
  g.charge(100);
  g.tick({ echo: true });
  assert.equal(g.shifts, 0);
  g.tick();
  g.energy = 99;
  g.tick({ echo: true });
  assert.equal(g.shifts, 0);
  g.charge(100);
  g.hp--;
  incoming(g);
  g.beam(g.hero.x);
  g.tick({ echo: true });
  assert.ok(g.back);
  assert.equal(g.energy, 0);
  assert.equal(g.shifts, 1);
  assert.equal(g.hp, g.maxHp);
  assert.equal(g.shots.length + g.beams.length, 0);
  g.charge(100);
  until(g, () => g.ghost, { echo: true });
  g.tick({ echo: true });
  assert.equal(g.shifts, 1);
  assert.equal(g.energy, 100);
});

test('the echo retraces the bounded history and slashes on the original ticks', () => {
  const g = practice(), recorded = [], replayed = [];
  const slash = g.slash.bind(g);
  let fired = false;
  g.slash = (actor, echo) => {
    if (echo) replayed.push({ tick: g.ghost.step - 1, x: actor.x, y: actor.y, combo: actor.combo });
    else fired = true;
    slash(actor, echo);
  };
  for (let t = 0; t < MEMORY + 31; t++) {
    fired = false;
    g.tick({ right: t % 110 < 55, left: t % 110 >= 55, jump: t % 90 === 0, attack: t % 44 < 4 });
    const { x, y, dir, pose, combo, swing } = g.hero;
    recorded.push({ x, y, dir, pose, combo, swing, shot: fired });
  }
  const expected = recorded.slice(-MEMORY);
  assert.equal(g.history.length, MEMORY);
  g.charge(100);
  g.tick({ echo: true });
  until(g, () => g.ghost);
  assert.equal(g.hero.x, expected[0].x);
  assert.equal(g.hero.y, expected[0].y);
  const attacks = [];
  for (const [tick, frame] of expected.entries()) {
    g.tick({ left: true });
    assert.deepEqual(g.ghost.frames[g.ghost.step - 1], frame);
    if (frame.shot) {
      attacks.push({ tick, x: frame.x, y: frame.y, combo: frame.combo });
      assert.ok(g.bolts.some(b => b.echo));
    }
  }
  assert.ok(attacks.length > 1);
  assert.deepEqual(replayed, attacks);
  g.tick();
  assert.equal(g.ghost, null);
});

test('clearing a wave unlocks exactly one upgrade after its transition', () => {
  const g = practice();
  const blade = perks[0].findIndex(([id]) => id === 'blade');
  const base = g.cooldown;
  g.choose(blade);
  assert.equal(g.cooldown, base);
  g.tick();
  assert.equal(g.ending, 0);
  g.schedule = [];
  g.spawn('h');
  const enemy = g.enemies[0];
  Object.assign(enemy, { x: g.hero.x + 40, hp: 1 });
  g.tick();
  assert.equal(g.ending, 0);
  until(g, () => g.ending, { attack: true });
  assert.ok(g.kills === 1 && g.score > 0);
  const score = g.score;
  g.choose(blade);
  assert.equal(g.wave, 0);
  until(g, () => g.status === 'upgrade');
  g.choose(-1);
  assert.equal(g.status, 'upgrade');
  const clock = g.clock;
  g.tick({ attack: true });
  assert.equal(g.clock, clock);
  g.choose(blade);
  assert.equal(g.status, 'play');
  assert.equal(g.wave, 1);
  assert.ok(g.cooldown < base);
  assert.equal(g.score, score);
  assert.equal(g.history.length, 0);
  g.choose(0);
  assert.equal(g.wave, 1);
});

test('resizing mid-rewind and mid-replay rescales every recorded horizontal position once', () => {
  const g = practice();
  for (let i = 0; i < 35; i++) g.tick({ right: true, jump: i === 8 });
  const trace = g.history.map(({ x, y }) => ({ x, y }));
  g.charge(100);
  g.tick({ echo: true });
  assert.ok(g.back);
  g.resize(320);
  until(g, () => g.ghost);
  assert.equal(g.hero.x, trace[0].x / 2);
  assert.deepEqual(g.ghost.frames.map(({ x, y }) => ({ x: x * 2, y })), trace);
  g.tick();
  g.resize(640);
  assert.deepEqual(g.ghost.frames.map(({ x, y }) => ({ x, y })), trace);
  assert.equal(g.history[0].x, g.hero.x);
});

test('Phoenix clears shots before and after the fatal shot and only revives once', () => {
  const g = practice();
  g.revive = true;
  g.hp = 1;
  incoming(g, 30);
  incoming(g);
  incoming(g, g.w - 30);
  g.beam(g.hero.x);
  g.tick();
  assert.ok(g.hp > 0);
  assert.equal(g.revive, false);
  assert.equal(g.shots.length, 0);
  assert.equal(g.beams.length, 0);
  until(g, () => g.hero.inv <= 0);
  g.hp = 1;
  incoming(g);
  until(g, () => g.status !== 'play');
  assert.equal(g.status, 'lose');
});

test('a boss kill wins even with reinforcements, and freezes the final result', () => {
  const g = new Battle(640);
  g.startWave(perks.length);
  until(g, () => g.boss && g.boss.y > 60);
  g.spawn('D');
  g.boss.hp = 1;
  g.launch(g.boss.x, g.boss.y, 1, 0);
  until(g, () => g.status !== 'play');
  assert.equal(g.status, 'win');
  assert.equal(g.enemies.length, 0);
  assert.ok(g.score >= g.boss.value);
  const score = g.score;
  g.tick({ attack: true, echo: true });
  g.choose(0);
  assert.equal(g.status, 'win');
  assert.equal(g.score, score);
});

test('a fatal hit ends the run and creating a fresh battle resets progress', () => {
  const g = new Battle(640);
  g.startWave(1);
  g.score = 123;
  g.shifts = 2;
  g.hp = 1;
  incoming(g);
  until(g, () => g.status !== 'play');
  assert.equal(g.status, 'lose');
  assert.equal(g.hp, 0);
  g.choose(0);
  assert.equal(g.status, 'lose');
  const fresh = new Battle(g.w);
  assert.equal(fresh.status, 'play');
  assert.equal(fresh.wave, 0);
  assert.equal(fresh.score, 0);
  assert.equal(fresh.shifts, 0);
  assert.equal(fresh.hp, fresh.maxHp);
  assert.equal(fresh.history.length, 0);
});

test('the second boss phase mirrors a recent attack sequence once, without mutating history', () => {
  const g = new Battle(640);
  g.startWave(perks.length);
  until(g, () => g.boss && g.boss.y > 65);
  for (let i = 0; i < 60; i++) g.tick({ attack: true, left: true });
  const last = {...g.history.at(-1)};
  g.boss.hp = g.boss.maxHp * .45;
  g.tick();
  assert.ok(g.mirror);
  assert.equal(g.mirror.frames.at(-2).dir, -last.dir);
  assert.deepEqual(g.history.at(-2), last);
  assert.equal(g.mirror.frames.filter(f => f.shot).length, g.history.filter(f => f.shot).length);
  until(g, () => g.mirror.attacks > 0);
  assert.ok(g.shots.length > 0);
  until(g, () => !g.mirror);
  g.tick();
  assert.equal(g.mirror, null);
});
