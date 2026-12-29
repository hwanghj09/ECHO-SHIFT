// Pixel artwork for ECHO SHIFT. Animation frames are drawn once at game resolution.
(() => {
  'use strict';

  const palette = {
    // Ink, armor, edge light
    '#': '#09071c', x: '#17112d', n: '#2d234d', b: '#494073', p: '#7261a5',
    l: '#b19adf', w: '#ffefd5', v: '#ae6bee',
    // Blade and visor
    t: '#176398', c: '#2aecff', i: '#ebffff',
    // Fabric and reactor
    r: '#711036', m: '#c71945', s: '#ff3151', h: '#ff7a67', o: '#ff9943',
    y: '#ffe072', f: '#fff9d4'
  };
  const ghost = {
    '#': '#074277', x: '#095589', n: '#0c77a6', b: '#1ba7cd', p: '#37dcf8',
    l: '#87ffff', w: '#ffffff', v: '#50ddff',
    t: '#048ecb', c: '#85feff', i: '#ffffff',
    r: '#1f95e6', m: '#39bbf5', s: '#71f7ff', h: '#bcffff', o: '#a2ffff',
    y: '#ffffff', f: '#ffffff'
  };
  const mirror = {
    '#': '#530b38', x: '#771238', n: '#911539', b: '#ba1540', p: '#ef3758',
    l: '#ffa559', w: '#fff7e2', v: '#f55c78',
    t: '#ff325b', c: '#ff954f', i: '#ffefb6',
    r: '#ff3045', m: '#ff5c32', s: '#ff865a', h: '#ffbd62', o: '#ffe47e',
    y: '#ff8351', f: '#fffab9'
  };
  const TAU = Math.PI * 2;
  const { round, floor, cos, sin } = Math;

  // Small integer brushes keep every joint, edge and light on the pixel grid.
  class Art {
    constructor(width, height, originY, colors = palette) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = width;
      this.canvas.height = height;
      this.cx = width / 2;
      this.cy = originY;
      this.ctx = this.canvas.getContext('2d');
      this.ctx.translate(this.cx, this.cy);
      this.colors = colors;
    }
    box(color, x, y, w = 1, h = 1) {
      this.ctx.fillStyle = this.colors[color];
      this.ctx.fillRect(round(x), round(y), w, h);
    }
    stamp(x, y, rows) {
      for (let row = 0; row < rows.length; row++) {
        const pixels = rows[row];
        for (let i = 0, j; i < pixels.length; i = j) {
          for (j = i + 1; pixels[i] === pixels[j]; j++);
          if (pixels[i] !== '.') this.box(pixels[i], x + i, y + row, j - i);
        }
      }
    }
    line(color, x, y, u, v, thickness = 1) {
      const dx = u - x, dy = v - y;
      const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      const offset = floor(thickness / 2);
      this.ctx.fillStyle = this.colors[color];
      for (let step = 0; step <= count; step++) {
        this.ctx.fillRect(round(x + dx * step / count) - offset,
          round(y + dy * step / count) - offset, thickness, thickness);
      }
    }
    disk(color, x, y, r) {
      for (let j = -r; j <= r; j++) {
        const half = floor(Math.sqrt((r + 0.18) ** 2 - j * j));
        this.box(color, x - half, y + j, 2 * half + 1);
      }
    }
    poly(color, ...points) {
      const count = points.length;
      let min = Infinity, max = -Infinity;
      for (let i = 1; i < count; i += 2) {
        min = Math.min(min, points[i]);
        max = Math.max(max, points[i]);
      }
      for (let row = Math.ceil(min); row < max; row++) {
        const xs = [];
        for (let i = 0, j = count - 2; i < count; j = i, i += 2) {
          const y1 = points[i + 1], y2 = points[j + 1];
          if ((y1 > row) !== (y2 > row)) {
            xs.push(round(points[i] + (row - y1) / (y2 - y1) * (points[j] - points[i])));
          }
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) {
          this.box(color, xs[i], row, xs[i + 1] - xs[i] + 1);
        }
      }
    }
    mirror(draw) {
      draw();
      this.ctx.save();
      this.ctx.translate(1, 0);
      this.ctx.scale(-1, 1);
      draw();
      this.ctx.restore();
    }
    draw(ctx, x, y, dir, flash = 0) {
      ctx.save();
      ctx.translate(round(x), round(y));
      if (dir < 0) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.canvas, -this.cx, -this.cy);
      if (flash > 0) {
        if (!this.mask) {
          const mask = this.mask = document.createElement('canvas');
          mask.width = this.canvas.width;
          mask.height = this.canvas.height;
          const m = mask.getContext('2d');
          m.drawImage(this.canvas, 0, 0);
          m.globalCompositeOperation = 'source-in';
          m.fillStyle = '#fff7ed';
          m.fillRect(0, 0, mask.width, mask.height);
        }
        ctx.globalAlpha *= Math.min(1, flash);
        ctx.drawImage(this.mask, -this.cx, -this.cy);
      }
      ctx.restore();
    }
  }

  const frames = new Map();
  function frame(key, paint) {
    let art = frames.get(key);
    if (!art) {
      if (frames.size >= 360) frames.delete(frames.keys().next().value);
      frames.set(key, art = paint());
    }
    return art;
  }

  const hair = [
    '.......p...l......',
    '...p...#p.nn#..p..',
    '....#b.x#nnnx#nx..',
    '.pn..#xxx#xx#xxn#.',
    '..#n#xxnnxxxxnxxb#',
    '...#xbxxnxx#x#xx#.',
    'pn#xxn#xbx##x#x###',
    '..#xxxx#x#xx##x#..',
    '...#nxx#xt#tcccic.',
    '.#bxx##x#tciiii#..',
    '...#x##xx##xn##n#.',
    '...n##xn##x#xx##..',
    '.....#x##x#x#nx#..',
    '......##.######...'
  ];
  const breastplate = [
    '...#######..',
    '..#xpnnxxb#.',
    '.#bnxx#nxxn#',
    '#nxxx#bnx#p#',
    '#xx##pxx#xn#',
    '#nxxbn##xb#.',
    '.##nnnx##x#.',
    '.#bxx###nb#.',
    '..#xxnnxx#..',
    '.#########..',
    '.#bsrr#yy#..',
    '.#########..'
  ];

  function scarf(a, x, y, phase, lifting) {
    const offset = i => round(2.3 * sin(phase - i * 0.26) - i * lifting / 26);
    for (let i = 28; i >= 0; i--) {
      const ty = y + offset(i) + 3;
      if (i < 22) {
        a.box('r', x - i, ty + 1, 1, 2);
        a.box('m', x - i, ty);
      }
      const height = i > 24 ? 1 : i > 20 ? 2 : 3;
      a.box('r', x - i, ty - 3, 1, height + 1);
      a.box(i > 22 ? 'm' : 's', x - i, ty - 3, 1, height);
      if (i < 17 && cos(phase - i * 0.26) < 0) a.box('h', x - i, ty - 3);
    }
  }

  // Each running frame has two knee/boot positions relative to the feet.
  const steps = [
    [[-5,-8,-10,-2], [7,-9,9,-2]],
    [[-5,-8,-12,-4], [6,-7,5,-1]],
    [[-4,-7,-11,-6], [4,-6,1,-1]],
    [[2,-6,-6,-5], [0,-8,-5,-1]],
    [[7,-9,9,-2], [-5,-8,-10,-2]],
    [[6,-7,5,-1], [-5,-8,-12,-4]],
    [[4,-6,1,-1], [-4,-7,-11,-6]],
    [[0,-8,-5,-1], [2,-6,-6,-5]]
  ];

  function leg(a, x, y, [kx, ky, fx, fy], front) {
    const shade = front ? 'n' : 'x', light = front ? 'p' : 'b';
    a.line('#', x, y, kx, ky, 7);
    a.line('#', kx, ky, fx, fy - 2, 5);
    a.line(shade, x, y, kx, ky, 5);
    a.line('x', x, y + 1, kx, ky + 1, 4);
    a.line('x', kx, ky, fx, fy - 2, 3);
    a.line(light, x + 1, y - 3, kx + 2, ky - 2);
    a.line(light, kx - 2, ky + 1, fx - 2, fy - 2);
    a.box('b', kx - 1, ky - 1, 3);
    a.box(front ? 'l' : 'p', kx + 2, ky - 1);
    a.box('#', fx - 2, fy - 2, 5, 3);
    a.box('#', fx + 3, fy - 1, 2, 2);
    a.box(front ? 'b' : 'n', fx - 1, fy - 2, 4);
    a.box(front ? 'p' : 'b', fx + 3, fy - 1);
    a.box('n', fx - 3, fy - 1);
  }

  function katana(a, x, y, angle) {
    const u = cos(angle), v = sin(angle);
    const line = (color, start, end, wide, offset = 0, curve = 0) =>
      a.line(color, x + start*u - offset*v, y + start*v + offset*u,
        x + end*u - (offset+curve)*v, y + end*v + (offset+curve)*u, wide);
    line('#', -6, 5, 4);
    line('b', -6, 4, 2);
    line('y', -6, -5, 2);
    line('t', 4, 20, 4);
    line('t', 19, 25, 3, 0, -1);
    line('c', 4, 20, 3);
    line('c', 19, 26, 2, 0, -1);
    line('i', 4, 20, 1);
    line('i', 19, 26, 1, 0, -1);
    a.line('#', x + 4*u + v*3, y + 4*v - u*3, x + 4*u - v*3, y + 4*v + u*3, 3);
    a.line('y', x + 4*u + v*3, y + 4*v - u*3, x + 4*u - v*3, y + 4*v + u*3);
  }

  function swordsman(pose, next, attack, combo, echo) {
    const a = new Art(108, 72, 62, echo === 'mirror' ? mirror : echo ? ghost : palette);
    const run = pose === 'run', jump = pose === 'jump', fall = pose === 'fall';
    const progress = attack / 10;
    const reach = attack < 0 ? 0 : sin(progress * Math.PI);
    const lead = round(reach * (combo === 2 ? 5 : 3));
    const step = run ? next : 0;
    const hip = -14 + (run ? [0,1,2,1][step % 4] : 0) + round(reach);
    const lean = (run ? 4 : jump ? 2 : 1) + lead;
    const shoulder = hip - 8 + (run ? 1 : 0) + (!run && next > 3 ? 1 : 0);
    const headX = lean + (run ? 2 : 0);
    const phase = next * TAU / 8;
    const s = attack < 0 ? 0 : Math.min(1, Math.max(0, (progress - .04) / .74));
    let angle = run ? -.4 : fall ? -.55 : jump ? -.9 : .31 + .05 * sin(phase);
    let gripX = lean + 7, gripY = shoulder + 7;
    if (attack >= 0) {
      const ease = s * s * (3 - 2 * s);
      angle = [-1.93 + 2.67 * ease, .74 - 2.49 * ease, -.04][combo];
      gripX = lean + round(combo === 2 ? 1 + 11 * reach : 9 + 2 * cos(angle));
      gripY = shoulder + 4 + round(6 * Math.min(0, sin(angle)));
      // The katana tip should graze the roof at the end of a grounded cut.
      if (!jump && !fall) angle = Math.min(angle, Math.asin((-1 - gripY) / 26));
    }
    const legs = run ? steps[step] : jump ? [[-2,-8,-7,-3],[6,-13,3,-7]] :
      fall ? [[-5,-10,-10,-5],[5,-8,5,-1]] :
      [[-5,-8,-8 - lead,-1],[5 + lead,-8,5 + lead,-1]];

    scarf(a, lean - 4, shoulder - 2, phase, fall ? 10 : jump ? -5 : run ? 2 : 1);
    leg(a, 2 + lead, hip, legs[1], false);
    leg(a, lead, hip, legs[0], true);
    a.line('#', lean + 3, shoulder, gripX, gripY, 5);
    a.line('n', lean + 3, shoulder, gripX, gripY, 3);
    a.stamp(lean - 6, shoulder - 2, breastplate);
    a.poly('#', lean - 5, shoulder + 5, lean + 2, shoulder + 8,
      lean - 4, hip + 5, lean - 12, hip + 7);
    a.line('p', lean - 5, shoulder + 5, lean - 11, hip + 5);
    a.line('n', lean - 4, shoulder + 5, lean - 8, hip + 4, 2);
    a.stamp(headX - 10, shoulder - 16, hair);
    a.stamp(lean - 7, shoulder - 5, [
      '.mmrr....rrrr.', 'shsssmsssmmsm.', '.msshhsssmmmsm', '..rmmmrrmsshsm', '....rr..rrrmr.'
    ]);
    const elbowX = lean - 7 - (run ? 2 : 0) - lead;
    const elbowY = shoulder + (run || jump || attack >= 0 ? 3 : 6);
    a.line('#', lean - 3, shoulder + 1, elbowX, elbowY, 6);
    a.line('b', lean - 3, shoulder, elbowX - 1, elbowY, 3);
    a.line('#', elbowX, elbowY, elbowX + (run ? -5 : 0), elbowY + 4, 5);
    a.line('n', elbowX, elbowY, elbowX + (run ? -5 : 0), elbowY + 3, 3);
    a.box('p', elbowX - 2, elbowY + 1, 2);
    a.stamp(lean - 8, shoulder - 1, [
      '..#####.', '.#lppbb#', '#pbnnxx#', '#nxxbbx#', '#xbpn##.', '.###x#..'
    ]);
    katana(a, gripX, gripY, angle);
    a.box('#', gripX - 2, gripY - 2, 5, 5);
    a.box('n', gripX - 1, gripY - 1, 3, 3);
    a.box('p', gripX - 1, gripY - 2, 3);
    a.box('l', gripX + 1, gripY - 1);
    return a;
  }

  function reactor(a, x, y, r, charge) {
    a.disk('#', x, y, r + 2);
    a.disk('r', x, y, r + 1);
    a.disk('s', x, y, r);
    a.disk(charge >= 3 ? 'y' : charge ? 'o' : 'h', x, y, r - 1);
    a.disk('f', x, y, Math.min(r, floor((r + 1) * charge / 5)));
    if (charge >= 3) {
      const beam = r + charge;
      a.box('y', x - beam, y, 2 * beam + 1);
      a.box('f', x - r, y, r * 2 + 1);
      a.box('f', x, y - r, 1, 2 * r + 1);
    }
  }

  function drone(next, charge) {
    const a = new Art(42, 34, 16);
    const flap = round(1.6 * sin(next * TAU / 8));
    a.mirror(() => {
      a.line('#', 4,-1, 11,-2 + flap, 5);
      a.line('b', 4,-2, 11,-3 + flap, 2);
      a.box('s', 10, 3 + flap, 4, next % 2 ? 3 : 4);
      a.box('y', 11, 3 + flap, 2, 2 + (next % 3));
      a.box('m', 10 + (next * 3) % 4, 8 + flap, 1, next % 3);
      a.stamp(8, -10 + flap, [
        '......###.', '.....#hl#.', '...##wnx#.', '..#lbnx##.', '.#bnnxx#..',
        '#ppblbbn#.', '#nxxnnxx#.', '#xsssshx#.', '#nmmrrxn#.', '.#xnnbn#..',
        '.#xbnnx#..', '.#nxxxn#..', '.#######..', '..#ppp#...'
      ]);
      a.stamp(0, -8, [
        '#######..', 'llppbx#..', 'bn#bnn#..', 'x#xnnbb#.', 'xx#xnnpb#',
        'xxx#xxnx#', 'xxxxx#xn#', '######n#.', 'xxxxxn#..', 'xx#xxn#..',
        'xx#xnn#..', '##xbp#...', 'bxnn#....', '#bp#.....', '###......'
      ]);
      a.box('s', 2,-5,3);
    });
    reactor(a, 1, 0, 4, charge);
    a.box('p', -1,6,3);
    return a;
  }

  function hound(next, charge) {
    const a = new Art(52, 36, 33);
    const phase = next * TAU / 8;
    const bob = round(Math.sin(phase * 2));
    // Paired piston legs, with the far legs traveling half a stride apart.
    function legs(side) {
      for (const front of [-1, 1]) {
        const step = phase + side * Math.PI + front * .95;
        const sx = front * 7;
        const x = sx + round(5 * sin(step));
        const y = -2 - Math.max(0, round(4 * cos(step)));
        const knee = round(sx - 4 * front + 3 * sin(step - .6));
        const ky = round((y - 9) / 2) - 1;
        a.line('#', sx, -11 + bob, knee, ky, 6);
        a.line('#', knee, ky, x, y, 4);
        a.line(side ? 'n' : 'b', sx, -11 + bob, knee, ky, 4);
        a.line(side ? 'x' : 'b', knee, ky, x, y, 2);
        a.box('#', x - 2, y - 1, 7, 3);
        a.box(side ? 'b' : 'l', x + 2, y - 1, 2);
        a.box('n', x - 1, y, 4);
        a.box(side ? 'n' : 'l', knee - 1, ky, 3);
      }
    }
    legs(1);
    const dy = round(2 * sin(phase));
    a.line('#', -8,-12, -16,-17 + dy, 4);
    a.line('b', -8,-12, -16,-18 + dy, 2);
    a.line('#', -16,-17 + dy, -19,-23 + dy, 3);
    a.line('s', -16,-17 + dy, -19,-23 + dy);
    a.stamp(-13, -19 + bob, [
      '...######..######.......', '..#wllppb##llppbb#......', '.#lbnnxxnxnnnxxnnn##....',
      '#nnxxx##xn##xxxnppbn#...', '#xx###xxn#msmxxnxxxxn#..', '#b#xrrxn#ssshnx#xxxx#...',
      '#n#xssxn#mmmsmx#xxxn#...', '#b#xrrxx##rrr##xxxnb#...', '.#b#xxxnxxxxxnnxnnn#....',
      '..#bn##############.....'
    ]);
    legs(0);
    a.mirror(() => {
      a.disk('#', 8, -12 + bob, 5);
      a.disk('b', 8, -13 + bob, 4);
      a.disk('n', 8, -12 + bob, 4);
      a.disk('#', 8, -12 + bob, 3);
      a.disk('m', 8, -12 + bob, 2);
      a.box('s', 7, -12 + bob, 3);
      a.line('l', 6, -16 + bob, 10, -16 + bob);
      a.box('p', 11, -15 + bob, 1, 2);
    });
    a.stamp(2, -26 + bob, [
      '###..............', '#hp##............', '.#snn###...##....', '..#mbnnb###pb#...',
      '...#nlppbbnnn#...', '..#pxnnnxnxxxn#..', '.#ln##xxxx####n#.', '.#bnx###########.',
      '.#bx#xrrrrrrrxx#.', '..#nx##xxxxxxxnn#', '...#xnn##bblppnn#', '....##nxxx##l##l#',
      '......#####.#..#.'
    ]);
    a.line(charge ? 'o' : 's', 9,-19+bob, 16,-18+bob, 2);
    a.box('f', 13, -19+bob, 3);
    if (charge > 1) reactor(a, 8,-12+bob, 2, charge);
    return a;
  }

  function turret(next, charge) {
    const a = new Art(54, 48, 22);
    const recoil = round(Math.sin(next * TAU / 8)) - floor(charge / 3);
    a.mirror(() => {
      a.box('m', 5, 11, 4, 4 + next % 2);
      a.box('o', 6, 11, 2, 2 + next % 3);
      a.box('s', 7 - next % 3, 16 + next % 2);
      a.stamp(0, -13, [
        '######.......','bbpbln###....','xnnnnxnbb#...','##nmrrxxnb#..','xxxnssmmxn#..',
        '#xxnxxrrnxn#.','##nnx###xnb#.','xx###xnn#xn#.','xx#xbnxx#xx#.','#x#xnxssxnx#.',
        'xxx#bxxrxnx#.','xx##x#xxxnx#.','##llb##xxnx#.','xxnbxn#xxxx#.','xxxxnx#xxxn#.',
        'xx#xnx#xxxn#.','##xxx#xx#xb#.','xx####x##nn#.','xxxnnxx#xnn#.','xxxnnxx#nnx#.',
        'xxnnxxnxnb#..','##xn##nbbx#..','x#xbxxbbx#...','s#xx####x#...','##xxnnbb#....',
        '.##xxxxx#....','..######.....'
      ]);
      a.box('#', 9, -7, 6, 14);
      a.stamp(10, -16 + recoil, [
        '......##....','.....#bp#...','....#bbn#...','..##nxxn#...','.#lpnnnb#...',
        '#wpnxxxbp#..','#bnxx##xn#..','#x##xxxnx#..','#xpnnnnxbn#.', '#xbx###xxn#.',
        '#xn#shs#xx#.', '#xx#mrr#xx#.', '#xn#xxx#xn#.', '#xn#sss#xx#.', '#xx#mrr#xx#.',
        '#xn#xxx#xn#.', '#xn#sss#xx#.', '#xx#mrr#xx#.', '#xn#####xx#.', '#nxxpppxnb#.',
        '#bxnbbbnxx#.', '.#nxxxxxnn#.', '.#bxx##xnn#.', '..#bnxx##n#.', '...#nnxnb#..',
        '....##nnb#..','......#np#..','.......##...'
      ]);
      a.box(next % 2 ? 'y' : 's', 10, -8 + recoil, 2, 3);
    });
    reactor(a, 1, 0, 6, charge);
    return a;
  }

  function archon(next, charge) {
    const a = new Art(146, 104, 52);
    const phase = next * TAU / 16;
    const open = round(3 * sin(phase)) + charge;
    const lift = round(4 * cos(phase));
    const pulse = next % 4;
    a.mirror(() => {
      // Exhaust and inner actuator.
      for (const x of [13, 27]) {
        const height = 28 + (pulse + x) % 4 * 2;
        const y = x === 13 ? 8 : 2;
        a.poly('m', x - 4,y, x + 4,y, x,height);
        a.poly('s', x - 3,y, x + 3,y, x,height - 3);
        a.poly('y', x - 2,y, x + 2,y, x,height - 6);
        a.box('s', x - 1, height + 2, 1, 2);
      }
      a.line('#', 10,1, 34,-4, 23);
      a.line('b', 10,-4, 34,-9, 8);
      a.line('n', 10,0, 34,-5, 12);
      a.line('x', 10,5, 34,0, 8);
      a.box('#', 22, -10, 5, 19);
      a.box('b', 20, -10, 2, 18);
      a.box('p', 20, -9, 2, 4);
      a.box('s', 23, -8, 2, 12);
      a.box('y', 23, -6, 1, 6);
      // Suspended lower swords.
      a.ctx.save();
      a.ctx.translate(round(open / 2), lift);
      a.poly('#', 33,-3, 51,-7, 49,8, 42,21, 36,32, 31,37, 33,12, 29,8);
      a.poly('b', 34,6, 48,1, 46,10, 33,33, 36,14);
      a.poly('x', 39,6, 47,4, 44,11, 34,30, 38,14);
      a.line('l', 36,15, 33,30);
      a.line('s', 45,7, 35,26, 2);
      a.line('y', 45,7, 39,18);
      a.ctx.restore();
      // Plated wing and upper blade with edge lighting.
      const tip = 62 + round(open / 2), top = -37 - lift;
      a.poly('#', 22,-9, 34,-22, tip,top, tip - 3,top + 11, 52,-9, 47,-3, 31,-3);
      a.poly('b', 29,-14, 36,-22, tip - 2,top + 2, 51,-15, 44,-7, 27,-6);
      a.poly('n', 30,-13, 41,-21, tip - 3,top + 4, 49,-11, 41,-8);
      a.line('l', 36,-21, tip - 2,top + 2);
      a.line('p', 26,-11, 35,-20, 2);
      a.line('x', 37,-12, tip - 5,top + 7, 4);
      a.line('s', 41,-16, tip - 5,top + 6, 2);
      a.line('y', 48,-21, tip - 6,top + 6);
      const side = 61 + round(open / 2), edge = lift + 11;
      a.poly('#', 36,-8, 54,-15, side,edge, 48,6, 43,12, 36,10);
      a.poly('p', 47,-10, 53,-13, side - 2,edge - 3, 49,3, 42,5);
      a.poly('n', 47,-7, 53,-9, side - 3,edge - 3, 49,3, 42,5);
      a.line('l', 52,-12, side - 2,edge - 3);
      a.line('m', 52,-5, side - 4,edge - 4, 2);
      // Large rotating wing bearing.
      a.disk('#', 38,-3, 12);
      a.disk('b', 38,-4, 10);
      a.disk('n', 38,-3, 9);
      for (let i = 0; i < 8; i++) {
        const angle = i * TAU / 8 + phase;
        a.box(i % 2 ? 'p' : 's', 37 + cos(angle)*9, -4 + sin(angle)*9, 2, 2);
      }
      reactor(a, 38,-3, 5, charge > 1 ? 2 : 0);
      a.poly('#', 28,-23, 38,-23, 52,-13, 41,-12, 29,-9, 26,-1, 23,-13);
      a.poly('b', 29,-22, 37,-22, 48,-14, 39,-14, 28,-11, 27,-5, 25,-13);
      a.poly('n', 28,-17, 37,-20, 47,-14, 39,-14, 28,-11, 27,-6);
      a.line('l', 29,-22, 37,-22);
      a.line('p', 37,-22, 47,-15);
      a.line('x', 32,-16, 42,-16, 2);
      a.box('o', 35,-16, 4);
      // Forehead horns and layered face guard.
      a.poly('#', 0,-26, 11,-24, 21,-16, 25,0, 20,10, 14,24, 7,29, 0,34);
      a.poly('b', 0,-25, 10,-23, 20,-15, 23,0, 19,10, 13,23, 0,32);
      a.poly('n', 0,-23, 11,-22, 19,-14, 23,0, 18,8, 11,23, 0,32);
      a.poly('x', 0,-20, 12,-17, 20,-5, 14,15, 8,23, 0,28);
      a.poly('#', 7,-14, 12,-23, 28,-38, 24,-18, 17,-10);
      a.poly('m', 9,-15, 14,-23, 26,-34, 21,-17, 17,-12);
      a.poly('o', 10,-14, 14,-23, 26,-34, 19,-20, 17,-16);
      a.line('y', 14,-22, 26,-34);
      a.line('s', 17,-14, 22,-21);
      a.line('b', 3,-21, 8,-19, 2);
      a.line('s', 2,-18, 6,-16);
      // Flaring lower jaw.
      a.poly('#', 9,9, 22,1, 20,20, 11,32, 9,40, 5,26);
      a.poly('b', 12,10, 20,5, 18,20, 10,30, 9,35, 7,26);
      a.poly('x', 13,12, 19,7, 16,20, 10,30, 9,26);
      a.line('l', 19,8, 17,19);
      a.line('s', 16,12, 11,23, 2);
      for (let i = 0; i < 3; i++) {
        a.line('p', 1,20 + i * 3, 6,17 + i * 3);
      }
    });
    a.disk('#', 0,0,18);
    a.disk('n', 0,0,17);
    a.disk('x', 0,0,15);
    for (let i = 0; i < 16; i++) {
      const angle = i * TAU / 16 - phase * .5;
      a.line(i % 4 === 0 ? 'y' : i % 2 ? 's' : 'b',
        cos(angle)*14, sin(angle)*14, cos(angle)*16, sin(angle)*16, 2);
    }
    reactor(a, 0,0,12,charge);
    a.disk('m', 0,0,9);
    a.disk('r', 0,0,7);
    a.poly('#', -11,0, -3,-4, 4,-4, 11,0, 4,5, -3,5);
    a.poly(charge > 2 ? 'f' : 'o', -8,0, -2,-3, 3,-3, 8,0, 3,4, -2,4);
    a.disk('y', 1,0,4 + floor(charge / 2));
    a.disk('f', 1,0,1 + charge);
    if (charge < 4) a.box('r', 1,-3, 1,7);
    if (charge >= 2) {
      a.box('f', -12 - charge * 2, 0, 25 + charge * 4);
      a.box('f', 0, -3 - charge, 1, 7 + charge * 2);
    }
    return a;
  }

  const enemies = { drone, hound, turret, boss: archon };
  window.sprites = {
    hero(ctx, x, y, dir, t, pose = 'idle', swing = -1, echo = false, combo = 0) {
      const attack = swing < 0 ? -1 : Math.min(10, round(10 * swing));
      const next = floor(t * (pose === 'run' ? 16 : 9)) % 8;
      if (attack < 0) combo = 0;
      const key = [pose, next, attack, combo, echo].join('/');
      frame(key, () => swordsman(pose, next, attack, combo, echo)).draw(ctx, x, y, dir);
    },
    enemy(ctx, type, x, y, dir, t, flash = 0, charge = 0) {
      const next = floor(t * (type === 'hound' ? 18 : 12)) % (type === 'boss' ? 16 : 8);
      const level = Math.min(4, Math.max(0, round(charge * 4)));
      const key = [type, next, level].join('/');
      frame(key, () => enemies[type](next, level)).draw(ctx, x, y, dir, flash);
    }
  };
})();
