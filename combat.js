// Fixed-step simulation. All coordinates are in the same logical pixels as the sprites.
// The replay buffer stores positions and attack events, never live entity references.
const STEP = 1 / 60;
const FLOOR = 295;
const MEMORY = 4 * 60;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const centerY = (e) => e.y - (e.type === 'hound' ? 12 : 0);
const waves = [
  // Each symbol is a scheduled drop, uppercase comes from the right.
  ['D h d H D dH hD Dh Dd', 1.36],
  ['H d D T hH dD t H Dd hT DT hh', 1.16],
  ['T hD H dH t Dd h T dH hD Tt D hH tD Hd', 1.02],
  ['B', 1],
];
const enemyTypes = {
  d: ['drone', 2, 120],
  h: ['hound', 3, 180],
  t: ['turret', 5, 320],
  b: ['boss', 225, 5000],
};
const perks = [
  [
    ['blade', '쾌속검', '공격 속도가 30% 빨라집니다.', (g) => (g.cooldown /= 1.3)],
    ['bolt', '뇌광', '세 번째 검기가 적을 관통하고 피해가 두 배가 됩니다.', (g) => (g.thunder = true)],
    ['heart', '강철 심장', '최대 체력이 2 늘고 체력이 모두 회복됩니다.', (g) => (g.hp = g.maxHp += 2)],
  ],
  [
    ['echo', '공명', '에코 충전량이 60% 늘고 잔상의 공격력이 두 배가 됩니다.', (g) => (g.resonance = true)],
    ['burst', '파편 폭발', '적을 처치하면 검기 3개가 가까운 적에게 날아갑니다.', (g) => (g.frag = true)],
    ['blade', '월광참', '모든 검기의 크기와 공격력이 35% 증가합니다.', (g) => (g.power *= 1.35)],
  ],
  [
    ['bolt', '섬광', '공격할 때마다 추가 검기가 절반의 피해를 줍니다.', (g) => (g.twin = true)],
    [
      'echo',
      '시간 균열',
      '되감기 충전이 완료되고 잔상이 있는 동안 무적이 됩니다.',
      (g) => {
        g.stasis = true;
        g.energy = 100;
      },
    ],
    ['heart', '불사조', '한 번에 한해 쓰러진 자리에서 체력 4로 부활합니다.', (g) => (g.revive = true)],
  ],
];

