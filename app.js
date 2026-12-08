(function () {
  'use strict';

  var DHIKRS = [
    { id: 1, text: 'لا إله إلا الله وحده لا شريك له', file: 'dhikr-1.mp3' },
    { id: 2, text: 'سبحان الله وبحمده سبحان الله العظيم', file: 'dhikr-2.mp3' }
  ];

  var KEY = 'tadhkir.';
  function load(k, d) {
    try { var v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); }
    catch (e) { return d; }
  }
  function save(k, v) {
    try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {}
  }

  var state = {
    dhikr: load('dhikr', 1),
    repeatOn: load('repeatOn', false),
    interval: load('interval', 30),
    nextAt: load('nextAt', 0),
    count: load('count', 0)
  };

  var el = {
    dhikrText: document.getElementById('dhikrText'),
    playBtn: document.getElementById('playBtn'),
    playLabel: document.getElementById('playLabel'),
    picks: Array.prototype.slice.call(document.querySelectorAll('.dhikr-pick')),
    toggle: document.getElementById('repeatToggle'),
    intChips: Array.prototype.slice.call(document.querySelectorAll('.int-chip')),
    nextLine: document.getElementById('nextLine'),
    counterBtn: document.getElementById('counterBtn'),
    counterNum: document.getElementById('counterNum'),
    counterHint: document.getElementById('counterHint'),
    resetBtn: document.getElementById('resetBtn'),
    dialog: document.getElementById('resetDialog'),
    resetYes: document.getElementById('resetYes'),
    resetNo: document.getElementById('resetNo'),
    player: document.getElementById('player'),
    unlockBtn: document.getElementById('unlockBtn'),
    audioNote: document.getElementById('audioNote'),
    volumeNote: document.getElementById('volumeNote'),
    testBtn: document.getElementById('testBtn')
  };

  /* ---------- audio ---------- */
  var player = el.player;
  var unlocked = false;

  function currentDhikr() {
    for (var i = 0; i < DHIKRS.length; i++) if (DHIKRS[i].id === state.dhikr) return DHIKRS[i];
    return DHIKRS[0];
  }

  function setPlayingUI(on) {
    el.playBtn.classList.toggle('is-playing', on);
    el.playBtn.setAttribute('aria-label', on ? 'إيقاف الذكر' : 'تشغيل الذكر');
    if (on) el.playLabel.textContent = 'شغّال… اضغط توقّف';
    else if (unlocked) el.playLabel.textContent = 'اسمع الذكر';
  }

  function setUnlocked(on) {
    unlocked = on;
    el.unlockBtn.hidden = on;
    el.volumeNote.hidden = !on;
    el.testBtn.hidden = !on;
    if (on) {
      el.audioNote.textContent = 'الصوت جاهز ✅';
      el.audioNote.classList.remove('warn');
      el.playLabel.textContent = 'اسمع الذكر';
    } else {
      el.audioNote.textContent = 'محتاج دوسة واحدة بس عشان المتصفح يسمح بالصوت';
      el.audioNote.classList.remove('warn');
    }
  }

  function warn(msg) {
    el.audioNote.textContent = msg;
    el.audioNote.classList.add('warn');
    if (!unlocked) el.unlockBtn.hidden = false;
  }

  function playBeep(onOk, onFail) {
    var ok = false;
    var finished = false;
    function onPlaying() { ok = true; }
    function end() {
      if (finished) return;
      finished = true;
      player.removeEventListener('playing', onPlaying);
      player.onended = null;
      if (ok) { if (onOk) onOk(); } else { if (onFail) onFail(); }
    }
    try {
      player.onended = null;
      player.pause();
      player.src = 'beep.wav';
      player.dataset.kind = 'beep';
      player.dataset.file = '';
      player.addEventListener('playing', onPlaying, { once: true });
      var pr = player.play();
      if (pr && pr.catch) pr.catch(function () { setTimeout(end, 60); });
      player.onended = end;
      setTimeout(end, 2500);
    } catch (e) { end(); }
  }

  function playCurrent() {
    var d = currentDhikr();
    try {
      if (player.dataset.kind !== 'dhikr' || player.dataset.file !== d.file) {
        player.src = d.file;
        player.dataset.kind = 'dhikr';
        player.dataset.file = d.file;
      }
      if (player.readyState > 0) player.currentTime = 0;
      var pr = player.play();
      if (pr && pr.catch) {
        pr.catch(function () {
          setPlayingUI(false);
          setUnlocked(false);
          warn('الصوت مقفول — دوس على الزر الذهبي «دوس هنا لتشغيل الصوت»');
        });
      }
    } catch (e) {
      setUnlocked(false);
      warn('الصوت مقفول — دوس على الزر الذهبي «دوس هنا لتشغيل الصوت»');
    }
  }

  function unlock() {
    playBeep(function () {
      setUnlocked(true);
      setTimeout(playCurrent, 140);
    }, function () {
      setUnlocked(false);
      warn('الصوت مقفول — دوس على الزر الذهبي تاني، ولو مفيش صوت زوّد صوت الميديا');
    });
  }

  player.addEventListener('play', function () { if (player.dataset.kind === 'dhikr') setPlayingUI(true); });
  player.addEventListener('pause', function () { setPlayingUI(false); });
  player.addEventListener('ended', function () {
    if (player.dataset.kind === 'dhikr') setPlayingUI(false);
  });
  player.addEventListener('error', function () {
    setPlayingUI(false);
    warn('الملف الصوتي مش محمّل — افتح النت مرة واحدة وشغّل تاني');
  });

  el.unlockBtn.addEventListener('click', unlock);
  el.testBtn.addEventListener('click', function () {
    playBeep(function () {
      el.audioNote.textContent = 'الصوت جاهز ✅ — لو مش سامع، زوّد صوت الميديا';
      el.audioNote.classList.remove('warn');
    }, function () {
      warn('مفيش صوت — زوّد صوت الميديا من زرار الصوت في الموبايل وجرب تاني');
    });
  });

  el.playBtn.addEventListener('click', function () {
    if (!unlocked) { unlock(); return; }
    if (player.paused || player.dataset.kind !== 'dhikr') playCurrent();
    else player.pause();
  });

  /* ---------- dhikr picker ---------- */
  function renderDhikr() {
    var d = currentDhikr();
    el.dhikrText.textContent = d.text;
    el.picks.forEach(function (b) {
      var on = Number(b.getAttribute('data-dhikr')) === d.id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  el.picks.forEach(function (b) {
    b.addEventListener('click', function () {
      state.dhikr = Number(b.getAttribute('data-dhikr'));
      save('dhikr', state.dhikr);
      var wasPlaying = !player.paused && player.dataset.kind === 'dhikr';
      player.pause();
      player.dataset.kind = '';
      player.dataset.file = '';
      renderDhikr();
      if (wasPlaying && unlocked) playCurrent();
    });
  });

  /* ---------- repeat ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }

  function timeLabel(ts) {
    var d = new Date(ts);
    var h = d.getHours(), m = d.getMinutes();
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + two(m) + ' ' + suffix;
  }

  function countdown(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ':' + two(s % 60);
  }

  function renderRepeat() {
    el.toggle.setAttribute('aria-checked', state.repeatOn ? 'true' : 'false');
    el.intChips.forEach(function (b) {
      var on = Number(b.getAttribute('data-min')) === state.interval;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (state.repeatOn && state.nextAt) {
      el.nextLine.classList.remove('off');
      el.nextLine.textContent = 'التنبيه الجاي ' + timeLabel(state.nextAt) +
        ' (بعد ' + countdown(state.nextAt - Date.now()) + ')';
    } else {
      el.nextLine.classList.add('off');
      el.nextLine.textContent = 'التذكير المتكرر مقفول';
    }
  }

  function scheduleNext() {
    state.nextAt = Date.now() + state.interval * 60000;
    save('nextAt', state.nextAt);
    renderRepeat();
  }

  el.toggle.addEventListener('click', function () {
    state.repeatOn = !state.repeatOn;
    save('repeatOn', state.repeatOn);
    if (state.repeatOn) {
      scheduleNext();
      if (!unlocked) unlock();
    } else {
      state.nextAt = 0;
      save('nextAt', 0);
      renderRepeat();
    }
  });

  el.intChips.forEach(function (b) {
    b.addEventListener('click', function () {
      state.interval = Number(b.getAttribute('data-min'));
      save('interval', state.interval);
      if (state.repeatOn) scheduleNext(); else renderRepeat();
    });
  });

  setInterval(function () {
    if (!state.repeatOn || !state.nextAt) return;
    if (Date.now() >= state.nextAt) {
      playCurrent();
      scheduleNext();
      if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    } else {
      renderRepeat();
    }
  }, 1000);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.repeatOn && state.nextAt && Date.now() >= state.nextAt) {
      playCurrent();
      scheduleNext();
    }
  });

  /* ---------- counter ---------- */
  function renderCount() {
    el.counterNum.textContent = state.count;
    if (state.count > 0 && state.count % 33 === 0) {
      el.counterHint.textContent = 'ما شاء الله — ' + state.count + ' تسبيحة';
    } else {
      el.counterHint.textContent = 'اضغط على الدايرة كل ما تسبّح';
    }
  }

  el.counterBtn.addEventListener('click', function () {
    state.count += 1;
    save('count', state.count);
    renderCount();
    el.counterBtn.classList.remove('bump');
    void el.counterBtn.offsetWidth;
    el.counterBtn.classList.add('bump');
    if (navigator.vibrate) navigator.vibrate(12);
  });

  el.resetBtn.addEventListener('click', function () {
    if (el.dialog.showModal) el.dialog.showModal();
    else if (confirm('تصفير العدّاد؟')) { state.count = 0; save('count', 0); renderCount(); }
  });
  el.resetNo.addEventListener('click', function () { el.dialog.close(); });
  el.resetYes.addEventListener('click', function () {
    state.count = 0;
    save('count', 0);
    renderCount();
    el.dialog.close();
  });

  /* ---------- boot ---------- */
  renderDhikr();
  renderCount();
  setUnlocked(false);
  if (state.repeatOn) {
    if (!state.nextAt || state.nextAt < Date.now() - 12 * 3600 * 1000) scheduleNext();
    else renderRepeat();
  } else {
    renderRepeat();
  }

  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) {
        hadController = false;
        location.reload();
      }
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
