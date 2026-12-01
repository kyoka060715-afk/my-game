/* ===========================================================
   50-screens.js · 各屏交互（S0 只做页面切换，不做判定）
   =========================================================== */
(function () {
  'use strict';
  var G = window.G = window.G || {};

  // 关卡缩略图：按现有背景素材映射（③ 缺独立素材，与 ① 共用操场背景）
  var THUMB_KEYS = ['bg.lv1', 'bg.lv2', 'bg.lv3', 'bg.lv4'];

  // ---------- SCR-04 教程：打字机 + WebAudio 合成敲键音 ----------
  var TYPE_DELAY = 34;            // 每字 34ms（约 29 字/秒）
  var audioCtx = null;
  var typed = { host: '#scr04-text', segs: [], idx: 0, spans: [], total: 0, shown: 0, typing: false, timer: null };

  // SCR-05 检查流程状态
  var chk = {
    index: 0,          // 当前第几个人（0 起）
    checked: 0,        // 已检查人数（不论对错 +1）
    ok: 0,             // 判定正确的次数（玩家判定与实际相符）
    phase: 'idle',     // dialog / judge / done / end
    busy: false,
    typing: false,
    timer: null,
    spans: [],
    total: 0,
    shown: 0
  };

  // SCR-06 结算：复用同一套打字机（独立 host 与分段）
  var endTyped = { host: '#scr06-text', segs: [], idx: 0, spans: [], total: 0, shown: 0, typing: false, timer: null };
  var ending = { data: null, stamped: false };

  // 首次点击（用户手势）后再建 AudioContext，规避浏览器自动播放限制
  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { audioCtx = null; return; }
    }
    if (audioCtx.state === 'suspended') { audioCtx.resume(); }
  }

  function keySound() {
    if (!audioCtx || audioCtx.state !== 'running') { return; }
    var vol = (G.settings && typeof G.settings.volume === 'number') ? G.settings.volume : 100;
    if (vol <= 0) { return; }
    var t = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    var amp = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 760 + Math.random() * 520;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.03 * (vol / 100), t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  // ---------- 设置：总音量 / BGM 音量（localStorage 持久化） ----------
  var SETTINGS_KEY = 'psid_settings_v1';
  var DEFAULT_SETTINGS = { volume: 60, bgmVolume: 70 };
  var resumingCheck = false;   // 从设置返回检查页时，跳过本轮重置

  function clampVolume(v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) { v = DEFAULT_SETTINGS.volume; }
    if (v < 0) { v = 0; }
    if (v > 100) { v = 100; }
    return v;
  }

  function clampBgmVolume(v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) { v = DEFAULT_SETTINGS.bgmVolume; }
    if (v < 0) { v = 0; }
    if (v > 100) { v = 100; }
    return v;
  }

  function loadSettings() {
    var s = { volume: DEFAULT_SETTINGS.volume, bgmVolume: DEFAULT_SETTINGS.bgmVolume };
    try {
      var raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o.volume === 'number') { s.volume = clampVolume(o.volume); }
        if (o && typeof o.bgmVolume === 'number') { s.bgmVolume = clampBgmVolume(o.bgmVolume); }
      }
    } catch (e) { /* file:// 或隐私模式下存储不可用时，退回内存默认值 */ }
    G.settings = s;
  }

  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings));
    } catch (e) { /* 存储不可用不阻断交互 */ }
  }

  function renderSettings() {
    var s = G.settings || DEFAULT_SETTINGS;
    var fill = G.$('#scr02-vol-fill');
    var val = G.$('#scr02-vol-value');
    if (fill) { fill.style.width = s.volume + '%'; }
    if (val) { val.textContent = s.volume + '%'; }

    var bfill = G.$('#scr02-bgmvol-fill');
    var bval = G.$('#scr02-bgmvol-value');
    if (bfill) { bfill.style.width = s.bgmVolume + '%'; }
    if (bval) { bval.textContent = s.bgmVolume + '%'; }
  }

  function changeVolume(delta) {
    G.settings.volume = clampVolume(G.settings.volume + delta);
    saveSettings();
    renderSettings();
    syncBgm();           // BGM 音量实时生效
    syncLevelBgm();      // 关卡曲与环境声同样实时生效
    ensureAudio();
    keySound();          // 立刻按新音量试听一声；0 时静音
  }

  function changeBgmVolume(delta) {
    G.settings.bgmVolume = clampBgmVolume(G.settings.bgmVolume + delta);
    saveSettings();
    renderSettings();
    syncBgm();
    syncLevelBgm();
  }

  function openSettings(fromId) {
    var from = fromId || G.state.screen;
    if (from === 'SCR-02') { from = 'SCR-00'; }
    G.state.settingsFrom = from;
    renderSettings();
    G.router.go('SCR-02');
  }

  function backFromSettings() {
    var from = G.state.settingsFrom;
    if (!from || from === 'SCR-02') { from = 'SCR-00'; }
    // 从存档屏进设置时，返回直接落到关卡选择，避免 SCR-07 → SCR-02 → SCR-07 循环
    if (from === 'SCR-07') { from = 'SCR-03'; }
    if (from === 'SCR-05') { resumingCheck = true; }
    G.router.go(from);
  }

  loadSettings();

  // ---------- 菜单 BGM：SCR-00 / SCR-03 共用，单元素循环，切屏不重头、不叠音 ----------
  var BGM_SRC = (G.ASSETS && G.ASSETS['bgm.menu']) || 'assets/audio/bgm_menu.wav';
  var BGM_SCREENS = { 'SCR-00': true, 'SCR-03': true };
  var BGM_GAIN = 1.0;            // 总音量 100% 时 BGM 元素音量；与 SFX 共用同一音量值
  var bgmEl = null;
  var bgmUnlocked = false;       // 是否已获得首次用户手势（绕过自动播放限制）
  var bgmGestureBound = false;

  function bgmMixVolume() {
    var total = (G.settings && typeof G.settings.volume === 'number') ? G.settings.volume : DEFAULT_SETTINGS.volume;
    var bgm = (G.settings && typeof G.settings.bgmVolume === 'number') ? G.settings.bgmVolume : DEFAULT_SETTINGS.bgmVolume;
    return Math.max(0, Math.min(1, (total / 100) * (bgm / 100)));
  }

  function bgmTargetVolume() {
    return bgmMixVolume() * BGM_GAIN;
  }

  function ensureBgmEl() {
    if (bgmEl) { return bgmEl; }
    try {
      bgmEl = new Audio(BGM_SRC);
      bgmEl.loop = true;
      bgmEl.preload = 'auto';
      bgmEl.volume = bgmTargetVolume();
    } catch (e) { bgmEl = null; }
    return bgmEl;
  }

  function bgmScreenActive() {
    var sid = G.state.screen;
    if (BGM_SCREENS[sid]) { return true; }
    // 设置屏：仅当从菜单类屏幕（SCR-00 / SCR-03）进入时继续播放，便于实时试听音量
    if (sid === 'SCR-02' && BGM_SCREENS[G.state.settingsFrom]) { return true; }
    return false;
  }

  function tryBgmPlay() {
    var el = ensureBgmEl();
    if (!el || !bgmUnlocked) { return; }
    if (!bgmScreenActive()) { return; }
    if (!el.paused) { return; }
    var p = el.play();
    if (p && typeof p.catch === 'function') {
      // 自动播放仍被拦截时，重新挂起等待下一次用户手势
      p.catch(function () { armBgmGesture(); });
    }
  }

  function armBgmGesture() {
    bgmUnlocked = false;
    if (bgmGestureBound) { return; }
    bgmGestureBound = true;
    var once = function () {
      bgmUnlocked = true;
      bgmGestureBound = false;
      document.removeEventListener('pointerdown', once, true);
      document.removeEventListener('click', once, true);
      document.removeEventListener('keydown', once, true);
      document.removeEventListener('touchstart', once, true);
      tryBgmPlay();
      syncLevelBgm();
    };
    document.addEventListener('pointerdown', once, true);
    document.addEventListener('click', once, true);
    document.addEventListener('keydown', once, true);
    document.addEventListener('touchstart', once, true);
  }

  // 统一入口：按当前屏幕、音量同步播放状态（不重建元素，避免重头播放/叠音）
  function syncBgm() {
    var el = ensureBgmEl();
    if (!el) { return; }
    el.volume = bgmTargetVolume();
    if (!bgmScreenActive()) {
      if (!el.paused) { el.pause(); }
      return;
    }
    tryBgmPlay();
  }

  ensureBgmEl();
  armBgmGesture();

  // ---------- 关卡 BGM：四关共用底曲 + 每关一条环境声 ----------
  // 两个独立循环元素（底曲 60s、环境声 60s）同时播放；离开关卡一起暂停，
  // 回关卡选择只恢复菜单曲，避免叠音。环境声与音乐都受 BGM 音量 × 总音量控制。
  var LEVEL_MUSIC_SRC = (G.ASSETS && G.ASSETS['bgm.level']) || 'assets/audio/bgm_level.wav';
  var LEVEL_AMB_SRC = [
    (G.ASSETS && G.ASSETS['bgm.amb.lv1']) || 'assets/audio/amb_lv1_sports.wav',
    (G.ASSETS && G.ASSETS['bgm.amb.lv2']) || 'assets/audio/amb_lv2_anniversary.wav',
    (G.ASSETS && G.ASSETS['bgm.amb.lv3']) || 'assets/audio/amb_lv3_food.wav',
    (G.ASSETS && G.ASSETS['bgm.amb.lv4']) || 'assets/audio/amb_lv4_flea.wav'
  ];
  var LEVEL_SCREENS = { 'SCR-04': true, 'SCR-05': true };
  var LEVEL_MUSIC_GAIN = 0.95;
  var LEVEL_AMBIENT_GAIN = 0.42;
  var levelEl = null;
  var ambEls = [];

  function levelScreenActive() {
    var sid = G.state.screen;
    if (LEVEL_SCREENS[sid]) { return true; }
    // 设置屏：从关卡屏进入时继续播放，便于实时试听 BGM 音量
    if (sid === 'SCR-02' && LEVEL_SCREENS[G.state.settingsFrom]) { return true; }
    return false;
  }

  function levelIndex() {
    var i = G.state.level;
    if (typeof i !== 'number' || i < 0 || i >= LEVEL_AMB_SRC.length) { i = 0; }
    return i;
  }

  function levelMusicVolume() { return bgmMixVolume() * LEVEL_MUSIC_GAIN; }
  function levelAmbientVolume() { return bgmMixVolume() * LEVEL_AMBIENT_GAIN; }

  function ensureLevelEl() {
    if (levelEl) { return levelEl; }
    try {
      levelEl = new Audio(LEVEL_MUSIC_SRC);
      levelEl.loop = true;
      levelEl.preload = 'auto';
      levelEl.volume = levelMusicVolume();
    } catch (e) { levelEl = null; }
    return levelEl;
  }

  function ensureAmbEl(i) {
    if (ambEls[i]) { return ambEls[i]; }
    try {
      var el = new Audio(LEVEL_AMB_SRC[i]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = levelAmbientVolume();
      ambEls[i] = el;
    } catch (e) { ambEls[i] = null; }
    return ambEls[i];
  }

  function tryLevelPlay(el) {
    if (!el || !bgmUnlocked || !el.paused) { return; }
    var p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () { armBgmGesture(); });
    }
  }

  // 统一入口：按当前屏幕、关卡、音量同步关卡曲与环境声
  function syncLevelBgm() {
    var on = levelScreenActive();
    var idx = levelIndex();

    if (!on) {
      if (levelEl && !levelEl.paused) { levelEl.pause(); }
      for (var k = 0; k < ambEls.length; k++) {
        if (ambEls[k] && !ambEls[k].paused) { ambEls[k].pause(); }
      }
      return;
    }

    var music = ensureLevelEl();
    if (!music) { return; }
    music.volume = levelMusicVolume();
    var amb = ensureAmbEl(idx);
    if (amb) { amb.volume = levelAmbientVolume(); }

    // 只保留当前关卡的环境声，其余一律暂停
    for (var j = 0; j < ambEls.length; j++) {
      if (ambEls[j] && j !== idx && !ambEls[j].paused) { ambEls[j].pause(); }
    }

    tryLevelPlay(music);
    tryLevelPlay(amb);
  }


  // ---------- 存档 / 读档（6 档位 · localStorage） ----------
  var SLOT_COUNT = 6;
  var SLOT_KEY_PREFIX = 'psid_save_slot_';
  var LEGACY_SAVE_KEY = 'psid_save_v1';
  var SAVE_VERSION = 2;
  var storageOk = null;   // null=未探测；true/false=探测结果
  var saveUI = { slot: 0, state: 'empty', data: null };

  // file:// 下部分浏览器会禁用 localStorage：先做一次读写探测
  function canStore() {
    if (storageOk !== null) { return storageOk; }
    try {
      var probe = '__psid_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      storageOk = true;
    } catch (e) {
      storageOk = false;
    }
    return storageOk;
  }

  function storageError() {
    G.toast('浏览器禁用了本地存储，无法存档/读档（file:// 下请换用允许本地存储的浏览器）');
  }

  function formatSaveTime(v) {
    var d = new Date(v);
    if (!v || isNaN(d.getTime())) { return '未知时间'; }
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function slotKey(i) { return SLOT_KEY_PREFIX + i; }

  function validPayload(d, ver) {
    if (!d || d.version !== ver) { return false; }
    var levelOk = typeof d.maxLevel === 'number' && isFinite(d.maxLevel) &&
      d.maxLevel === Math.round(d.maxLevel) && d.maxLevel >= 1 && d.maxLevel <= G.LEVELS.length;
    var sett = d.settings;
    var settOk = sett && typeof sett.volume === 'number' && isFinite(sett.volume) &&
      sett.volume >= 0 && sett.volume <= 100 &&
      (typeof sett.bgmVolume === 'undefined' ||
        (typeof sett.bgmVolume === 'number' && isFinite(sett.bgmVolume) &&
          sett.bgmVolume >= 0 && sett.bgmVolume <= 100));
    var timeOk = d.savedAt && (typeof d.savedAt === 'string' || typeof d.savedAt === 'number');
    return !!(levelOk && settOk && timeOk);
  }

  // 每档独立键：坏档只影响这一档，其他档仍可读
  function inspectSlot(i) {
    if (!canStore()) { return { state: 'storage' }; }
    var raw = null;
    try { raw = window.localStorage.getItem(slotKey(i)); }
    catch (e) { return { state: 'storage' }; }
    if (!raw) { return { state: 'empty' }; }
    try {
      var d = JSON.parse(raw);
      if (!validPayload(d, SAVE_VERSION)) { return { state: 'bad' }; }
      return { state: 'ok', data: d };
    } catch (e) {
      return { state: 'bad' };
    }
  }

  function slotList() {
    var out = [];
    for (var i = 1; i <= SLOT_COUNT; i++) {
      var r = inspectSlot(i);
      out.push({ index: i, state: r.state, data: r.data || null });
    }
    return out;
  }

  function latestValid() {
    var best = null;
    slotList().forEach(function (s) {
      if (s.state !== 'ok') { return; }
      var t = new Date(s.data.savedAt).getTime();
      if (!isFinite(t)) { return; }
      if (!best || t > best.time) { best = { index: s.index, data: s.data, time: t }; }
    });
    return best;
  }

  function refreshContinue() {
    var btn = G.$('#btn-continue');
    if (!btn) { return; }
    var has = !!latestValid();
    btn.disabled = !has;
    if (has) { btn.classList.remove('is-disabled'); } else { btn.classList.add('is-disabled'); }
  }

  function slotMarkup(s) {
    var no = (s.index < 10 ? '0' : '') + s.index;
    if (s.state === 'ok') {
      var lv = G.LEVELS[Math.max(0, s.data.maxLevel - 1)];
      return '<div class="save-slot-no">' + no + '</div>' +
        '<div class="save-slot-state">已有存档</div>' +
        '<div class="save-slot-time">' + formatSaveTime(s.data.savedAt) + '</div>' +
        '<div class="save-slot-progress">已解锁：第 ' + s.data.maxLevel + ' 关 · ' + ((lv && lv.name) || '') + '</div>';
    }
    if (s.state === 'bad') {
      return '<div class="save-slot-no">' + no + '</div>' +
        '<div class="save-slot-state">存档损坏</div>' +
        '<div class="save-slot-time">无法读取</div>' +
        '<div class="save-slot-progress">可点击覆盖保存，不影响其他档位</div>';
    }
    if (s.state === 'storage') {
      return '<div class="save-slot-no">' + no + '</div>' +
        '<div class="save-slot-state">存储不可用</div>' +
        '<div class="save-slot-time">浏览器禁用了本地存储</div>';
    }
    var cur = G.LEVELS[Math.max(0, (G.state.maxLevel || 1) - 1)];
    return '<div class="save-slot-no">' + no + '</div>' +
      '<div class="save-slot-state">空档位</div>' +
      '<div class="save-slot-time">点击保存当前进度</div>' +
      '<div class="save-slot-progress">将保存：第 ' + (G.state.maxLevel || 1) + ' 关 · ' + ((cur && cur.name) || '') + '</div>';
  }

  function renderSlots() {
    var host = G.$('#scr07-slots');
    if (!host) { return; }
    var html = '';
    slotList().forEach(function (s) {
      var cls = 'save-slot' +
        (s.state === 'empty' ? ' is-empty' : '') +
        (s.state === 'bad' ? ' is-bad' : '');
      html += '<button class="' + cls + '" type="button" data-slot="' + s.index + '">' + slotMarkup(s) + '</button>';
    });
    host.innerHTML = html;
  }

  function saveToSlot(i) {
    if (!canStore()) { storageError(); return false; }
    var before = inspectSlot(i);
    var payload = {
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      maxLevel: G.state.maxLevel || 1,
      settings: {
        volume: clampVolume(G.settings.volume),
        bgmVolume: clampBgmVolume(G.settings.bgmVolume)
      }
    };
    try {
      window.localStorage.setItem(slotKey(i), JSON.stringify(payload));
    } catch (e) { storageError(); return false; }
    renderSlots();
    refreshContinue();
    G.toast((before.state === 'empty' ? '已保存到档位 ' : '已覆盖档位 ') + i + ' · ' + formatSaveTime(payload.savedAt));
    return true;
  }

  function applySave(d) {
    G.state.maxLevel = Math.max(1, Math.min(G.LEVELS.length, Math.round(d.maxLevel)));
    G.settings.volume = clampVolume(d.settings.volume);
    G.settings.bgmVolume = (typeof d.settings.bgmVolume === 'number')
      ? clampBgmVolume(d.settings.bgmVolume)
      : DEFAULT_SETTINGS.bgmVolume;      // 旧存档没有该字段时按默认值处理
    saveSettings();
    renderSettings();
    syncBgm();
    syncLevelBgm();
    renderBadges();
    refreshContinue();
  }

  function loadSlot(i) {
    var r = inspectSlot(i);
    if (r.state === 'storage') { storageError(); return false; }
    if (r.state === 'empty') { G.toast('档位 ' + i + ' 是空档位'); return false; }
    if (r.state !== 'ok') { G.toast('档位 ' + i + ' 的存档损坏，无法读取'); return false; }
    applySave(r.data);
    G.toast('已读取档位 ' + i + ' · ' + formatSaveTime(r.data.savedAt));
    G.router.go('SCR-03');
    return true;
  }

  // 旧单槽 psid_save_v1 → 1 号档；1 号档已有有效存档时不覆盖、也不删除旧档
  function migrateLegacySave() {
    if (!canStore()) { return; }
    var raw = null;
    try { raw = window.localStorage.getItem(LEGACY_SAVE_KEY); }
    catch (e) { return; }
    if (!raw) { return; }
    var old = null;
    try { old = JSON.parse(raw); }
    catch (e) { return; }   // 坏旧档保留，不直接丢弃
    if (!validPayload(old, 1)) { return; }
    if (inspectSlot(1).state === 'ok') { return; }
    var migrated = {
      version: SAVE_VERSION,
      savedAt: old.savedAt,
      maxLevel: old.maxLevel,
      settings: old.settings
    };
    try {
      window.localStorage.setItem(slotKey(1), JSON.stringify(migrated));
      window.localStorage.removeItem(LEGACY_SAVE_KEY);
    } catch (e) { return; }
    G.toast('旧存档已迁移到档位 1');
  }

  function openSlotModal(i, r) {
    saveUI.slot = i;
    saveUI.state = r.state;
    saveUI.data = r.data || null;
    var modal = G.$('#scr07-modal');
    if (!modal) { return; }
    modal.classList.add('is-on');
    modal.classList.remove('is-confirm');
    var title = G.$('#scr07-modal-title');
    if (title) { title.textContent = '档位 ' + (i < 10 ? '0' + i : i); }
    var info = G.$('#scr07-modal-info');
    if (info) {
      if (r.state === 'ok') {
        var lv = G.LEVELS[Math.max(0, r.data.maxLevel - 1)];
        info.innerHTML = '存档时间：' + formatSaveTime(r.data.savedAt) +
          '<br>进度：第 ' + r.data.maxLevel + ' 关 · ' + ((lv && lv.name) || '');
      } else {
        info.innerHTML = '该档位存档损坏或版本不兼容，<br>只能覆盖保存，其他档位不受影响。';
      }
    }
    var loadBtn = G.$('#scr07-act-load');
    if (loadBtn) { loadBtn.style.display = r.state === 'ok' ? '' : 'none'; }
  }

  function closeSlotModal() {
    var modal = G.$('#scr07-modal');
    if (modal) {
      modal.classList.remove('is-on');
      modal.classList.remove('is-confirm');
    }
  }

  function openSaveScreen() {
    var from = G.state.screen;
    if (from !== 'SCR-07') { G.state.saveFrom = from; }
    renderSlots();
    G.router.go('SCR-07');
  }

  function continueLatest() {
    var latest = latestValid();
    if (!latest) { G.toast('暂无可读取的存档'); refreshContinue(); return; }
    applySave(latest.data);
    G.toast('已读取最近存档（档位 ' + latest.index + '）· ' + formatSaveTime(latest.data.savedAt));
    G.router.go('SCR-03');
  }

  // 把 ［…］ 切出来做浅红高亮，其余为普通段落
  function splitRuns(text) {
    var runs = [];
    var re = /［[^］]*］/g;
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      if (m.index > last) { runs.push({ text: text.slice(last, m.index), hl: false }); }
      runs.push({ text: m[0], hl: true });
      last = m.index + m[0].length;
    }
    if (last < text.length) { runs.push({ text: text.slice(last), hl: false }); }
    return runs;
  }

  function paintTyped(st) {
    var left = st.shown;
    st.spans.forEach(function (item) {
      item.el.textContent = left > 0 ? item.text.slice(0, left) : '';
      left -= item.text.length;
    });
  }

  function typedCharAt(st, i) {
    var left = i;
    for (var k = 0; k < st.spans.length; k++) {
      var len = st.spans[k].text.length;
      if (left < len) { return st.spans[k].text.charAt(left); }
      left -= len;
    }
    return '';
  }

  function typeStep(st) {
    if (!st.typing) { return; }
    if (st.shown >= st.total) { st.typing = false; return; }
    st.shown++;
    paintTyped(st);
    keySound();
    if (st.shown >= st.total) { st.typing = false; return; }
    var just = typedCharAt(st, st.shown - 1);
    var pause = /[，。！？~、；：]/.test(just) ? 90 : 0;   // 标点处稍作停顿
    st.timer = setTimeout(function () { typeStep(st); }, TYPE_DELAY + pause);
  }

  function loadSegment(st, text) {
    var host = G.$(st.host || '#scr04-text');
    if (!host) { return; }
    host.innerHTML = '';
    st.spans = [];
    st.total = 0;
    st.shown = 0;
    splitRuns(text).forEach(function (run) {
      var span = document.createElement('span');
      if (run.hl) { span.className = 'hl'; }
      host.appendChild(span);
      st.spans.push({ el: span, text: run.text });
      st.total += run.text.length;
    });
    st.typing = true;
    paintTyped(st);
    typeStep(st);
  }

  function finishSegment(st) {
    clearTimeout(st.timer);
    st.shown = st.total;
    st.typing = false;
    paintTyped(st);
  }

  function startTutorial() {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    var hasTutorial = lv && lv.tutorial && lv.tutorial.length;
    typed.segs = hasTutorial ? lv.tutorial : [(lv && lv.intro) || '规则与开场对白在 S1 接入。'];
    typed.idx = 0;

    ensureAudio();
    loadSegment(typed, typed.segs[0]);
  }

  // 点击：打字中→补完本段；本段已完成→下一段；最后一段→进关
  function advanceTutorial() {
    ensureAudio();
    if (typed.typing) { finishSegment(typed); return; }
    if (typed.idx < typed.segs.length - 1) {
      typed.idx++;
      loadSegment(typed, typed.segs[typed.idx]);
      return;
    }
    G.router.go('SCR-05');
  }

  // ---------- SCR-05 检查：对话 → 出示证件 → 判定 → 下一位 ----------
  function peopleList() {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    return (lv && lv.persons) || [];
  }

  // 动态换图：直接写 img.src（mountPictures 只管启动时带 data-asset 的静态图）
  function setPic(box, key, label) {
    if (!box) { return; }
    var src = G.ASSETS ? G.ASSETS[key] : null;
    box.innerHTML = '';
    box.classList.remove('is-missing');
    box.setAttribute('data-label', label || key);
    if (!src) {
      box.classList.add('is-missing');
      return;
    }
    var img = document.createElement('img');
    img.alt = label || '';
    img.draggable = false;
    img.onerror = function () {
      if (box.firstChild === img) { box.innerHTML = ''; }
      box.classList.add('is-missing');
    };
    img.src = src;
    box.appendChild(img);
  }

  // 淡入淡出 + 隐藏时禁止点击
  function setVisible(el, on) {
    if (!el) { return; }
    el.style.opacity = on ? '1' : '0';
    el.style.pointerEvents = on ? 'auto' : 'none';
  }

  function setDisp(el, on) {
    if (!el) { return; }
    el.style.display = on ? 'block' : 'none';
  }

  function isVendor(lv) {
    return !!(lv && (lv.mode === 'vendor' || lv.mode === 'flea'));
  }

  function isFlea(lv) {
    return !!(lv && lv.mode === 'flea');
  }

  // 第三关：申请表状态 + 摊主姓名；第四关：学生摊主显示摊位登记，游客摊主改为游客标识
  function paintVendorPapers(p, lv) {
    var paper = G.$('#scr05-paper');
    if (!paper || !p) { return; }
    var flea = isFlea(lv);
    var visitor = flea && p.kind === 'visitor';
    var cap = G.$('#scr05-paper-cap');
    var name = G.$('#scr05-paper-name');
    var status = G.$('#scr05-paper-status');

    paper.classList.toggle('is-visitor', visitor);
    paper.classList.toggle('is-expired', !flea && !!(p.app && !p.app.valid));

    if (visitor) {
      setPic(G.$('#scr05-paper-art'), 'ui.visitorBadge', '游客标识');
      if (cap) { cap.textContent = '游客标识'; }
      if (name) { name.textContent = p.name; }
      if (status) { status.textContent = '免查证件'; }
      return;
    }
    if (flea) {
      // 学生摊主：申请表位只作摊位登记信息，不作为判定项
      setPic(G.$('#scr05-paper-art'), 'ui.formApply', '摊位登记');
      if (cap) { cap.textContent = '摊位登记'; }
      if (name) { name.textContent = p.name; }
      if (status) { status.textContent = '已登记'; }
      return;
    }
    if (!p.app) { return; }
    setPic(G.$('#scr05-paper-art'), 'ui.formApply', '摊位申请表');
    if (cap) { cap.textContent = '摊位申请表'; }
    if (name) { name.textContent = p.app.name; }
    if (status) { status.textContent = p.app.valid ? '有效' : '已过期'; }
  }

  // 第三关：摊位物品（违禁品与正常物品统一卡片外观，不用样式区分）
  function paintVendorItems(p) {
    var grid = G.$('#scr05-items-grid');
    if (!grid) { return; }
    grid.innerHTML = '';
    var defs = G.ITEMS || {};
    (p.items || []).forEach(function (id) {
      var def = defs[id];
      if (!def) { return; }
      var card = document.createElement('div');
      card.className = 'goods';
      var ico = document.createElement('div');
      ico.className = 'goods-ico';
      if (def.icon && G.ASSETS && G.ASSETS[def.icon]) {
        var img = document.createElement('img');
        img.src = G.ASSETS[def.icon];
        img.alt = def.label;
        img.draggable = false;
        ico.appendChild(img);
      } else {
        var shape = document.createElement('div');
        shape.className = 'shape shape-' + (def.shape || 'cloth');
        ico.appendChild(shape);
      }
      var label = document.createElement('div');
      label.className = 'goods-label';
      label.textContent = def.label;
      card.appendChild(ico);
      card.appendChild(label);
      grid.appendChild(card);
    });
  }

  function openVendorItems() {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    if (!isVendor(lv) || chk.phase !== 'judge') { return; }
    var panel = G.$('#scr05-items');
    if (!panel) { return; }
    panel.classList.add('is-open');
    var sub = G.$('#scr05-items-sub');
    if (sub) { sub.textContent = '已展开 · 可点判定'; }
  }

  function paintCheckCount() {
    var c = G.$('#c-checked');
    var t = G.$('#c-total');
    if (c) { c.textContent = String(chk.checked); }
    if (t) { t.textContent = String(peopleList().length); }
  }

  function paintCheckTyped() {
    var left = chk.shown;
    chk.spans.forEach(function (item) {
      item.el.textContent = left > 0 ? item.text.slice(0, left) : '';
      left -= item.text.length;
    });
  }

  function checkCharAt(i) {
    var left = i;
    for (var k = 0; k < chk.spans.length; k++) {
      var len = chk.spans[k].text.length;
      if (left < len) { return chk.spans[k].text.charAt(left); }
      left -= len;
    }
    return '';
  }

  function checkStep() {
    if (!chk.typing) { return; }
    if (chk.shown >= chk.total) { chk.typing = false; return; }
    chk.shown++;
    paintCheckTyped();
    keySound();
    if (chk.shown >= chk.total) { chk.typing = false; return; }
    var just = checkCharAt(chk.shown - 1);
    var pause = /[，。！？~、；：]/.test(just) ? 90 : 0;
    chk.timer = setTimeout(checkStep, TYPE_DELAY + pause);
  }

  function loadCheckLine(text) {
    var host = G.$('#scr05-text');
    if (!host) { return; }
    clearTimeout(chk.timer);
    host.innerHTML = '';
    chk.spans = [];
    chk.total = 0;
    chk.shown = 0;
    splitRuns(text).forEach(function (run) {
      var span = document.createElement('span');
      if (run.hl) { span.className = 'hl'; }
      host.appendChild(span);
      chk.spans.push({ el: span, text: run.text });
      chk.total += run.text.length;
    });
    chk.typing = true;
    paintCheckTyped();
    checkStep();
  }

  function finishCheckLine() {
    clearTimeout(chk.timer);
    chk.shown = chk.total;
    chk.typing = false;
    paintCheckTyped();
  }

  // 载入第 i 位：换立绘、换对话框素材、开打字机
  function loadPerson(i) {
    var p = peopleList()[i];
    if (!p) { return; }
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    var vendor = isVendor(lv);
    var flea = isFlea(lv);
    var needBib = lv.needBib !== false;   // 第二关只看学生证，不展示号码布
    chk.index = i;
    chk.phase = 'dialog';

    var npc = G.$('#scr05-npc');
    var dlg = G.$('#scr05-dialog');

    setPic(npc, 'char.npc' + p.body + '.' + (p.outfit === 'formal' ? 'formal' : 'sport'), 'NPC 立绘');
    setPic(G.$('#scr05-dlg-art'), 'dlg.npc' + p.body, 'NPC 对话框');

    // 无号码布时，把学生证移到证件区中央，避免右侧空出一块；第三关另有申请表与物品区
    var card = G.$('#scr05-card');
    if (card) {
      card.classList.toggle('is-single', !needBib && !vendor);
      card.classList.toggle('is-vendor', vendor);
    }
    if (!needBib || vendor) { setVisible(G.$('#scr05-bib'), false); }

    // 第三关专用区：换人时先收起，出示证件后再展开
    setDisp(G.$('#scr05-name'), false);
    setDisp(G.$('#scr05-paper'), false);
    setDisp(G.$('#scr05-items'), false);
    var panel = G.$('#scr05-items');
    if (panel) { panel.classList.remove('is-open'); }
    var sub = G.$('#scr05-items-sub');
    if (sub) { sub.textContent = '点击查看'; }
    var nameTag = G.$('#scr05-name');
    if (nameTag && vendor) {
      if (flea) {
        nameTag.textContent = (p.kind === 'visitor' ? '游客摊主：' : '学生摊主：') + p.name;
      } else {
        nameTag.textContent = '摊主：' + p.name;
      }
    }

    var next = G.$('#scr05-next');
    if (next) { next.style.opacity = '1'; }
    if (dlg) { dlg.style.cursor = 'pointer'; }

    var line;
    if (p.line) {
      line = p.line;          // 关卡数据里写死的台词优先（如第一关第一人只显示「...」）
    } else if (G.NPC_LINES && G.NPC_LINES[p.body]) {
      line = G.NPC_LINES[p.body];   // 角色固定台词：四关同一角色通用
      if (line.indexOf('{doc}') >= 0) {
        var docs = G.LEVEL_DOC || [];
        line = line.replace('{doc}', docs[G.state.level] || '学生证');
      }
    } else if (flea) {
      line = p.kind === 'visitor'
        ? '我是' + p.name + '，我是游客摊主，这是我的游客牌；摊上的东西都摆出来了。'
        : '我是' + p.name + '，这是我的学生证；摊上的东西都摆出来了，随便看。';
    } else if (vendor) {
      line = '我是' + p.name + '，这是我的学生证和摊位申请表，摊位上的东西也都摆出来了。';
    } else if (needBib) {
      line = '我是' + p.name + '，给你看我的学生证和号码牌。';
    } else {
      line = '我是' + p.name + '，给你看我的学生证。';
    }
    loadCheckLine(line);
    setVisible(npc, true);
    setVisible(dlg, true);
  }

  function startCheck() {
    clearTimeout(chk.timer);
    chk.typing = false;
    chk.spans = [];
    chk.index = 0;
    chk.checked = 0;
    chk.ok = 0;
    chk.busy = false;
    chk.phase = 'idle';

    paintCheckCount();
    setVisible(G.$('#scr05-npc'), false);
    setVisible(G.$('#scr05-dialog'), false);
    setVisible(G.$('#scr05-card'), false);
    setVisible(G.$('#scr05-bib'), false);
    setVisible(G.$('#scr05-judge'), false);
    setDisp(G.$('#scr05-name'), false);
    setDisp(G.$('#scr05-paper'), false);
    setDisp(G.$('#scr05-items'), false);
    var card = G.$('#scr05-card');
    if (card) { card.classList.remove('is-vendor'); }
    var itemsPanel = G.$('#scr05-items');
    if (itemsPanel) { itemsPanel.classList.remove('is-open'); }
    var itemsSub = G.$('#scr05-items-sub');
    if (itemsSub) { itemsSub.textContent = '点击查看'; }
    var paper = G.$('#scr05-paper');
    if (paper) {
      paper.classList.remove('is-expired');
      paper.classList.remove('is-visitor');
    }
    var paperCap = G.$('#scr05-paper-cap');
    if (paperCap) { paperCap.textContent = '摊位申请表'; }

    if (!peopleList().length) {
      G.toast('本关检查内容尚未接入');
      return;
    }
    loadPerson(0);
  }

  // 对话结束 → 对话框收起（淡出），随后出示证件并放出判定按钮
  function revealPapers() {
    var p = peopleList()[chk.index];
    if (!p) { return; }
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    var needBib = lv.needBib !== false;
    var vendor = isVendor(lv);
    var flea = isFlea(lv);
    var visitor = flea && p.kind === 'visitor';
    chk.phase = 'judge';
    chk.busy = true;

    setVisible(G.$('#scr05-dialog'), false);

    setTimeout(function () {
      // 第四关游客摊主没有学生证，证件位留空，改由申请表位展示游客标识
      if (!visitor) {
        setPic(G.$('#scr05-card'), 'card.npc' + p.cardNo, '学生证');
        setVisible(G.$('#scr05-card'), true);
      } else {
        setVisible(G.$('#scr05-card'), false);
      }
      if (needBib) {
        setPic(G.$('#scr05-bib'), 'bib.npc' + p.bibNo, '号码布');
        setVisible(G.$('#scr05-bib'), true);
      } else {
        setVisible(G.$('#scr05-bib'), false);
      }
      // 第三 / 四关：证件 + 申请表先展示，物品区以盖住的形态出现，玩家可自行点开；
      // 判定按钮从一开始就可用，证件/申请表有问题时可直接判错，不做硬锁
      if (vendor) {
        paintVendorPapers(p, lv);
        paintVendorItems(p);
        setDisp(G.$('#scr05-name'), true);
        setDisp(G.$('#scr05-paper'), true);
        setDisp(G.$('#scr05-items'), true);
      }
      setVisible(G.$('#scr05-judge'), true);
      chk.busy = false;
    }, 260);
  }

  function onCheckDialogClick() {
    if (chk.phase === 'reaction') { advanceReaction(); return; }
    if (chk.phase !== 'dialog' || chk.busy) { return; }
    ensureAudio();
    if (chk.typing) { finishCheckLine(); return; }
    revealPapers();
  }

  // 判定：按当前关卡的检查项计算实际应判结果
  // 第四关 = （学生摊主需学生证本人）+ 商品无四类违禁品；游客摊主免查证件
  // 第三关 = 学生证本人 + 申请表有效且姓名一致 + 物品无违禁品
  // 第二关 = 学生证本人 + 正式校服；第一关 = 运动服 + 本人 + 号码布对应
  function checkAnswer(p) {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    if (isFlea(lv)) {
      if (p.kind !== 'visitor' && p.cardNo !== p.body) { return false; }
      var fleaBanned = G.FLEA_BANNED || [];
      var fleaItems = p.items || [];
      for (var k = 0; k < fleaItems.length; k++) {
        if (fleaBanned.indexOf(fleaItems[k]) >= 0) { return false; }
      }
      return true;
    }
    if (isVendor(lv)) {
      if (p.cardNo !== p.body) { return false; }
      if (!p.app || !p.app.valid || p.app.name !== p.name) { return false; }
      var banned = G.BANNED_ITEMS || [];
      var items = p.items || [];
      for (var i = 0; i < items.length; i++) {
        if (banned.indexOf(items[i]) >= 0) { return false; }
      }
      return true;
    }
    if (lv.needBib === false) {
      return p.outfit === 'formal' && p.cardNo === p.body;
    }
    if (p.outfit !== 'sport') { return false; }
    if (p.cardNo !== p.body) { return false; }
    var s = G.STUDENTS || {};
    var want = s[p.cardNo] ? s[p.cardNo].bib : null;   // 卡上学号对应的号码布数字
    var got = s[p.bibNo] ? s[p.bibNo].bib : null;      // 实际出示的号码布数字
    return want !== null && want === got;
  }

  // ---------- 判定后的反应台词：只有「确实违规 + 玩家判错并抓到」才出 ----------
  // 每个违规类型两条，随机挑一条，避免同一关里重复太多次
  var REACTIONS = {
    id: [
      '等一下，这证上的脸好像不是你吧？',
      '同学，你拿的是谁的学生证啊？'
    ],
    outfitSport: [
      '运动服呢？你穿这身是来当评委的吗？',
      '今天是运动会，这身打扮可进不了场。'
    ],
    outfitFormal: [
      '校庆得穿正式校服，运动装太随意啦。',
      '这身是刚从操场跑过来吗？换正式的再来。'
    ],
    bib: [
      '号码布和学号对不上，拿错了吧？',
      '这个号码不是你的，别想蒙混过关。'
    ],
    appExpired: [
      '申请表过期了，这摊位现在可不算数。',
      '这张申请表早过期啦，回去重新办一张。'
    ],
    appName: [
      '申请表上的名字不是你吧？',
      '名字对不上，这摊位到底是谁的？'
    ],
    'item:r18': [
      '喂喂这种东西不可以带来学校啊！！！',
      '这个……这个绝对不能摆出来吧！'
    ],
    'item:lighter': [
      '打火机？这儿可不能随便点火。',
      '打火机先收起来，摊位烧了算谁的。'
    ],
    'item:cigs': [
      '香烟也不行，学校可不是卖这个的地方。',
      '烟？不行不行，这个赶紧收起来。'
    ],
    'item:medicine': [
      '药品不能随便卖，吃出问题谁负责？',
      '这药可不能摆出来卖，先收好吧。'
    ],
    'item:mold': [
      '都发霉了，你是想让大家吃坏肚子吗？',
      '发霉的食材也敢摆？快收走快收走。'
    ],
    'item:mushroom': [
      '野生蘑菇？吃了要出事的吧！',
      '这蘑菇看着就不对劲，不能卖。'
    ],
    'item:pot': [
      '电锅可不行，这儿没地方给你插电。',
      '带个电锅来摆摊？先收起来吧。'
    ],
    'item:pan': [
      '煎锅也不能在这儿用啊，油烟太大了。',
      '锅具收一收，这儿不是厨房。'
    ],
    other: [
      '这位明显不对劲，不能放进去。',
      '等一下，这里有问题吧？'
    ]
  };

  function bannedItemOf(p) {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    var banned = isFlea(lv) ? (G.FLEA_BANNED || []) : (G.BANNED_ITEMS || []);
    var items = p.items || [];
    for (var i = 0; i < items.length; i++) {
      if (banned.indexOf(items[i]) >= 0) { return items[i]; }
    }
    return null;
  }

  // 按 checkAnswer 的检查顺序找出第一个违规点，用于挑对应台词
  function violationType(p) {
    var lv = G.LEVELS[G.state.level] || G.LEVELS[0];
    if (isFlea(lv)) {
      if (p.kind !== 'visitor' && p.cardNo !== p.body) { return 'id'; }
      var fi = bannedItemOf(p);
      return fi ? 'item:' + fi : null;
    }
    if (isVendor(lv)) {
      if (p.cardNo !== p.body) { return 'id'; }
      if (!p.app || !p.app.valid) { return 'appExpired'; }
      if (p.app.name !== p.name) { return 'appName'; }
      var vi = bannedItemOf(p);
      return vi ? 'item:' + vi : null;
    }
    if (lv.needBib === false) {
      if (p.outfit !== 'formal') { return 'outfitFormal'; }
      if (p.cardNo !== p.body) { return 'id'; }
      return null;
    }
    if (p.outfit !== 'sport') { return 'outfitSport'; }
    if (p.cardNo !== p.body) { return 'id'; }
    var s = G.STUDENTS || {};
    var want = s[p.cardNo] ? s[p.cardNo].bib : null;
    var got = s[p.bibNo] ? s[p.bibNo].bib : null;
    if (want === null || want !== got) { return 'bib'; }
    return null;
  }

  function reactionLine(p) {
    var pool = REACTIONS[violationType(p)] || REACTIONS.other;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ---------- SCR-06 关卡结算（对话式模板，四关通用） ----------
  // 生成结算分段：数字放进［］里沿用浅红高亮；胜负按「成功率 > 80%」判定
  function endingScenes(d) {
    var rate = d.total > 0 ? (d.ok / d.total) : 0;
    var win = rate > 0.8;
    return {
      win: win,
      rate: rate,
      segs: [
        '啊...终于结束了，让我们看看，我们总共招待了［' + d.total + '］人，然后...判定成功了［' + d.ok + '］。',
        win ? '啊，我真厉害啊！>w<' : '呜呜呜我果然还是好失败啊ㅠvㅠ...'
      ]
    };
  }

  // 每关结束时调用：startEnding({ level, total, ok })；结局屏由本函数统一初始化
  function startEnding(data) {
    var total = Number(data.total) || 0;
    var ok = Number(data.ok) || 0;
    var level = (data.level != null) ? data.level : (G.state.level || 0);
    var scene = endingScenes({ total: total, ok: ok });

    ending.data = {
      level: level,
      total: total,
      ok: ok,
      rate: scene.rate,
      win: scene.win
    };
    ending.stamped = false;
    endTyped.segs = scene.segs;
    endTyped.idx = 0;
    clearTimeout(endTyped.timer);
    endTyped.typing = false;

    setPic(G.$('#scr06-bg'), THUMB_KEYS[level] || 'bg.lv1', '结算背景');

    var stamp = G.$('#scr06-stamp');
    if (stamp) {
      stamp.textContent = scene.win ? '通关' : '失败';
      stamp.classList.remove('is-in', 'is-win', 'is-lose');
      stamp.classList.add(scene.win ? 'is-win' : 'is-lose');
      stamp.style.visibility = 'hidden';
    }
    var cont = G.$('#scr06-continue');
    if (cont) {
      cont.style.opacity = '0';
      cont.style.pointerEvents = 'none';
    }
    var hint = G.$('#scr06-next');
    if (hint) { hint.style.opacity = '1'; }

    G.router.go('SCR-06');
  }

  function beginEnding() {
    if (!ending.data) { return; }
    ensureAudio();
    loadSegment(endTyped, endTyped.segs[0]);
  }

  function advanceEnding() {
    if (!ending.data || ending.stamped) { return; }
    ensureAudio();
    if (endTyped.typing) { finishSegment(endTyped); return; }
    if (endTyped.idx < endTyped.segs.length - 1) {
      endTyped.idx++;
      loadSegment(endTyped, endTyped.segs[endTyped.idx]);
      return;
    }
    stampEnding();
  }

  function stampEnding() {
    ending.stamped = true;
    var stamp = G.$('#scr06-stamp');
    var hint = G.$('#scr06-next');
    if (hint) { hint.style.opacity = '0'; }
    if (!stamp) { showEndingContinue(); return; }
    stamp.style.visibility = 'visible';
    void stamp.offsetWidth;              // 强制回流，保证每次都有落下动画
    stamp.classList.add('is-in');
    setTimeout(showEndingContinue, 420);
  }

  function showEndingContinue() {
    var c = G.$('#scr06-continue');
    if (!c) { return; }
    c.style.opacity = '1';
    c.style.pointerEvents = 'auto';
  }

  function exitEnding() {
    var d = ending.data;
    if (!d) { return; }
    var lastLevel = G.LEVELS.length - 1;
    if (d.win) {
      var next = Math.min(d.level + 2, G.LEVELS.length);   // 关卡 1 起算：解锁下一关，最多四关
      if (!G.state.maxLevel || G.state.maxLevel < next) { G.state.maxLevel = next; }
    }
    var allDone = d.win && d.level === lastLevel;
    ending.data = null;
    ending.stamped = false;
    renderBadges();
    G.router.go('SCR-03');
    if (allDone) { G.toast('四关全部完成'); }
  }

  function finishCheck() {
    chk.phase = 'end';
    chk.busy = true;
    startEnding({ level: G.state.level, total: peopleList().length, ok: chk.ok });
  }

  function judgeChoice(playerSaysCorrect) {
    if (chk.phase !== 'judge' || chk.busy) { return; }
    var p = peopleList()[chk.index];
    if (!p) { return; }

    var actualOk = checkAnswer(p);
    chk.checked++;
    if (playerSaysCorrect === actualOk) { chk.ok++; }
    paintCheckCount();

    var nextIndex = chk.index + 1;
    var list = peopleList();
    chk.busy = true;

    // 确实违规、玩家也选了「错误」：先出一小段反应台词，点完再换人
    if (playerSaysCorrect === false && actualOk === false) {
      chk.phase = 'reaction';
      setVisible(G.$('#scr05-card'), false);
      setVisible(G.$('#scr05-bib'), false);
      setVisible(G.$('#scr05-judge'), false);
      setDisp(G.$('#scr05-name'), false);
      setDisp(G.$('#scr05-paper'), false);
      setDisp(G.$('#scr05-items'), false);
      setVisible(G.$('#scr05-dialog'), true);
      loadCheckLine(reactionLine(p));
      return;
    }

    chk.phase = 'done';

    setVisible(G.$('#scr05-npc'), false);
    setVisible(G.$('#scr05-dialog'), false);
    setVisible(G.$('#scr05-card'), false);
    setVisible(G.$('#scr05-bib'), false);
    setVisible(G.$('#scr05-judge'), false);
    setDisp(G.$('#scr05-name'), false);
    setDisp(G.$('#scr05-paper'), false);
    setDisp(G.$('#scr05-items'), false);

    if (nextIndex >= list.length) {
      setTimeout(finishCheck, 320);
      return;
    }
    setTimeout(function () {
      loadPerson(nextIndex);
      chk.busy = false;
    }, 320);
  }

  // 反应台词：点击补完 / 台词读完后再点 → 原方式淡出换人
  function advanceReaction() {
    ensureAudio();
    if (chk.typing) { finishCheckLine(); return; }
    chk.phase = 'done';
    var nextIndex = chk.index + 1;
    var list = peopleList();

    setVisible(G.$('#scr05-npc'), false);
    setVisible(G.$('#scr05-dialog'), false);

    if (nextIndex >= list.length) {
      setTimeout(finishCheck, 320);
      return;
    }
    setTimeout(function () {
      loadPerson(nextIndex);
      chk.busy = false;
    }, 320);
  }

  function renderBadges() {
    var host = G.$('#scr03-badges');
    if (!host) { return; }
    host.innerHTML = '';

    G.LEVELS.forEach(function (lv, i) {
      var maxLevel = G.state.maxLevel || 1;
      var locked = (i >= maxLevel) && !G.state.unlocked;

      var card = document.createElement('div');
      card.className = 'badge' + (locked ? ' is-locked' : '');
      card.style.left = (411 + i * 292) + 'px';    // 411 / 703 / 995 / 1287
      card.setAttribute('data-index', String(i));

      var name = document.createElement('div');
      name.className = 'badge-name';
      name.textContent = lv.name;

      var thumb = document.createElement('div');
      thumb.className = 'badge-thumb';
      var img = document.createElement('img');
      img.src = G.ASSETS[THUMB_KEYS[i]] || '';
      img.alt = lv.name;
      img.draggable = false;
      img.onerror = function () { card.classList.add('thumb-missing'); };
      thumb.appendChild(img);

      card.appendChild(name);
      card.appendChild(thumb);

      if (locked) {
        var lock = document.createElement('span');
        lock.className = 'badge-lock';
        lock.textContent = '未解锁';
        card.appendChild(lock);
      }

      host.appendChild(card);
    });
  }

  function applyLevel(i) {
    var lv = G.LEVELS[i];
    if (!lv) { return; }
    G.state.level = i;

    // 开场与检查界面按关卡切换背景（第二关用体育馆图）
    setPic(G.$('#SCR-04 .scr04-bg'), THUMB_KEYS[i] || 'bg.lv1', '场景背景');
    setPic(G.$('#SCR-05 .scr05-bg'), THUMB_KEYS[i] || 'bg.lv1', '检查背景');

    var topLabel = G.$('#scr05-level');
    if (topLabel) { topLabel.textContent = lv.title; }

    var scene = G.$('#scr04-scene');
    if (scene) { scene.textContent = lv.title; }

    var text = G.$('#scr04-text');
    if (text) { text.textContent = lv.intro || '规则与开场对白在 S1 接入。'; }

    var rules = G.$('#scr04-rules');
    var rulesBody = G.$('#scr04-rules-body');
    if (rulesBody) {
      rulesBody.innerHTML = lv.rules.length
        ? lv.rules.map(function (r) { return '· ' + r; }).join('<br>')
        : '本关规则待定。';
    }
    if (rules) { rules.style.display = ''; }
  }

  function bind() {
    // SCR-00 启动页：新游戏 / 存档（进 6 档位存档屏）/ 设置
    G.on(G.$('#scr00-new'), 'click', function () { G.router.go('SCR-03'); });
    G.on(G.$('#scr00-save'), 'click', openSaveScreen);
    G.on(G.$('#scr00-settings'), 'click', function () { openSettings('SCR-00'); });

    // SCR-01
    G.on(G.$('#btn-newgame'), 'click', function () { G.router.go('SCR-03'); });
    G.on(G.$('#btn-continue'), 'click', continueLatest);
    G.on(G.$('#btn-settings'), 'click', function () { openSettings('SCR-01'); });
    G.on(G.$('#btn-quit'), 'click', function () { G.toast('网页版：直接关闭标签页即可'); });

    // SCR-03（启动页直接进关卡选择；返回启动页前把关卡指针复位，避免带回上一屏状态）
    G.on(G.$('#scr03-back'), 'click', function () {
      applyLevel(0);
      G.router.go('SCR-00');
    });

    G.on(G.$('#scr03-settings'), 'click', function () { openSettings('SCR-03'); });

    var badges = G.$('#scr03-badges');
    G.on(badges, 'click', function (e) {
      var badge = e.target.closest ? e.target.closest('.badge') : null;
      if (!badge) { return; }
      var i = parseInt(badge.getAttribute('data-index'), 10);
      if (badge.classList.contains('is-locked')) {
        G.toast('先完成上一关');
        return;
      }
      applyLevel(i);
      G.router.go('SCR-04');
    });

    // SCR-04：整块对话框点击 = 补完当前段 / 进入下一段 / 进关；右上角 → 跳过
    G.on(G.$('#scr04-dialog'), 'click', advanceTutorial);
    G.on(G.$('#scr04-skip'), 'click', function () { G.router.go('SCR-05'); });
    document.addEventListener('screen:change', function (e) {
      if (e.detail && e.detail.id === 'SCR-04') { startTutorial(); }
    });
    G.on(G.$('#scr04-rules'), 'click', function () {
      var el = G.$('#scr04-rules');
      if (el) { el.style.display = 'none'; }
    });

    // SCR-05：对话框 = 补完/推进；给完证件后出现正确/错误按钮，判定即切下一人
    G.on(G.$('#scr05-dialog'), 'click', onCheckDialogClick);
    G.on(G.$('#btn-pass'), 'click', function () { judgeChoice(true); });
    G.on(G.$('#btn-hold'), 'click', function () { judgeChoice(false); });
    G.on(G.$('#scr05-items-cover'), 'click', openVendorItems);
    G.on(G.$('#scr05-settings'), 'click', function () { openSettings('SCR-05'); });
    document.addEventListener('screen:change', function (e) {
      if (e.detail && e.detail.id === 'SCR-05') {
        if (resumingCheck) { resumingCheck = false; } else { startCheck(); }
      }
    });

    // SCR-06 结算：点击对话框补完/推进，最后盖章；「返回关卡选择」退出
    G.on(G.$('#scr06-dialog'), 'click', advanceEnding);
    G.on(G.$('#scr06-continue'), 'click', exitEnding);
    document.addEventListener('screen:change', function (e) {
      if (e.detail && e.detail.id === 'SCR-06') { beginEnding(); }
    });

    // SCR-07 存档屏：返回进入前的屏幕 / 设置 / 六格档位 / 弹层内的存档·读档·取消
    G.on(G.$('#scr07-back'), 'click', function () {
      var from = G.state.saveFrom;
      if (!from || from === 'SCR-07') { from = 'SCR-00'; }
      G.router.go(from);
    });
    G.on(G.$('#scr07-settings'), 'click', function () { openSettings('SCR-07'); });
    G.on(G.$('#scr07-slots'), 'click', function (e) {
      var card = e.target.closest ? e.target.closest('.save-slot') : null;
      if (!card) { return; }
      var i = parseInt(card.getAttribute('data-slot'), 10);
      if (!isFinite(i)) { return; }
      var r = inspectSlot(i);
      if (r.state === 'storage') { storageError(); return; }
      if (r.state === 'empty') { saveToSlot(i); return; }
      openSlotModal(i, r);
    });
    G.on(G.$('#scr07-act-save'), 'click', function () {
      if (saveToSlot(saveUI.slot)) { closeSlotModal(); }
    });
    G.on(G.$('#scr07-act-load'), 'click', function () {
      if (saveUI.state !== 'ok') { return; }
      var modal = G.$('#scr07-modal');
      if (modal) { modal.classList.add('is-confirm'); }
    });
    G.on(G.$('#scr07-act-cancel'), 'click', closeSlotModal);
    G.on(G.$('#scr07-confirm-yes'), 'click', function () {
      var i = saveUI.slot;
      closeSlotModal();
      loadSlot(i);
    });
    G.on(G.$('#scr07-confirm-no'), 'click', function () {
      var modal = G.$('#scr07-modal');
      if (modal) { modal.classList.remove('is-confirm'); }
    });
    G.on(G.$('#scr07-modal'), 'click', function (e) {
      if (e.target === G.$('#scr07-modal')) { closeSlotModal(); }
    });
    document.addEventListener('screen:change', function (e) {
      if (e.detail && e.detail.id === 'SCR-07') { renderSlots(); refreshContinue(); }
    });

    // SCR-02 设置：返回进入前的屏幕 / 总音量与 BGM 音量增减 / 存档读档（统一跳 6 档屏）
    G.on(G.$('#scr02-back'), 'click', backFromSettings);
    G.on(G.$('#scr02-vol-down'), 'click', function () { changeVolume(-10); });
    G.on(G.$('#scr02-vol-up'), 'click', function () { changeVolume(10); });
    G.on(G.$('#scr02-bgmvol-down'), 'click', function () { changeBgmVolume(-10); });
    G.on(G.$('#scr02-bgmvol-up'), 'click', function () { changeBgmVolume(10); });
    G.on(G.$('#scr02-save'), 'click', openSaveScreen);
    G.on(G.$('#scr02-load'), 'click', openSaveScreen);
    document.addEventListener('screen:change', function (e) {
      if (e.detail && e.detail.id === 'SCR-02') { renderSettings(); }
    });

    document.addEventListener('screen:change', function () {
      syncBgm();          // 单元素续播：菜单屏之间不重头，离开菜单暂停
      syncLevelBgm();     // 关卡曲 + 环境声：进关播放、结算/退出暂停
    });

    // 启动：旧单槽存档迁移到 1 号档；坏档只提示对应档位，其他档照常可用
    migrateLegacySave();
    if (!canStore()) {
      storageError();
    } else {
      var badCount = slotList().filter(function (s) { return s.state === 'bad'; }).length;
      if (badCount) { G.toast('有 ' + badCount + ' 个档位的存档损坏，仅影响对应档位'); }
    }

    renderBadges();
    applyLevel(0);
    refreshContinue();
    syncBgm();
    syncLevelBgm();
  }

  G.screens = { bind: bind, renderBadges: renderBadges, applyLevel: applyLevel, startEnding: startEnding };
})();