class Battle {
  constructor(width, onSound = () => {}) {
    this.w = width;
    this.fx = onSound;
    this.clock = 0;
    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.peak = 0;
    this.maxHp = this.hp = 5;
    this.energy = 25;
    this.shifts = 0;
    this.cooldown = 0.323;
    this.power = 1;
    this.flash = 0;
    this.shake = 0;
    this.particles = [];
    this.rings = [];
    this.notes = [];
    this.startWave(0);
  }
  resize(w) {
    if (w === this.w) return;
    const scale = w / this.w;
    for (const item of [
      this.hero,
      ...this.history,
      ...(this.ghost?.frames || this.back?.frames || []),
      ...(this.mirror?.frames || []),
      ...this.enemies,
      ...this.shots,
      ...this.bolts,
      ...this.particles,
      ...this.gems,
      ...this.notes,
      ...this.rings,
    ]) {
      item.x *= scale;
      if (item.home != null) item.home *= scale;
    }
    for (const b of this.beams) if (!b.horizontal) b.pos *= scale;
    this.w = w;
  }
  startWave(n) {
    this.wave = n;
    this.time = 0;
    this.status = 'play';
    this.ending = 0;
    this.hero = {
      x: this.w / 2,
      y: FLOOR,
      dir: 1,
      vx: 0,
      vy: 0,
      pose: 'idle',
      swing: -1,
      combo: 0,
      jumps: 0,
      inv: 0,
      wait: 0,
      cd: 0,
      attackBuffer: 0,
    };
    this.enemies = [];
    this.shots = [];
    this.bolts = [];
    this.gems = [];
    this.beams = [];
    this.history = [];
    this.ghost = null;
    this.back = null;
    this.boss = null;
    this.mirror = null;
    this.combo = 0;
    this.chain = 0;
    this.spawnIndex = 0;
    this.frost = 0;
    this.nextBeam = 6;
    this.beamCount = 0;
    this.red = 0;
    this.particles = [];
    this.notes = [];
    this.rings = [];
    this.schedule = [];
    const [line, gap] = waves[n];
    let at = n === 3 ? 0.7 : 1.0;
    for (const group of line.split(' ')) {
      for (const char of group) this.schedule.push({ at, char });
      at += gap + (group.length - 1) * 0.54;
    }
    this.fx(n === 3 ? 'boss' : 'wave');
    this.ring(this.hero.x, FLOOR - 8, '#77fcff', 60);
  }
  choose(i) {
    if (this.status !== 'upgrade' || !perks[this.wave]?.[i]) return;
    this.hp = Math.min(this.hp + 1, this.maxHp);
    perks[this.wave][i][3](this);
    this.startWave(this.wave + 1);
  }
  spawn(char) {
    const [type, hp, value] = enemyTypes[char.toLowerCase()],
      right = char.toUpperCase() === char;
    const dir = right ? -1 : 1,
      count = this.spawnIndex + this.kills;
    const boss = type === 'boss',
      hound = type === 'hound',
      gun = type === 'turret';
    const home = this.w * (right ? 0.79 : 0.21) + Math.cos(count * 1.9) * this.w * 0.08;
    const e = {
      type,
      hp,
      maxHp: hp,
      value,
      dir,
      age: 0,
      id: count,
      flash: 0,
      home,
      x: boss ? this.w / 2 : right ? this.w + 15 : -15,
      y: boss ? -35 : hound ? FLOOR : gun ? 105 : 144 + (count % 3) * 31,
      cooldown: boss ? 2.3 : gun ? 1.65 : 1.32,
      charge: 0,
      dash: 0,
      pattern: 0,
      dead: false,
    };
    this.enemies.push(e);
    if (boss) this.boss = e;
  }
  burst(x, y, palette, count = 10, speed = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.283,
        v = speed * (0.15 + Math.random()),
        life = 0.15 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 22,
        life,
        max: life,
        color: palette[i % palette.length],
        size: 1 + (i % 3),
      });
    }
  }
  ring(x, y, color, r) {
    this.rings.push({ x, y, color, r, life: 0.34 });
  }
  note(x, y, text, color = '#fff') {
    this.notes.push({ x: clamp(x, 35, this.w - 35), y, text, color, life: 0.78 });
  }
  charge(amount) {
    const before = this.energy;
    this.energy = Math.min(100, this.energy + amount * (this.resonance ? 1.6 : 1) * (this.ghost ? 0.22 : 1));
    if (before < 100 && this.energy >= 100) {
      this.fx('ready');
      this.note(this.hero.x, this.hero.y - 50, '시프트 준비!', '#87ffff');
    }
  }
  target(x, y, except) {
    let best,
      dist = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e === except || e.y < 25 || e.x < -1 || e.x > this.w + 1) continue;
      const d = Math.hypot(x - e.x, y - centerY(e));
      if (d < dist) {
        best = e;
        dist = d;
      }
    }
    return best;
  }
  launch(x, y, dir, combo, echo = false, small = false, offset = 0) {
    const e = this.target(x, y);
    const angle = (e ? Math.atan2(centerY(e) - y, e.x - x) : dir > 0 ? 0 : Math.PI) + offset;
    const critical = this.thunder && combo === 2 && !small;
    const damage =
      (small ? 0.55 : 1) *
      (combo === 2 ? 1.35 : 1) *
      (critical ? 2 : 1) *
      this.power *
      (echo && this.resonance ? 2 : 1);
    this.bolts.push({
      x,
      y,
      angle,
      combo,
      damage,
      critical,
      echo,
      small,
      time: 0,
      hit: [],
      speed: small ? 480 : 405,
    });
  }
  slash(actor, echo = false) {
    const { x, y, dir, combo } = echo ? this.projectEcho(actor) : actor;
    this.launch(x, y - 18, dir, combo, echo);
    if (this.twin) this.launch(x, y - 27, dir, combo, echo, true, combo % 2 ? 0.23 : -0.23);
    if (!echo) this.fx('slash');
  }
  move(input, dt) {
    const p = this.hero;
    p.inv = Math.max(0, p.inv - dt);
    p.cd -= dt;
    p.attackBuffer = input.attack ? 0.13 : p.attackBuffer - dt;
    if (input.jump && p.jumps < 2) {
      this.fx('jump');
      this.burst(p.x, p.y, ['#ae85e9', '#ffe4cb', '#5febff'], 9, 80);
      if (p.jumps) this.ring(p.x, p.y, '#71eeff', 25);
      p.vy = p.jumps ? -298 : -343;
      p.jumps++;
    }
    const v = (Number(!!input.right) - Number(!!input.left)) * 183;
    p.vx += (v - p.vx) * (v ? 0.34 : 0.4);
    p.x = clamp(p.x + p.vx * dt, 14, this.w - 14);
    p.vy += 770 * dt;
    p.y += p.vy * dt;
    if (p.y >= FLOOR) {
      if (p.jumps) this.burst(p.x, FLOOR, ['#f8b1b8', '#8553ba'], 6, 45);
      p.y = FLOOR;
      p.vy = p.jumps = 0;
    }
    p.pose = p.jumps ? (p.vy < 0 ? 'jump' : 'fall') : Math.abs(p.vx) > 10 ? 'run' : 'idle';
    if (p.swing >= 0) {
      p.swing += dt / Math.min(0.225, this.cooldown * 0.9);
      if (p.swing >= 1) p.swing = -1;
    }
    if (p.swing < 0 && v) p.dir = Math.sign(v);
    const enemy = this.target(p.x, p.y - 18);
    let shot = false;
    if (p.attackBuffer > 0 && p.cd <= 0) {
      if (enemy) p.dir = enemy.x >= p.x ? 1 : -1;
      p.combo = p.cd < -0.28 ? 0 : (p.combo + 1) % 3;
      p.swing = 0;
      p.cd = this.cooldown;
      p.attackBuffer = 0;
      this.slash(p);
      shot = true;
    }
    this.history.push({ x: p.x, y: p.y, dir: p.dir, pose: p.pose, swing: p.swing, combo: p.combo, shot });
    if (this.history.length > MEMORY) this.history.shift();
  }
  rewind() {
    if (this.energy < 100 || this.history.length < 2 || this.back || this.ghost || this.ending) return;
    this.energy = 0;
    this.shifts++;
    this.notes = this.notes.filter((n) => n.text !== '시프트 준비!');
    this.back = { frames: this.history, step: 0 };
    this.history = [];
    this.shots = [];
    this.beams = [];
    this.fx('rewind');
    this.shake = 4;
    this.hp = Math.min(this.maxHp, this.hp + 1);
    this.flash = 0.34;
    this.red = 0;
    this.ring(this.hero.x, this.hero.y - 15, '#fff', 140);
  }
  projectEcho(frame) {
    // Lift the projection when its recorded path overlaps the player.
    // Keep the shot origin on the projected sword, even if the player stands still.
    const near = clamp(1 - Math.hypot(frame.x - this.hero.x, frame.y - this.hero.y) / 64, 0, 1);
    return { ...frame, y: frame.y - near * 43 - 5 };
  }
  replay() {
    const g = this.ghost;
    if (!g) return;
    const frame = g.frames[g.step++];
    if (!frame) {
      this.burst(g.frames.at(-1).x, g.frames.at(-1).y - 18, ['#02c4ff', '#e2ffff'], 22);
      this.ghost = null;
      return;
    }
    if (frame.shot) this.slash(frame, true);
  }
  hurt(side) {
    const p = this.hero;
    if (p.inv > 0 || this.ending || (this.stasis && this.ghost)) return;
    this.hp--;
    p.inv = 1.18;
    p.vx = side * 310;
    this.chain = this.combo = 0;
    this.red = 0.37;
    this.shake = 5;
    this.fx('hurt');
    this.burst(p.x, p.y - 17, ['#ff5e83', '#ff273e', '#ffe0ba'], 16);
    if (this.hp <= 0) {
      if (this.revive) {
        this.revive = false;
        this.hp = 4;
        p.inv = 2.4;
        this.shots = [];
        this.beams = [];
        this.fx('ready');
        this.ring(p.x, p.y - 20, '#ff9156', 190);
        this.note(p.x, p.y - 60, '부활!', '#ffe376');
      } else this.finish('lose');
    }
  }
  hit(e, b) {
    const hound = e.type === 'hound',
      boss = e.type === 'boss';
    const damage = b.damage * (b.time < 0.12 && !b.small ? 1.65 : 1);
    e.hp -= damage;
    this.charge(boss ? damage * 1.25 : b.small ? 0.55 : 1.4);
    this.burst(b.x, b.y, ['#d6ffff', '#4af5ff', '#fffbab'], 5, 80);
    e.flash = 0.088;
    this.fx('hit');
    if (e.hp > 0) return;
    e.dead = true;
    this.kills++;
    this.peak = Math.max(this.peak, ++this.combo);
    this.chain = 3.55;
    const pts = Math.round(e.value * (1 + Math.min(10, this.combo - 1) * 0.1));
    this.score += pts;
    this.note(e.x, centerY(e) - 18, '+' + pts, '#ffe577');
    this.burst(e.x, centerY(e), ['#ff3e6f', '#ffe869', '#fff', '#ff8243'], boss ? 90 : 22, boss ? 240 : 120);
    this.ring(e.x, centerY(e), '#ffcb76', boss ? 130 : 32);
    this.shake = boss ? 8 : 2.2;
    this.fx('kill');
    if (boss) {
      this.flash = 0.54;
      this.finish('win');
      return;
    }
    if (this.frag) for (const offset of [-0.48, 0, 0.48]) this.launch(e.x, centerY(e), 1, 0, false, true, offset);
    for (let i = 0; i < 3; i++)
      this.gems.push({ x: e.x, y: centerY(e), vx: (i - 1) * 85, vy: -70 - i * 20, t: 0, amount: hound ? 5 : 4 });
  }
  fire(e, n, spread, speed, ox = 0) {
    const x = e.x + ox,
      y = centerY(e);
    const aim = Math.atan2(this.hero.y - 17 - y, this.hero.x - x);
    for (let i = 0; i < n; i++) {
      const a = aim + (i - (n - 1) / 2) * spread;
      this.shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
    }
    this.fx('shot');
  }
  beam(pos, horizontal = false, delay = 1.14) {
    this.beams.push({ pos, horizontal, wait: delay, max: delay });
  }
  stolenTime(e) {
    // A recent rewind may have shortened history. Read the preceding timeline first.
    const trace = [...(this.ghost?.frames || []), ...this.history].slice(-MEMORY);
    if (!trace.length) return;
    const anchor = this.w * (this.hero.x >= this.w / 2 ? 0.62 : 0.92);
    const frames = trace.map((f) => ({ ...f, dir: -f.dir, x: anchor - f.x * 0.54, y: f.y - 78 }));
    this.mirror = { frames, step: 0, attacks: 0 };
    this.ring(e.x, e.y, '#ff4c65', 160);
    this.burst(e.x, e.y, ['#ffa441', '#ff2435', '#ff7387'], 33, 145);
    this.fx('boss');
    e.cooldown = Math.max(e.cooldown, 1.9);
  }
  bossAI(e, dt) {
    e.x = this.w * (0.5 + Math.sin(e.age * 1.04) * 0.29 * Math.min(1, e.age * 0.7));
    e.y = Math.min(1, e.age * 0.72) * 155 - 35 + Math.cos(e.age * 1.95) * 19;
    const angry = e.hp < e.maxHp * 0.48;
    e.charge = clamp(1 - e.cooldown / 0.75, 0, 1);
    if (angry && !e.copied) {
      e.copied = true;
      this.stolenTime(e);
    }
    if (this.mirror) {
      const m = this.mirror,
        frame = m.frames[m.step++];
      if (!frame) {
        const end = m.frames.at(-1);
        this.burst(end.x, end.y - 18, ['#ffaa45', '#ff2568'], 25);
        this.mirror = null;
      } else if (frame.shot && m.attacks++ % 3 === 0) {
        this.fire({ x: frame.x, y: frame.y - 18 }, 1, 0, 122);
      }
    }
    if (e.cooldown > 0) return;
    switch (e.pattern++ % 5) {
      case 0:
        this.fire(e, angry ? 9 : 6, 0.23, 124);
        break;
      case 1:
        for (const dx of [-0.22, 0, 0.22]) this.beam(this.hero.x + this.w * dx);
        this.fx('boss');
        break;
      case 2:
        this.fire(e, 3, 0.21, 139, -38);
        this.fire(e, 3, 0.21, 139, 38);
        break;
      case 3:
        this.beam(FLOOR - 14, true, 1.25);
        this.fx('boss');
        if (angry) this.spawn(this.hero.x < this.w / 2 ? 'D' : 'd');
        break;
      case 4:
        for (let i = 0; i < 6; i++) this.beam((this.w * (i + 0.5)) / 6, false, 0.9 + i * 0.17);
        this.fx('boss');
        break;
    }
    e.cooldown = angry ? 1.75 : 2.06;
  }
  enemyAI(e, dt) {
    const p = this.hero;
    e.age += dt;
    e.cooldown -= dt;
    e.flash = Math.max(0, e.flash - STEP);
    if (e.dash <= 0) e.dir = p.x >= e.x ? 1 : -1;
    if (e.type === 'boss') return this.bossAI(e, dt);
    if (e.type === 'hound') {
      if (e.dash > 0) {
        e.dash -= dt;
        e.x += e.dir * 310 * dt;
        if (e.x < 8 || e.x > this.w - 8) {
          e.dash = 0;
          e.x = clamp(e.x, 8, this.w - 8);
        }
        if (Math.abs(e.x - p.x) < 20 && p.y > FLOOR - 22) this.hurt(e.dir);
      } else if (e.charge > 0) {
        e.charge += dt * 2.1;
        if (e.charge >= 1) {
          e.dash = 0.51;
          e.charge = 0;
          e.cooldown = 0.58;
          this.fx('shot');
        }
      } else if (Math.abs(e.x - p.x) < 106 && e.cooldown <= 0) e.charge = 0.01;
      else if (Math.abs(e.x - p.x) > 43 || e.x < 0 || e.x > this.w) e.x += e.dir * (83 + this.wave * 10) * dt;
      return;
    }
    const gun = e.type === 'turret';
    const goal = clamp(e.home + Math.sin(e.age * 1.3 + e.id) * 45, 27, this.w - 27);
    e.x += clamp((goal - e.x) * 2.4, -124, 124) * dt;
    e.y += Math.sin(e.age * (gun ? 1.8 : 2.1) + e.id) * dt * 26;
    e.charge = clamp(1 - e.cooldown / 0.54, 0, 1);
    if (e.cooldown <= 0) {
      this.fire(e, gun ? 4 : 1, 0.215, (gun ? 116 : 135) + this.wave * 7);
      e.cooldown = (gun ? 1.93 : 1.65) - this.wave * 0.13;
    }
  }
  projectiles(dt, enemyDt) {
    const p = this.hero;
    for (const b of this.bolts) {
      const target = this.target(b.x, b.y, b.hit.at(-1));
      if (target && !b.critical) {
        const a = Math.atan2(centerY(target) - b.y, target.x - b.x) - b.angle;
        const turn = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(turn) < 1.1) b.angle += clamp(turn, -dt * 6, dt * 6);
      }
      b.x += Math.cos(b.angle) * b.speed * dt;
      b.y += Math.sin(b.angle) * b.speed * dt;
      b.time += dt;
      for (const e of this.enemies) {
        if (e.dead || b.hit.includes(e) || e.y < 15) continue;
        const boss = e.type === 'boss';
        const r = (boss ? 30 : e.type === 'drone' ? 10 : 14) + (b.small ? 4 : 9 * this.power);
        if (Math.hypot((e.x - b.x) * (boss ? 0.7 : 1), centerY(e) - b.y) < r) {
          b.hit.push(e);
          this.hit(e, b);
          if (!b.critical) {
            b.dead = true;
            break;
          }
        }
      }
    }
    this.bolts = this.bolts.filter(
      (b) => !b.dead && b.x > -26 && b.x < this.w + 26 && b.y > -24 && b.y < FLOOR + 16 && b.time < 2.6
    );
    const incoming = this.shots;
    const remaining = incoming.filter((s) => {
      if (this.shots !== incoming) return false;
      s.x += s.vx * enemyDt;
      s.y += s.vy * enemyDt;
      const dx = s.x - p.x,
        dy = s.y - p.y + 18;
      if (p.swing >= 0.11 && p.swing < 0.49 && Math.hypot(dx, dy) < 33 && dx * p.dir >= -10) {
        this.launch(s.x, s.y, p.dir, 0, false, true);
        this.charge(3);
        this.burst(s.x, s.y, ['#fff', '#ffd054'], 9, 80);
        this.fx('pickup');
        return false;
      }
      if (Math.abs(dx) < 10 && Math.abs(dy) < 17) {
        this.hurt(s.vx > 0 ? 1 : -1);
        return false;
      }
      return s.y < FLOOR + 4 && s.x >= -15 && s.y > 0 && s.x <= this.w + 15;
    });
    if (this.shots === incoming) this.shots = remaining;
    for (const beam of this.beams) {
      const was = beam.wait;
      beam.wait -= enemyDt;
      if (was > 0 && beam.wait <= 0) {
        this.shake = 3;
        this.fx('kill');
      }
      if (beam.wait <= 0 && Math.abs((beam.horizontal ? p.y - 18 : p.x) - beam.pos) < (beam.horizontal ? 23 : 19))
        this.hurt(p.x > this.w / 2 ? -1 : 1);
    }
    this.beams = this.beams.filter((b) => b.wait > -0.24);
  }
  particlesStep(dt) {
    this.particles = this.particles.filter((b) => {
      b.vy += 284 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return (b.life -= dt) > 0;
    });
    this.rings = this.rings.filter((r) => (r.life -= dt) > 0);
    this.notes = this.notes.filter((n) => {
      n.y -= dt * 28;
      return (n.life -= dt) > 0;
    });
    this.gems = this.gems.filter((g) => {
      const dx = this.hero.x - g.x,
        dy = this.hero.y - 18 - g.y;
      g.t += dt;
      if (g.t < 0.17) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
      } else if (Math.hypot(dx, dy) < 9 || g.t > 0.89) {
        this.charge(g.amount);
        this.fx('pickup');
        return false;
      } else {
        g.x += dx * dt * 10;
        g.y += dy * dt * 10;
      }
      return true;
    });
    this.shake = Math.max(0, this.shake - 15 * dt);
    this.red = Math.max(0, this.red - dt);
    this.flash = Math.max(0, this.flash - dt);
  }
  finish(next) {
    if (this.ending) return;
    this.ending = next === 'win' ? 2.15 : next === 'lose' ? 1.15 : 1.55;
    this.next = next;
    this.shots = [];
    this.beams = [];
    if (next === 'win') {
      this.enemies = [];
      this.mirror = null;
      this.score += this.hp * 400;
    }
    if (next === 'lose') this.ring(this.hero.x, this.hero.y - 18, '#f43d73', 110);
    this.fx(next === 'upgrade' ? 'wave' : next);
  }
  tick(input = {}) {
    if (this.status !== 'play') return;
    const dt = STEP;
    this.clock += dt;
    this.particlesStep(dt);
    if (this.ending) {
      if (this.next === 'win' && this.ending > 0.6 && Math.floor(this.ending * 60) % 7 === 0) {
        this.burst(
          this.boss.x + Math.random() * 90 - 45,
          this.boss.y + Math.random() * 60 - 30,
          ['#fff', '#fa225a', '#ffac56'],
          28,
          170
        );
        this.shake = 3;
        this.fx('kill');
      }
      if ((this.ending -= dt) <= 0) this.status = this.next;
      return;
    }
    if (input.echo) this.rewind();
    if (this.back) {
      const back = this.back;
      const frame =
        back.frames[Math.max(0, back.frames.length - 1 - Math.floor((back.frames.length * ++back.step) / 24))];
      Object.assign(this.hero, frame);
      this.burst(this.hero.x, this.hero.y - 18, ['#43eeff', '#fff'], 2, 50);
      if (back.step === 24) {
        this.ghost = { frames: back.frames, step: 0 };
        this.back = null;
        Object.assign(this.hero, { inv: 1.26, vx: 0, vy: 0, jumps: this.hero.y < FLOOR ? 1 : 0, cd: 0 });
        this.ring(this.hero.x, this.hero.y - 18, '#77faff', 120);
        this.frost = 1.35;
      }
      return;
    }
    const enemyDt = dt * (this.frost > 0 ? 0.36 : 1);
    this.frost = Math.max(0, this.frost - dt);
    this.time += enemyDt;
    if ((this.chain -= dt) <= 0) this.combo = 0;
    this.move(input, dt);
    this.replay();
    while (this.schedule[this.spawnIndex]?.at <= this.time) this.spawn(this.schedule[this.spawnIndex++].char);
    if (this.wave > 0 && this.wave < 3 && this.time > this.nextBeam) {
      this.nextBeam += this.wave === 1 ? 5.4 : 4.2;
      const horizontal = this.beamCount++ % 2 === 1;
      this.beam(horizontal ? FLOOR - 14 : this.hero.x, horizontal, 1.35);
      this.fx('boss');
    }
    for (const e of this.enemies) this.enemyAI(e, enemyDt);
    this.projectiles(dt, enemyDt);
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (!this.enemies.length && this.spawnIndex === this.schedule.length && !this.ending) this.finish('upgrade');
  }
}

if (typeof module !== 'undefined') module.exports = { Battle, STEP, FLOOR, MEMORY, perks };
