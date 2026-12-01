/* ===========================================================
   10-assets.js · 逻辑 ID → 实际路径
   规则：assets/ 下全部 ASCII 命名；原件「游戏素材/」「icon/」保持不动
   S0 只接入最少必要素材（12 张），其余在 S1/S2 再复制
   =========================================================== */
(function () {
  'use strict';
  var G = window.G = window.G || {};

  G.ASSETS = {
    // 背景（规格 6-1 / 6-2 / 6-4；③ 暂借 6-1）
    'bg.lv1': 'assets/bg/lv1_playground.png',
    'bg.lv2': 'assets/bg/lv2_gym.png',
    'bg.lv3': 'assets/bg/lv1_playground.png',   // 缺独立素材：③ 与 ① 共用操场背景
    'bg.lv4': 'assets/bg/lv4_gate.png',

    // 立绘（规格 3-3 / 3-7；S0 只用 1 号角色三套外观做骨架验证）
    'char.stu01.uniform': 'assets/char/stu_01_uniform.png',
    'char.stu01.sport': 'assets/char/stu_01_sport.png',
    'char.stu01.base': 'assets/char/stu_01_base.png',

    // 学生证（规格 4-1 + 4-3 成品图）
    'card.stu01': 'assets/card/stu_01.png',
    'card.stu06': 'assets/card/stu_06.png',

    // 图标（规格 5-7 / 7-10）
    'icon.ok': 'assets/icon/ok_badge.png',
    'icon.ng': 'assets/icon/ng_badge.png',
    'icon.gear': 'assets/icon/gear.png',

    // 启动页按钮图标（原件「icon/新游戏.png」「icon/存档.png」「icon/设置.png」，裁去透明边后复制）
    'icon.btnNew': 'assets/icon/btn_new.png',
    'icon.btnSave': 'assets/icon/btn_save.png',
    'icon.btnGear': 'assets/icon/btn_gear.png',
    'icon.btnBack': 'assets/icon/btn_back.png',
    'icon.btnMinus': 'assets/icon/btn_minus.png',
    'icon.btnPlus': 'assets/icon/btn_plus.png',
    'icon.btnLoad': 'assets/icon/btn_load.png',

    // 应用图标（规格 7-15）
    'ui.appicon': 'assets/ui/app_icon.png',

    // 主菜单/启动图（用户指定「游戏主页图（无icon）」原图复制，图上自带标题，不做清理）
    'ui.menuMain': 'assets/ui/menu_main.png',

    // SCR-04 玩家对话框（原件「游戏素材/对话框玩家.png」裁去透明留白后复制）
    'ui.dialogPlayer': 'assets/ui/dialog_player.png',

    // SCR-05 玩家手部前景（原件「游戏素材/玩家手部.png」原样复制，仅改 ASCII 文件名）
    'ui.playerHands': 'assets/ui/player_hands.png',

    // 第三关（美食节）申请表与违禁品图标（AI 占位图，后续可直接替换同名文件）
    'ui.formApply': 'assets/ui/form_apply.jpg',
    'item.mold': 'assets/item/banned_mold.jpg',
    'item.mushroom': 'assets/item/banned_mushroom.jpg',
    'item.lighter': 'assets/item/banned_lighter.jpg',
    'item.pot': 'assets/item/banned_pot.jpg',
    'item.pan': 'assets/item/banned_pan.jpg',

    // 第四关（跳蚤市场）违禁品图标与游客标识（AI 占位图，后续可直接替换同名文件）
    'item.r18': 'assets/item/banned_r18.jpg',
    'item.cigs': 'assets/item/banned_cigs.jpg',
    'item.medicine': 'assets/item/banned_medicine.jpg',
    'ui.visitorBadge': 'assets/ui/badge_visitor.jpg',

    // 菜单 BGM（本地 WAV，60s 无缝循环；源脚本 tools/gen_menu_bgm.ps1）
    'bgm.menu': 'assets/audio/bgm_menu.wav',

    // 关卡 BGM（四关共用底曲）与环境声（每关一条，60s 循环；源脚本 tools/gen_level_bgm.ps1 / gen_level_ambient.ps1）
    'bgm.level': 'assets/audio/bgm_level.wav',
    'bgm.amb.lv1': 'assets/audio/amb_lv1_sports.wav',
    'bgm.amb.lv2': 'assets/audio/amb_lv2_anniversary.wav',
    'bgm.amb.lv3': 'assets/audio/amb_lv3_food.wav',
    'bgm.amb.lv4': 'assets/audio/amb_lv4_flea.wav'
  };

  // 第一关 NPC 素材：npc1~npc8 三套外观 / 学生证 / 号码布 / 对话框
  for (var n = 1; n <= 8; n++) {
    G.ASSETS['char.npc' + n + '.sport'] = 'assets/char/npc' + n + '_sport.png';
    G.ASSETS['char.npc' + n + '.formal'] = 'assets/char/npc' + n + '_formal.png';
    G.ASSETS['card.npc' + n] = 'assets/card/npc' + n + '.png';
    G.ASSETS['bib.npc' + n] = 'assets/bib/npc' + n + '.png';
    G.ASSETS['dlg.npc' + n] = 'assets/ui/dlg_npc' + n + '.png';
  }

  // SCR-05 判定按钮（原件「icon/正确.png」「icon/错误.png」裁边后复制）
  G.ASSETS['icon.okBtn'] = 'assets/icon/ok_btn.png';
  G.ASSETS['icon.ngBtn'] = 'assets/icon/ng_btn.png';
})();
