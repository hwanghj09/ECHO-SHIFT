// One looping score and a small sheet of impact samples, with real-time pitch and filter effects.
(() => {
  'use strict';

  const Audio = window.AudioContext || window.webkitAudioContext;
  const modes = {
    // Mix level, low-pass cutoff, playback speed.
    menu:  [.14, 4200, 1],
    play:  [.33, 19000, 1],
    boss:  [.37, 19000, 1.05946],
    pause: [.08, 860, 1],
    off:   [0, 800, 1]
  };
  let ctx, master, bus, filter, track, impacts;
  let muted = false, mode = 'off';
  const last = new Map();
  const cooldown = { slash: .065, hit: .048, shot: .07, kill: .056, pickup: .048, hover: .055 };

  function ease(param, target, speed) {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(target, ctx.currentTime, speed);
  }

  function mix() {
    const [volume, cutoff, rate] = modes[mode];
    ease(bus.gain, volume, .06);
    ease(filter.frequency, cutoff, .09);
    if (track) ease(track.playbackRate, rate, .12);
  }

  async function load(url) {
    const response = await fetch(url);
    return ctx.decodeAudioData(await response.arrayBuffer());
  }

  function unlock() {
    if (!Audio) return;
    if (!ctx) {
      try {
        ctx = new Audio({ latencyHint: 'interactive' });
      } catch { return; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .9;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 7;
      limiter.ratio.value = 10;
      limiter.attack.value = .002;
      limiter.release.value = .08;
      master.connect(limiter).connect(ctx.destination);

      bus = ctx.createGain();
      bus.gain.value = 0;
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = -3;
      filter.connect(bus).connect(master);
      mix();

      // The game remains playable with just the synthesized cues if assets are unavailable.
      load('./assets/sound/impacts.mp3').then(data => { impacts = data; }).catch(() => {});
      load('./assets/sound/night-shift.mp3').then(data => {
        track = ctx.createBufferSource();
        track.buffer = data;
        track.loop = true;
        track.playbackRate.value = modes[mode][2];
        track.connect(filter);
        track.start();
      }).catch(() => {});
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function mute(value) {
    muted = value;
    if (ctx) ease(master.gain, muted ? 0 : .9, .008);
  }

  function music(next) {
    if (!modes[next] || mode === next) return;
    mode = next;
    if (ctx) mix();
  }

  function impact(start, duration, volume, rate) {
    if (!impacts) return;
    const src = ctx.createBufferSource();
    src.buffer = impacts;
    src.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(master);
    src.start(ctx.currentTime, start, duration);
  }

  // Pitch slides give the controls immediate feedback, even on the first gesture.
  function slide(type, from, to, duration, volume, delay = 0) {
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + .005);
    env.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(env).connect(master);
    osc.start(at);
    osc.stop(at + duration);
  }

  function fx(name) {
    if (!ctx || muted || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (now - last.get(name) < (cooldown[name] || .035)) return;
    last.set(name, now);
    const variation = .95 + Math.random() * .13;
    switch (name) {
      case 'hover':
        slide('sine', 970, 1230, .065, .052);
        break;
      case 'select':
        slide('triangle', 640, 1900, .15, .13);
        slide('triangle', 1290, 2450, .12, .075, .044);
        break;
      case 'jump':
        slide('triangle', 230, 1080, .22, .13);
        slide('square', 165, 640, .14, .025);
        break;
      case 'slash':
        impact(0, .49, .16, variation * 1.33);
        slide('triangle', 400 * variation, 75, .125, .085);
        break;
      case 'hit':
        slide('sine', 260 * variation, 52, .105, .2);
        slide('square', 1560 * variation, 300, .065, .035);
        break;
      case 'kill':
        impact(1.616, .457, .35, variation);
        slide('sine', 160, 41, .235, .24);
        break;
      case 'hurt':
        impact(1.616, .46, .27, .64);
        slide('sawtooth', 308, 50, .32, .14);
        slide('square', 195, 68, .21, .075, .08);
        break;
      case 'pickup':
        slide('sine', 900 * variation, 2330, .155, .095);
        break;
      case 'ready':
        slide('triangle', 480, 2500, .45, .15);
        slide('sine', 1440, 2960, .28, .07, .105);
        break;
      case 'rewind':
        impact(3.42, 1.42, .47, 1.42);
        slide('sine', 50, 350, .55, .17);
        ease(filter.frequency, 400, .034);
        filter.frequency.setTargetAtTime(modes[mode][1], now + .48, .12);
        break;
      case 'wave':
        slide('triangle', 115, 650, .4, .15);
        slide('sine', 1850, 1230, .24, .08, .105);
        break;
      case 'boss':
        for (const delay of [0, .26, .52]) {
          slide('sawtooth', 195, 115, .27, .096, delay);
          slide('sine', 145, 46, .31, .21, delay);
        }
        break;
      case 'shot':
        slide('triangle', 910 * variation, 185, .155, .076);
        break;
      case 'lose':
        impact(1.616, .45, .39, .5);
        slide('sawtooth', 350, 40, 1.1, .083);
        slide('triangle', 375, 37, 1.35, .17);
        break;
      case 'win':
        impact(3.42, 1.44, .22, 1.14);
        for (let i = 0; i < 5; i++)
          slide('triangle', 440, 1000 + i * 450, .39, .15 - i * .018, i * .115);
        break;
    }
  }

  window.sound = { unlock, mute, music, fx };
})();
