/* ===========================================================
   99-debug.js · 仅调试用面板（F2 显示/隐藏）
   交付前整文件删除即可，不会影响其它文件（G.updateDebug 有守卫）
   =========================================================== */
(function () {
  'use strict';
  var G = window.G = window.G || {};

  var gridCellDefs = [
    { name: 'Z-TOP', x: 0, y: 0, w: 1920, h: 96 },
    { name: 'Z-LEFT', x: 60, y: 120, w: 560, h: 840 },
    { name: 'Z-CENTER', x: 648, y: 120, w: 804, h: 840 },
    { name: 'Z-JUDGE', x: 1476, y: 776, w: 384, h: 256 },
    { name: 'Z-BOTTOM', x: 60, y: 1032, w: 1800, h: 48 }
  ];

  var gridBuilt = false;

  function buildGrid() {
    if (gridBuilt) { return; }
    var host = G.$('#grid-overlay');
    if (!host) { return; }
    gridCellDefs.forEach(function (c) {
      var el = document.createElement('div');
      el.className = 'grid-cell';
      el.style.left = c.x + 'px';
      el.style.top = c.y + 'px';
      el.style.width = c.w + 'px';
      el.style.height = c.h + 'px';
      el.textContent = c.name + ' ' + c.w + '×' + c.h;
      host.appendChild(el);
    });
    gridBuilt = true;
  }

  function bind() {
    var panel = G.$('#dev-panel');
    if (!panel) { return; }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'F2') {
        e.preventDefault();
        panel.classList.toggle('is-on');
      }
    });

    G.$all('[data-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-jump');
        if (id === 'SCR-03') { G.screens.renderBadges(); }
        G.router.go(id);
      });
    });

    var unlockBtn = G.$('#dev-unlock');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        G.state.unlocked = !G.state.unlocked;
        unlockBtn.textContent = G.state.unlocked ? '恢复锁定' : '解锁全部';
        G.screens.renderBadges();
      });
    }

    var gridBtn = G.$('#dev-grid');
    if (gridBtn) {
      gridBtn.addEventListener('click', function () {
        buildGrid();
        var host = G.$('#grid-overlay');
        host.classList.toggle('is-on');
        gridBtn.textContent = host.classList.contains('is-on') ? '关闭网格' : '分区网格';
      });
    }

    // 调试：直接预览结算屏（不进整关，仅开发用；交付删本文件即失效）
    function previewEnding(ok) {
      if (!G.screens || !G.screens.startEnding) { return; }
      G.screens.startEnding({ level: G.state.level || 0, total: 10, ok: ok });
    }
    var winBtn = G.$('#dev-win');
    if (winBtn) { winBtn.addEventListener('click', function () { previewEnding(9); }); }
    var loseBtn = G.$('#dev-lose');
    if (loseBtn) { loseBtn.addEventListener('click', function () { previewEnding(5); }); }
  }

  G.debug = { bind: bind };

  // 所有脚本就绪后启动
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', G.boot);
  } else {
    G.boot();
  }
})();
