class BattleView {
  constructor(canvas, background) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.sky = background;
    this.layer = document.createElement('canvas');
    this.lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.fit();
  }
  fit() {
    const ratio = innerWidth / innerHeight;
    this.w = this.canvas.width = clamp(Math.round(360 * ratio), 390, 960);
    this.height = this.canvas.height = Math.max(360, Math.round(this.w / ratio));
    this.top = Math.round((this.height - 360) * 0.62);
    this.c.imageSmoothingEnabled = false;
    this.cached = -1;
  }
  skyline(g) {
    const { c, w, height, top, layer } = this;
    if (!this.sky.naturalWidth) return;
    if (g.wave !== this.cached) {
      layer.width = w + 28;
      layer.height = top + 360;
      const sky = layer.getContext('2d');
      sky.imageSmoothingEnabled = true;
      sky.imageSmoothingQuality = 'high';
      const imageW = Math.max(w + 28, Math.round(layer.height * 1.5));
      sky.filter = ['none', 'hue-rotate(-23deg)', 'hue-rotate(-51deg)', 'hue-rotate(17deg) saturate(1.15)'][
        g.wave
      ];
      sky.drawImage(this.sky, (layer.width - imageW) / 2, 0, imageW, layer.height);
      sky.filter = 'none';
      const dim = sky.createLinearGradient(0, 0, 0, top + FLOOR + 15);
      dim.addColorStop(0, '#0a0524be');
      dim.addColorStop(0.45, '#170b3d42');
      dim.addColorStop(1, '#11062e94');
      sky.fillStyle = dim;
      sky.fillRect(0, 0, w + 28, layer.height);
      this.cached = g.wave;
    }
    c.drawImage(layer, -Math.round(6 + (g.hero.x / g.w) * 16), -top);
    // Far traffic and beacons around the horizon.
    for (let i = 1; i < 8; i++) {
      const x = Math.floor((i * 129 + g.clock * (i % 2 ? 1 : -1) * (6 + i * 2)) % (w + 25));
      const y = Math.round(171 - top * 0.47 + i * 11);
      c.fillStyle = i % 2 ? '#fd7ec0' : '#ffd598';
      c.fillRect(x, y, 2, 1);
      c.fillStyle = '#e38fba6e';
      c.fillRect(x + (i % 2 ? -6 : 2), y, 6, 1);
    }
    const active = g.ghost || g.back;
    if (active) {
      c.fillStyle = g.back ? '#0c6c9bcb' : '#0d448384';
      c.fillRect(0, -top, w, height);
      for (let i = 0; i < 42; i++) {
        const x = w - ((g.clock * 184 + 31 * i) % w);
        c.fillStyle = '#9dfdfb66';
        c.fillRect(Math.floor(x), Math.floor(20 + ((i * 77) % 273)), 3 + (i % 14), 1);
      }
    }
    if (g.mirror) {
      c.fillStyle = '#ff162220';
      c.fillRect(0, -top, w, height);
    }
    if (height > top + 360) {
      for (let x = 7; x < w; x += 43) {
        c.fillStyle = '#1a0d2e';
        c.fillRect(x, 351, 16, height);
        c.fillStyle = '#281439';
        c.fillRect(x + 3, 351, 2, height);
        c.fillStyle = active ? '#187a8d' : '#4c204f';
        c.fillRect(x + 11, 368, 3, 35);
      }
    }
    window.drawRoof(c, w, FLOOR, g.clock, active ? 'echo' : g.wave === 3 ? 'boss' : 'normal');
    const floorShadow = c.createLinearGradient(0, 323, 0, Math.min(408, height - top));
    floorShadow.addColorStop(0, '#0c062118');
    floorShadow.addColorStop(1, '#0d0623e0');
    c.fillStyle = floorShadow;
    c.fillRect(0, 323, w, height - 323);
    for (let i = 0; i < 29; i++) {
      const x = w - ((g.clock * ((i % 4) + 1) * 4 + 193 * i) % w),
        y = FLOOR - ((g.clock * 9 + 137 * i) % 165);
      c.fillStyle = active ? '#88fbee8a' : i % 3 ? '#ff999898' : '#ffd388ab';
      c.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, 1);
    }
  }
  ring(x, y, r, color, size = 1, start = 0, end = 2 * Math.PI) {
    const ctx = this.c;
    ctx.fillStyle = color;
    const step = 0.96 / Math.max(4, r);
    for (let a = start; a < end; a += step)
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), size, size);
  }
  shadow(x, r) {
    const c = this.c;
    c.fillStyle = '#11092895';
    c.fillRect(Math.round(x - r), FLOOR - 1, 2 * r, 3);
    c.fillRect(Math.round(x - r * 0.7), FLOOR - 2, Math.floor(r * 1.4), 5);
  }
  label(text, x, y, size, color = '#fffff3') {
    const c = this.c;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = size + 'px Galmuri, sans-serif';
    c.fillStyle = '#0a0626';
    c.fillText(text, Math.round(x + 1), Math.round(y + 2));
    c.fillStyle = color;
    c.fillText(text, Math.round(x), Math.round(y));
  }
  hero(p, t, echo = false) {
    const c = this.c;
    if (!p) return;
    const { x, y, dir, swing, combo } = p;
    c.save();
    if (p.inv > 0 && !echo) {
      this.ring(x, y - 18, 24, '#9cffff8c');
      if ((t * 12) % 2 >= 1) c.globalAlpha = 0.55;
    }
    if (echo) c.globalAlpha *= 0.86;
    sprites.hero(c, Math.round(x), Math.round(y), dir, t, p.pose, swing, echo, combo);
    if (swing >= 0 && swing < 0.89) {
      c.translate(Math.round(x), Math.round(y - 16));
      c.scale(dir, 1);
      const k = Math.min(1, swing / 0.84);
      c.globalAlpha *= Math.sin(k * 3.14);
      if (combo === 2) {
        c.fillStyle = '#54ccff90';
        c.fillRect(16, -3, 32, 6);
        c.fillStyle = '#caffff';
        c.fillRect(10, -1, 45, 2);
      } else {
        const a = combo === 0 ? -1.98 + k * 2.7 : 0.65 - k * 2.76;
        for (let i = 0; i < 4; i++) {
          const b = a + (combo === 0 ? -1 : 1) * (1.7 - i * 0.3);
          this.ring(
            4,
            0,
            34 - i * 2,
            ['#d5feff', '#34ebff', '#00b5ff8c', '#399aff5a'][i],
            2,
            Math.min(a, b),
            Math.max(a, b)
          );
        }
      }
    }
    c.restore();
  }
  bolt(b, scale) {
    const c = this.c;
    c.save();
    c.translate(Math.round(b.x), Math.round(b.y));
    c.rotate(b.angle);
    if (b.small) c.scale(0.58, 0.58);
    else c.scale(scale, scale);
    const color = b.critical ? '#fff275' : b.echo ? '#89fff4' : '#62f9ff';
    c.fillStyle = b.critical ? '#ee58904c' : '#03baff42';
    c.fillRect(-21, -4, 24, 8);
    c.fillRect(-14, -8, 15, 16);
    c.fillRect(-33, -1, 22, 2);
    if (b.combo === 2) {
      c.fillStyle = color;
      c.fillRect(-19, -2, 24, 5);
      c.fillRect(-13, -4, 14, 9);
      c.fillStyle = 'white';
      c.fillRect(-14, -1, 22, 3);
    } else {
      for (let i = -12; i <= 12; i++) {
        const dx = 2 - Math.floor(i * i * 0.065),
          size = 5 - Math.floor(Math.abs(i) / 3);
        c.fillStyle = b.critical ? '#fe8544' : '#088cff';
        c.fillRect(dx - size * 2, i, size * 2, 1);
        c.fillStyle = color;
        c.fillRect(dx - size, i, size + 1, 1);
        c.fillStyle = '#fff';
        c.fillRect(dx - 1, i, 2, 1);
      }
    }
    c.restore();
  }
  beam(b, t) {
    const c = this.c;
    c.save();
    if (b.horizontal) {
      c.translate(this.w, Math.round(b.pos));
      c.rotate(Math.PI / 2);
    } else c.translate(Math.round(b.pos), -this.top);
    const h = b.horizontal ? this.w : FLOOR + this.top + 4;
    if (b.wait > 0) {
      const f = 1 - b.wait / b.max;
      c.fillStyle = '#ff163a44';
      c.fillRect(-13, 0, 26, h);
      c.fillStyle = '#ff625b';
      c.fillRect(-13, 0, 1, h);
      c.fillRect(12, 0, 1, h);
      c.fillStyle = '#ff9d70aa';
      for (let i = 0; i < h; i += 16) c.fillRect(0, Math.round(i + ((t * 55) % 16)), 1, 8);
      c.fillStyle = 'rgba(255,67,88,' + (f * 0.5 + 0.12 * Math.sin(t * 25)) + ')';
      c.fillRect(-12 * f, 0, 24 * f, h);
    } else {
      for (const [w, color] of [
        [24, '#ff04504d'],
        [17, '#ff145b'],
        [13, '#ffad89'],
        [9, '#fffff3'],
      ]) {
        c.fillStyle = color;
        c.fillRect(-w, 0, 2 * w, h);
      }
    }
    c.restore();
    if (b.wait > 0) {
      const x = b.horizontal ? this.w / 2 : b.pos,
        y = b.horizontal ? FLOOR - 47 : 94;
      c.fillStyle = '#2c0a29';
      c.fillRect(Math.round(x) - 8, y - 9, 16, 18);
      this.label('!', x, y + 1, 14, (t * 6) % 2 < 1 ? '#ff4161' : '#ffdf69');
    }
  }
  enemy(e, t) {
    const c = this.c;
    const x = Math.round(e.x),
      y = Math.round(e.y);
    if (e.type === 'hound') {
      this.shadow(x, 18);
      if (e.charge > 0) {
        c.fillStyle = '#ff274c88';
        c.fillRect(x, FLOOR - 3, e.dir * 130, 2);
        this.label('!', x, y - 35, 14, '#ffdf6a');
      }
    }
    if (e.charge > 0.3) {
      const r = e.type === 'boss' ? 39 : 18;
      this.ring(x, centerY(e), r + (1 - e.charge) * 10, '#ff9f7299');
    }
    sprites.enemy(
      c,
      e.type,
      x,
      y,
      e.dir,
      t + e.id,
      e.flash * (this.lowMotion ? 2 : e.type === 'boss' ? 5 : 9),
      e.charge
    );
    if (e.hp < e.maxHp && e.type !== 'boss') {
      const fy = y - (e.type === 'hound' ? 30 : e.type === 'turret' ? 23 : 18);
      c.fillStyle = '#0a0328';
      c.fillRect(x - 11, fy, 22, 4);
      c.fillStyle = '#ff586f';
      c.fillRect(x - 10, fy + 1, Math.ceil((20 * e.hp) / e.maxHp), 2);
    }
  }
  banner(g) {
    const { c, w } = this,
      t = g.time;
    let label = '',
      color = '#fff',
      sub = '',
      alpha = 1;
    if (g.ending) {
      if (g.next === 'lose') return;
      label = g.next === 'win' ? '시간 해방' : 'WAVE CLEAR';
      sub = g.next === 'win' ? '도시의 시간이 다시 흐르기 시작했다.' : '다음 전투에서 체력 +1';
      color = '#ffdf78';
      alpha = Math.min(1, g.ending * 4);
    } else if (g.back) {
      label = '◀◀  REWIND';
      color = '#9affff';
    } else if (t < 1.85) {
      label = g.wave === 3 ? 'WARNING' : 'WAVE 0' + (g.wave + 1);
      sub = ['황혼의 옥상', '레이저 경계선', '심야의 폭풍', '시간의 파수꾼'][g.wave];
      color = g.wave === 3 ? '#ff5b76' : '#fff8e5';
      alpha = clamp((1.85 - t) * 2.3, 0, 1);
    }
    if (!label) return;
    c.save();
    c.globalAlpha = alpha;
    const y = g.wave === 3 && !g.ending ? 173 : 116;
    const grad = c.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#12092900');
    grad.addColorStop(0.36, '#130b31d9');
    grad.addColorStop(0.64, '#130b31d9');
    grad.addColorStop(1, '#12092900');
    c.fillStyle = grad;
    c.fillRect(0, y - 23, w, sub ? 58 : 44);
    this.label(label, w / 2, y, 24, color);
    if (sub) this.label(sub, w / 2, y + 21, 11, '#ffeffd');
    c.restore();
  }
  draw(g) {
    const { c, w, height, top } = this;
    const t = g.clock,
      shake = this.lowMotion ? 0 : g.shake;
    c.fillStyle = '#0e0821';
    c.fillRect(0, 0, w, height);
    c.save();
    c.translate(Math.round(shake * Math.sin(t * 184)), top + Math.round(shake * Math.sin(t * 257)));
    this.skyline(g);
    for (const b of g.beams) this.beam(b, t);
    for (const e of g.enemies) this.enemy(e, t);
    for (const gem of g.gems) {
      const x = Math.round(gem.x),
        y = Math.round(gem.y);
      c.fillStyle = '#53ffff';
      c.fillRect(x - 1, y - 3, 3, 7);
      c.fillRect(x - 3, y - 1, 7, 3);
      c.fillStyle = 'white';
      c.fillRect(x - 1, y - 1, 3, 3);
    }
    if (g.mirror) {
      const mirror = g.mirror,
        copy = mirror.frames[mirror.step - 1];
      const x = Math.round(copy.x),
        y = Math.round(copy.y);
      c.fillStyle = '#fe3c628c';
      for (let i = 0; i < 10; i++) c.fillRect(x - 13 + i * 3, y - Math.round((t * 65 + i * 5) % 23), 1, 7);
      sprites.hero(c, x, y, copy.dir, t, copy.pose, copy.swing, 'mirror', copy.combo);
      this.label('적의 잔상', x, y - 46, 10, '#ff8872');
      if (mirror.step < 100 && !g.back) {
        this.label('파수꾼이 당신의 시간을 훔쳤다!', w / 2, 60, 13, '#ffba8c');
      }
    }
    const ghost = g.ghost,
      back = g.back;
    if (ghost || back) {
      const frames = (ghost || back).frames;
      let from = ghost ? ghost.step : 0,
        to = back ? frames.length : ghost.step - 1;
      c.fillStyle = '#89ffffa9';
      for (let i = from; i < frames.length; i += 3) {
        const p = frames[i];
        c.fillRect(Math.floor(p.x), Math.floor(p.y - 16), 2, 2);
      }
      if (ghost && frames[to]) {
        const copy = g.projectEcho(frames[to]);
        const cx = Math.round(copy.x),
          cy = Math.round(copy.y);
        c.fillStyle = '#62faff6e';
        for (let i = 0; i < 8; i++) c.fillRect(cx - 12 + i * 3, cy - Math.round((t * 50 + i * 5) % 17), 1, 5);
        this.hero(copy, t, true);
        this.label('ECHO', cx, cy - 45, 9, '#82fffe');
      }
      if (back)
        for (let i = 0; i < to; i += 22) {
          c.globalAlpha = 0.24;
          this.hero(frames[i], t, true);
        }
      c.globalAlpha = 1;
    }
    const p = g.hero;
    this.shadow(p.x, Math.round(16 - (FLOOR - p.y) / 20));
    if (!(g.ending && g.next === 'lose')) this.hero(p, t, !!back);
    for (const b of g.bolts) this.bolt(b, g.power);
    for (const s of g.shots) {
      const x = Math.round(s.x),
        y = Math.round(s.y);
      c.fillStyle = '#ff183673';
      c.fillRect(x - 6, y - 6, 13, 13);
      c.fillStyle = '#b30752';
      c.fillRect(x - 4, y - 5, 9, 11);
      c.fillRect(x - 5, y - 4, 11, 9);
      c.fillStyle = '#ff4817';
      c.fillRect(x - 4, y - 3, 9, 7);
      c.fillRect(x - 3, y - 4, 7, 9);
      c.fillStyle = '#ffffae';
      c.fillRect(x - 2, y - 2, 5, 5);
    }
    for (const b of g.particles) {
      c.fillStyle = b.color;
      c.globalAlpha = Math.min(1, b.life * 5);
      c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }
    for (const r of g.rings) {
      c.globalAlpha = Math.max(0, r.life / 0.34);
      this.ring(r.x, r.y, r.r * (1 - Math.pow(r.life / 0.34, 2)), r.color, 2);
    }
    for (const n of g.notes) {
      c.globalAlpha = Math.min(1, n.life * 4);
      this.label(n.text, n.x, n.y, 11, n.color);
    }
    c.globalAlpha = 1;
    if (g.flash > 0 && !this.lowMotion) {
      c.fillStyle = 'rgba(179,248,255,' + g.flash + ')';
      c.fillRect(0, -top, w, height);
    }
    if (g.red > 0) {
      c.fillStyle = 'rgba(255,26,66,' + g.red * 0.4 + ')';
      c.fillRect(0, -top, w, height);
      c.strokeStyle = '#ff3469';
      c.lineWidth = 6;
      c.strokeRect(0, -top, w, height);
    }
    this.banner(g);
    c.restore();
  }
}
