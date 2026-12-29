(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const view = new BattleView($('arena'), $('night'));
  const storage = {
    get(key) {
      try {
        return localStorage.getItem('echo-shift.' + key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('echo-shift.' + key, String(value));
      } catch {}
    },
  };
  const score = (n) => String(n).padStart(6, '0');
  let best = Number(storage.get('best')) || 0,
    muted = storage.get('mute') === '1';
  let game,
    modal = '',
    guideFrom = '',
    lastHP = '',
    lastTick = 0,
    elapsed = 0,
    prevSky = 0;
  const keys = new Map(),
    pointers = new Map(),
    taps = new Set();
  const buttons = [...document.querySelectorAll('[data-key]')];
  const touch = matchMedia('(any-pointer:coarse)').matches;
  const active = () => game && !modal && game.status === 'play' && !game.ending;
  const clearInput = () => {
    keys.clear();
    pointers.clear();
    taps.clear();
    for (const b of buttons) b.classList.remove('pressed');
  };
  function playMode() {
    if (!game) return 'menu';
    if (modal) return modal === 'end' ? 'off' : 'pause';
    return game.wave === 3 ? 'boss' : 'play';
  }
  function dialog(id = '') {
    clearInput();
    modal = id;
    $('overlay').hidden = !id;
    document.querySelectorAll('.panel').forEach((el) => (el.hidden = el.id !== id));
    document.querySelectorAll('#menu,#tools,#controls').forEach((el) => (el.inert = !!id));
    document.activeElement?.blur();
    if (id) {
      $('overlay').scrollTop = 0;
      const el = $(id).querySelector('button.action, #choices button');
      if (el) el.focus({ preventScroll: true });
    }
    sound.music(playMode());
  }
  function help() {
    guideFrom = modal;
    dialog('manual');
  }
  function escape() {
    if (modal === 'manual') dialog(guideFrom);
    else if (modal === 'paused') dialog();
    else if (active()) dialog('paused');
    else if (modal === 'end') menu();
  }
  function cut() {
    const el = $('curtain');
    el.classList.remove('cut');
    void el.offsetWidth;
    el.classList.add('cut');
  }
  function menu() {
    game = null;
    document.body.dataset.scene = 'menu';
    $('record').textContent = score(best);
    dialog();
    cut();
  }
  function start() {
    sound.unlock();
    view.fit();
    game = new Battle(view.w, sound.fx);
    document.body.dataset.scene = 'play';
    lastHP = '';
    dialog();
    cut();
    hud();
    view.draw(game);
    lastTick = performance.now();
    elapsed = 0;
  }
  function result() {
    clearInput();
    if (game.status === 'upgrade') {
      $('waveDone').textContent = 'WAVE 0' + (game.wave + 1) + ' CLEAR';
      $('choices').replaceChildren();
      perks[game.wave].forEach(([symbol, title, detail], i) => {
        const b = document.createElement('button');
        b.innerHTML = '<i>' + icon(symbol) + '</i><b>' + title + '</b><span>' + detail + '</span>';
        b.onclick = () => {
          game.choose(i);
          dialog();
          cut();
          hud();
          view.draw(game);
        };
        $('choices').appendChild(b);
      });
      dialog('upgrades');
    } else {
      const won = game.status === 'win',
        record = game.score > best;
      if (record) {
        best = game.score;
        storage.set('best', best);
      }
      $('verdict').textContent = won ? 'TIME RESTORED' : 'GAME OVER';
      $('resultTitle').textContent = won ? '도시를 구했습니다' : '시간이 멈췄습니다';
      $('finalPoints').textContent = score(game.score);
      $('resultStats').innerHTML =
        (record ? '<strong>최고 기록 경신!</strong>' : '') +
        '<span>처치 ' +
        game.kills +
        '</span> · <span>최대 ' +
        game.peak +
        ' 콤보</span> · <span>되감기 ' +
        game.shifts +
        '회</span>';
      dialog('end');
    }
  }
  function updateText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  function hud() {
    const g = game;
    if (lastHP !== g.hp + '/' + g.maxHp) {
      $('health').innerHTML = Array.from(
        { length: g.maxHp },
        (_, i) => '<i class="' + (i < g.hp ? '' : 'empty') + '">' + icon('heart') + '</i>'
      ).join('');
      lastHP = g.hp + '/' + g.maxHp;
    }
    const ready = g.energy >= 100 && !g.back && !g.ghost;
    $('hud').classList.toggle('ready', ready);
    buttons.find((b) => b.dataset.key === 'echo').classList.toggle('ready', ready);
    $('fill').style.width = g.energy + '%';
    updateText(
      $('charge'),
      g.ghost
        ? '에코 ' + ((g.ghost.frames.length - g.ghost.step) / 60).toFixed(1) + 's'
        : ready
          ? touch
            ? '되감기 준비'
            : 'SHIFT 준비'
          : 'SHIFT ' + Math.floor(g.energy) + '%'
    );
    updateText($('points'), score(g.score));
    updateText($('stageText'), g.wave === 3 ? '시간의 파수꾼' : 'WAVE 0' + (g.wave + 1) + ' / 04');
    $('bossLife').hidden = !g.boss;
    if (g.boss) $('bossLife').firstElementChild.style.width = Math.max(0, (g.boss.hp / g.boss.maxHp) * 100) + '%';
    updateText($('combo'), g.combo > 1 ? g.combo + ' COMBO' : '');
  }
  function mute() {
    sound.mute(muted);
    $('sound').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
    $('sound').firstElementChild.innerHTML = icon(muted ? 'mute' : 'volume');
    storage.set('mute', muted ? 1 : 0);
  }
  function fullscreenStatus() {
    const full = document.fullscreenElement || document.webkitFullscreenElement;
    $('fullscreen').setAttribute('aria-label', full ? '전체 화면 종료' : '전체 화면');
    $('fullscreen').firstElementChild.innerHTML = icon(full ? 'shrink' : 'fullscreen');
  }
  const root = document.documentElement;
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('fullscreen').hidden = true;
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch {
      $('fullscreen').hidden = true;
    }
  };
  document.addEventListener('fullscreenchange', fullscreenStatus);
  document.addEventListener('webkitfullscreenchange', fullscreenStatus);
  $('sound').onclick = () => {
    muted = !muted;
    mute();
  };
  $('start').onclick = $('again').onclick = start;
  $('help').onclick = $('guide').onclick = help;
  $('pause').onclick = $('resume').onclick = escape;
  document.querySelectorAll('[data-quit]').forEach((el) => (el.onclick = menu));
  document.querySelectorAll('[data-close]').forEach((el) => (el.onclick = escape));
  $('overlay').onclick = (e) => {
    if (e.target === $('overlay') && modal === 'manual') escape();
  };
  document.addEventListener(
    'click',
    (e) => {
      if (!e.target.closest('button:not([data-key])')) return;
      sound.unlock();
      sound.fx('select');
    },
    true
  );
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('button:not([data-key])');
    if (b && !b.contains(e.relatedTarget) && e.pointerType === 'mouse') sound.fx('hover');
  });
  const mapping = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    Space: 'jump',
    KeyW: 'jump',
    ArrowUp: 'jump',
    KeyJ: 'attack',
    KeyZ: 'attack',
    ShiftLeft: 'echo',
    ShiftRight: 'echo',
    KeyK: 'echo',
    KeyX: 'echo',
  };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) escape();
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) {
      sound.unlock();
      muted = !muted;
      mute();
      return;
    }
    if (modal === 'upgrades' && !e.repeat) {
      const opts = [...$('choices').children],
        i = opts.indexOf(document.activeElement);
      if (/^Digit[123]$/.test(e.code)) opts[Number(e.key) - 1]?.click();
      if (e.code.startsWith('Arrow')) {
        const fwd = e.code === 'ArrowDown' || e.code === 'ArrowRight';
        opts[(i + (fwd ? 1 : 2)) % 3].focus();
        e.preventDefault();
      }
    }
    if (modal) return;
    if (!game) {
      if (!e.repeat && (e.code === 'Enter' || e.code === 'Space') && !document.activeElement.matches('button')) {
        e.preventDefault();
        start();
      }
      return;
    }
    const k = mapping[e.code];
    if (k && active()) {
      e.preventDefault();
      if (e.repeat) return;
      keys.set(e.code, k);
      taps.add(k);
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  buttons.forEach((button) => {
    button.onpointerdown = (e) => {
      e.preventDefault();
      if (!active()) return;
      button.setPointerCapture(e.pointerId);
      const k = button.dataset.key;
      pointers.set(e.pointerId, k);
      taps.add(k);
      button.classList.add('pressed');
    };
    button.onpointerup =
      button.onlostpointercapture =
      button.onpointercancel =
        (e) => {
          pointers.delete(e.pointerId);
          if (![...pointers.values()].includes(button.dataset.key)) button.classList.remove('pressed');
        };
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  function suspend() {
    if (active()) dialog('paused');
    clearInput();
  }
  window.addEventListener('blur', suspend);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      suspend();
      sound.music('off');
    } else {
      lastTick = performance.now();
      sound.music(playMode());
    }
  });
  window.addEventListener('resize', () => {
    view.fit();
    if (game) {
      game.resize(view.w);
      view.draw(game);
    }
  });
  function frame(t) {
    const delta = clamp((t - lastTick) / 1000, 0, 0.12);
    lastTick = t;
    if (!game) {
      if (t - prevSky >= 33) {
        ambience(t / 1000);
        prevSky = t;
      }
    } else if (!modal) {
      elapsed += delta;
      while (elapsed >= STEP && game.status === 'play') {
        const input = {};
        for (const k of [...keys.values(), ...pointers.values()]) {
          if (k !== 'jump' && k !== 'echo') input[k] = true;
        }
        for (const k of taps) input[k] = true;
        taps.clear();
        game.tick(input);
        elapsed -= STEP;
      }
      hud();
      view.draw(game);
      if (game.status !== 'play') result();
    }
    requestAnimationFrame(frame);
  }
  $('record').textContent = score(best);
  mute();
  sound.music('menu');
  requestAnimationFrame(frame);
})();
