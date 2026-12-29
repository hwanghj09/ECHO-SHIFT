// Pixel glyphs for menus, HUD and touch controls.
const icons = {
  play: 'M4 1h2v2h3v2h3v2h2v2h-2v2H9v2H6v2H4z',
  pad: 'M3 3H13V4H15V7H16V14H13V13H12V11H4V13H3V14H0V7H1V4H3ZM3 5V7H2V11H3V9H13V11H14V7H13V5ZM4 5H5V6H6V7H5V8H4V7H3V6H4ZM9 7H10V8H9ZM11 6H12V7H11Z',
  cup: 'M3 1H13V2H16V7H15V8H14V9H12V10H10V11H9V13H12V15H4V13H7V11H6V10H4V9H2V8H1V7H0V2H3ZM2 4V7H4V6H3V4ZM14 4H13V6H12V7H14Z',
  fullscreen: 'M1 1H7V3H3V7H1ZM9 1H15V7H13V3H9ZM1 9H3V13H7V15H1ZM13 9H15V15H9V13H13Z',
  shrink: 'M5 1H7V7H1V5H5ZM9 1H11V5H15V7H9ZM1 9H7V15H5V11H1ZM9 9H15V11H11V15H9Z',
  volume:
    'M0 5H3V4H5V3H6V2H8V14H6V13H5V12H3V11H0ZM9 5H11V6H12V10H11V11H9V9H10V7H9ZM12 2H14V4H15V6H16V10H15V12H14V14H12V12H13V10H14V6H13V4H12Z',
  mute: 'M0 5H3V4H5V3H6V2H8V14H6V13H5V12H3V11H0ZM10 5H12V7H14V5H16V7H15V9H16V11H14V9H12V11H10V9H11V7H10Z',
  pause: 'M3 2H7V14H3ZM9 2H13V14H9Z',
  close: 'M2 2H5V4H7V6H9V4H11V2H14V5H12V7H10V9H12V11H14V14H11V12H9V10H7V12H5V14H2V11H4V9H6V7H4V5H2Z',
  echo: 'M0 7H2V5H4V3H7V13H4V11H2V9H0ZM8 7H10V5H12V3H15V13H12V11H10V9H8Z',
  blade:
    'M1 13H3V11H4V10H2V8H5V7H6V6H7V5H8V4H9V3H10V2H11V1H15V5H14V6H13V7H12V8H11V9H10V10H9V11H8V14H6V12H5V13H4V15H1Z',
  left: 'M2 7H4V5H6V3H8V1H10V6H15V10H10V15H8V13H6V11H4V9H2Z',
  right: 'M14 7H12V5H10V3H8V1H6V6H1V10H6V15H8V13H10V11H12V9H14Z',
  up: 'M7 1H9V3H11V5H13V7H15V9H10V15H6V9H1V7H3V5H5V3H7Z',
  heart: 'M2 2H7V4H9V2H14V4H16V9H14V11H12V13H10V15H6V13H4V11H2V9H0V4H2Z',
  retry: 'M2 1H4V4H5V3H7V2H12V3H14V5H15V11H14V13H12V14H5V13H3V11H6V12H11V11H12V10H13V6H12V5H11V4H8V5H6V6H8V8H2Z',
  home: 'M1 7H3V5H5V3H7V1H9V3H11V5H13V7H15V9H13V15H10V10H6V15H3V9H1Z',
  bolt: 'M8 0H14L9 6H14L3 16L6 9H2Z',
  burst: 'M7 0H9V5H11V3H14V5H12V7H16V9H12V11H14V13H11V11H9V16H7V11H5V13H2V11H4V9H0V7H4V5H2V3H5V5H7Z',
};
const icon = (name) =>
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" fill="' +
  (name === 'cup' ? '#ffc849' : name === 'heart' ? '#ff365e' : 'currentColor') +
  '" d="' +
  icons[name] +
  '"/>' +
  (name === 'cup'
    ? '<path fill="#fff0a8" d="M4 2H6V7H4ZM6 7H7V9H6Z"/><path fill="#da752d" d="M11 3H13V7H11ZM9 7H11V9H9ZM4 14H12V15H4Z"/>'
    : name === 'heart'
      ? '<path fill="#ffa6ae" d="M2 5H3V4H6V6H4V7H2Z"/><path fill="#c51551" d="M14 7H16V9H14V11H12V13H10V15H6V13H9V11H11V9H14Z"/>'
      : '') +
  '</svg>';
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));

