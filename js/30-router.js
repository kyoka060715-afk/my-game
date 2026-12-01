/* ===========================================================
   30-router.js · 屏幕路由（S0 只做切换与转场锁）
   转场期间点击无效；切换后派发 screen:change 便于后续接入
   =========================================================== */
(function () {
  'use strict';
  var G = window.G = window.G || {};

  var lockMs = 320;     // 与 css 的 screen-in 动画时长一致
  var locked = false;
  var lockTimer = null;

  function current() { return G.state.screen; }

  function go(id) {
    if (locked) { return false; }

    var next = document.getElementById(id);
    if (!next) {
      console.warn('[router] 未知屏幕：' + id);
      return false;
    }

    var cur = document.getElementById(G.state.screen);
    if (cur) { cur.classList.remove('is-active'); }
    next.classList.add('is-active');
    G.state.screen = id;

    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(function () { locked = false; }, lockMs);

    G.updateDebug && G.updateDebug();
    document.dispatchEvent(new CustomEvent('screen:change', { detail: { id: id } }));
    return true;
  }

  G.router = {
    go: go,
    current: current,
    isLocked: function () { return locked; }
  };
})();
