/* ===========================================================
   00-boot.js · 命名空间、图片挂载、舞台缩放、启动
   技术红线：不使用 fetch / ES module / CDN，全部传统脚本
   =========================================================== */
(function () {
  'use strict';

  var G = window.G = window.G || {};

  G.$ = function (sel, root) { return (root || document).querySelector(sel); };
  G.$all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  G.on = function (el, type, fn) {
    if (el) { el.addEventListener(type, fn); }
  };

  // 全局运行态（S0 只保留页面与关卡指针）
  G.state = {
    screen: 'SCR-00',
    level: 0,
    unlocked: false,     // 调试用：是否临时解锁 ②③④
    maxLevel: 1,         // 正常解锁进度：已解锁到第几关（1 起算）
    scale: 1,
    assetTotal: 0,
    assetOk: 0,
    assetFail: 0
  };

  var toastTimer = null;

  G.toast = function (msg) {
    var el = G.$('#toast');
    if (!el) { return; }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1900);
  };

  // ---------- 图片挂载：data-asset 自动取路径，缺图降级为占位 ----------
  G.mountPictures = function () {
    var nodes = G.$all('[data-asset]');
    G.state.assetTotal = nodes.length;
    G.state.assetOk = 0;
    G.state.assetFail = 0;

    nodes.forEach(function (box) {
      var key = box.getAttribute('data-asset');
      var src = G.ASSETS ? G.ASSETS[key] : null;
      var label = box.getAttribute('data-label') || key;

      if (!src) {
        box.classList.add('is-missing');
        G.state.assetFail++;
        G.updateDebug && G.updateDebug();
        return;
      }

      var img = document.createElement('img');
      img.alt = label;
      img.draggable = false;
      img.onload = function () {
        G.state.assetOk++;
        G.updateDebug && G.updateDebug();
      };
      img.onerror = function () {
        box.classList.add('is-missing');
        G.state.assetFail++;
        if (img.parentNode) { img.parentNode.removeChild(img); }
        G.updateDebug && G.updateDebug();
      };
      img.src = src;
      box.appendChild(img);
    });

    G.updateDebug && G.updateDebug();
  };

  // ---------- 1920×1080 舞台等比缩放（contain + 居中 + 黑边） ----------
  G.fitStage = function () {
    var stage = G.$('#stage');
    if (!stage) { return; }
    var k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    G.state.scale = k;
    stage.style.transform = 'scale(' + k + ')';
    G.updateDebug && G.updateDebug();
  };

  // ---------- 调试面板数值刷新 ----------
  G.updateDebug = function () {
    var s = G.state;
    var elScreen = G.$('#dev-screen');
    var elScale = G.$('#dev-scale');
    var elAssets = G.$('#dev-assets');
    if (elScreen) { elScreen.textContent = 'screen: ' + s.screen; }
    if (elScale) { elScale.textContent = 'scale: ' + s.scale.toFixed(3); }
    if (elAssets) { elAssets.textContent = 'assets: ' + s.assetOk + ' / ' + s.assetTotal + (s.assetFail ? ('  缺 ' + s.assetFail) : ''); }
  };

  // ---------- 启动 ----------
  G.boot = function () {
    G.mountPictures();
    G.fitStage();
    if (G.screens && G.screens.bind) { G.screens.bind(); }
    if (G.debug && G.debug.bind) { G.debug.bind(); }
    if (G.router) { G.router.go('SCR-00'); }
    window.addEventListener('resize', G.fitStage);
    // 双击 / 右键在本原型中无意义，统一屏蔽，避免误触
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  };
})();