// Draw the hand-lettered logotype one scan line at a time.
(() => {
  const g = document.getElementById('logo').getContext('2d');
  const paths = {
    E: [28, 'M0 0H28V7H10V11H25V18H10V23H28V30H0Z'],
    C: [30, 'M5 0H25L30 5V11H20V8L19 7H11L10 8V22L11 23H19L20 22V19H30V25L25 30H5L0 25V5Z'],
    H: [30, 'M0 0H10V11H20V0H30V30H20V19H10V30H0Z'],
    O: [31, 'M5 0H26L31 5V25L26 30H5L0 25V5ZM11 7L10 8V22L11 23H20L21 22V8L20 7Z'],
    S: [30, 'M5 0H26L30 4V9H20V7H10V11H25L30 16V25L25 30H4L0 26V21H10V23H20V19H5L0 14V5Z'],
    I: [10, 'M0 0H10V30H0Z'],
    F: [27, 'M0 0H27V7H10V12H24V19H10V30H0Z'],
    T: [30, 'M0 0H30V8H20V30H10V8H0Z'],
  };
  function word(letters, ox, oy, colors) {
    const buffer = document.createElement('canvas');
    buffer.width = 160;
    buffer.height = 30;
    const pen = buffer.getContext('2d');
    for (const c of letters) {
      pen.fill(new Path2D(paths[c][1]), 'evenodd');
      pen.translate(paths[c][0] + 3, 0);
    }
    const pixels = pen.getImageData(0, 0, 160, 30).data;
    const segments = [];
    for (let y = 0; y < 30; y++) {
      let x = 0;
      const offset = ox + Math.floor((30 - y) * 0.2);
      while (x < 158) {
        if (pixels[(y * 160 + x) * 4 + 3] < 120) {
          x++;
          continue;
        }
        const start = x++;
        while (pixels[(y * 160 + x) * 4 + 3] >= 120) x++;
        segments.push([offset + start, oy + y, x - start, y]);
      }
    }
    for (const [color, dx, dy, pad] of [
      ['#0d0524', -1, 4, 2],
      ['#120831', 0, 0, 2],
      [colors[3], -1, 4, 0],
      [colors[2], 0, 2, 0],
    ]) {
      g.fillStyle = color;
      for (const [x, y, w] of segments) g.fillRect(x + dx - pad, y + dy - pad, w + pad * 2, 1 + pad * 2);
    }
    const paint = g.createLinearGradient(0, oy, 0, oy + 30);
    paint.addColorStop(0, colors[0]);
    paint.addColorStop(1, colors[1]);
    for (const [x, y, w, row] of segments) {
      g.fillStyle = row === 0 ? colors[4] : paint;
      g.fillRect(x, y, w, 1);
    }
  }
  word('ECHO', 17, 4, ['#fffef5', '#f1ebff', '#bea6ed', '#7652b9', '#ffffff']);
  word('SHIFT', 8, 39, ['#ff735c', '#ff1f62', '#cf184f', '#7f144c', '#ffae83']);
  for (const [x, y, w, color] of [
    [8, 17, 16, '#fff'],
    [3, 23, 17, '#f8f5ff'],
    [12, 28, 10, '#f3edff'],
    [0, 51, 16, '#ff515f'],
    [4, 55, 21, '#ff4660'],
    [2, 63, 11, '#ff3263'],
    [130, 56, 23, '#ff4964'],
    [131, 60, 16, '#ff3a66'],
    [130, 65, 11, '#ff3065'],
  ]) {
    g.fillStyle = color;
    g.fillRect(x, y, w, 1);
  }
  g.fillStyle = '#fff';
  g.fillRect(141, 0, 1, 11);
  g.fillRect(136, 5, 11, 1);
  g.fillRect(140, 4, 3, 3);
})();

// Subtle, independent animation of the title sky, aircraft, falling stars and cinders.
const ambience = (() => {
  const canvas = document.getElementById('sky'),
    ctx = canvas.getContext('2d');
  const specks = Array.from({ length: 85 }, () => [Math.random(), Math.random(), Math.random()]);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0,
    h = 0;
  function draw(t) {
    if (w !== Math.round(innerWidth / 2) || h !== Math.round(innerHeight / 2)) {
      w = canvas.width = Math.round(innerWidth / 2);
      h = canvas.height = Math.round(innerHeight / 2);
    }
    ctx.clearRect(0, 0, w, h);
    specks.forEach(([x, y, s], i) => {
      const star = i < 42;
      const px = Math.floor(star ? x * w : ((((x - t * (0.025 + s * 0.022)) % 1) + 1) % 1) * w);
      const py = Math.floor(
        star
          ? y * h * 0.34
          : h * (0.35 + ((((y - t * (0.02 + s * 0.015)) % 1) + 1) % 1) * 0.7) + 6 * Math.sin(t * 1.8 + i)
      );
      ctx.fillStyle = star ? '#fff7fc' : s > 0.4 ? '#ff927f' : '#ff416a';
      ctx.globalAlpha = 0.52 + 0.43 * Math.sin(t * 3 + i * 3);
      ctx.fillRect(px, py, star ? 1 : 1 + Math.floor(s * 3), 1);
      if (star && s > 0.86) {
        ctx.fillRect(px - 2, py, 5, 1);
        ctx.fillRect(px, py - 2, 1, 5);
      }
    });
    const phase = t % 8;
    if (phase < 1.7) {
      ctx.fillStyle = '#ffefff';
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = Math.sin(phase * 1.84) * (1 - i / 40);
        ctx.fillRect(
          Math.floor(w * 0.66 - phase * w * 0.19 + i),
          Math.floor(h * 0.025 + phase * h * 0.15 - i * 0.44),
          2,
          1
        );
      }
    }
    ctx.globalAlpha = 1;
    const blade = document.getElementById('cover').getBoundingClientRect();
    if (innerWidth / innerHeight >= 1.3 && innerWidth / innerHeight <= 2.1) {
      const p = (t % 3) / 3;
      const x = Math.round((blade.left + (0.807 + 0.086 * p) * blade.width) / 2),
        y = Math.round(((0.546 + 0.123 * p) * blade.height) / 2);
      ctx.globalAlpha = Math.pow(Math.sin(p * Math.PI), 6);
      ctx.shadowColor = '#79fcff';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#e5ffff';
      ctx.fillRect(x, y - 5, 1, 11);
      ctx.fillRect(x - 5, y, 11, 1);
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }
  return (t) => {
    if (!reduce) draw(t);
  };
})();
