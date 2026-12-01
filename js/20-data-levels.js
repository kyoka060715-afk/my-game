/* ===========================================================
   20-data-levels.js · 关卡静态数据（S0 仅用于文案与徽章）
   依据：规格 §2.4 关卡选择、§2.5 开场
   人数（level.total）尚未定案（D-01），S0 不展示人数
   =========================================================== */
(function () {
  'use strict';
  var G = window.G = window.G || {};

  // 第一关学生档案：素材编号 → 卡面信息（姓名/班级/学号）与号码布数字
  // 号码布数字来自「npcN号码布」素材：首位为年级（初一1 / 初二2 / 初三3），后两位为学号末两位
  // 例：初二A班 XXX01 ↔ 211、初一A班 XXX04 ↔ 114、初三A班 XXX06 ↔ 316
  var STUDENTS = {
    1: { name: '加加', cls: '初二A班', sid: 'XXX01', bib: 211 },
    2: { name: '和穗', cls: '初二A班', sid: 'XXX02', bib: 212 },
    3: { name: 'ratmik', cls: '初二A班', sid: 'XXX03', bib: 213 },
    4: { name: '木木', cls: '初一A班', sid: 'XXX04', bib: 114 },
    5: { name: '苗多', cls: '初二A班', sid: 'XXX05', bib: 215 },
    6: { name: '西西', cls: '初三A班', sid: 'XXX06', bib: 316 },
    7: { name: '小黑', cls: '初三A班', sid: 'XXX07', bib: 317 },
    8: { name: '大山', cls: '初三A班', sid: 'XXX08', bib: 318 }
  };
  G.STUDENTS = STUDENTS;

  // 各关实际要出示的证件说法：NPC 固定台词里的 {doc} 按当前关卡替换
  G.LEVEL_DOC = ['学生证和号码布', '学生证', '学生证和摊位申请表', '学生证'];

  // NPC 固定台词：按立绘/对话框素材编号挂在角色身上，四关同一角色出现都用这句
  // npc1（body 1）的「...」写在第一关第一条 person 的 line 字段里，保持原样
  G.NPC_LINES = {
    2: '呐啊~我的{doc}',
    3: '我的给你。',
    4: 'hello侑侑，又见面啦，给你看我的{doc}',
    5: 'hihi，今天还这么忙吗？',
    6: '嗯哼~',
    7: '这是我的喵，请过目吧',
    8: '这是我的哦'
  };

  // 第一关 10 人：body=立绘/对话框素材编号，cardNo=出示的学生证编号，
  // bibNo=出示的号码布编号，expect=应判结果，reason=核对用说明
  var LV1_PERSONS = [
    { name: '加加',   body: 1, outfit: 'sport',  cardNo: 1, bibNo: 1, expect: true,  reason: '运动服 / 学生证本人 / 号码布 211 对应 XXX01',
      line: '...' },
    { name: 'ratmik', body: 3, outfit: 'sport',  cardNo: 3, bibNo: 3, expect: true,  reason: '运动服 / 学生证本人 / 号码布 213 对应 XXX03' },
    { name: '西西',   body: 6, outfit: 'sport',  cardNo: 1, bibNo: 1, expect: false, reason: '学生证是加加的（非本人）' },
    { name: '和穗',   body: 2, outfit: 'sport',  cardNo: 2, bibNo: 2, expect: true,  reason: '运动服 / 学生证本人 / 号码布 212 对应 XXX02' },
    { name: '苗多',   body: 5, outfit: 'sport',  cardNo: 5, bibNo: 6, expect: false, reason: '号码布 316 与学号 XXX05 不对应' },
    { name: '小黑',   body: 7, outfit: 'formal', cardNo: 7, bibNo: 7, expect: false, reason: '未穿运动服' },
    { name: '木木',   body: 4, outfit: 'sport',  cardNo: 4, bibNo: 4, expect: true,  reason: '运动服 / 学生证本人 / 号码布 114 对应 XXX04' },
    { name: '大山',   body: 8, outfit: 'sport',  cardNo: 8, bibNo: 8, expect: true,  reason: '运动服 / 学生证本人 / 号码布 318 对应 XXX08' },
    { name: '加加',   body: 1, outfit: 'sport',  cardNo: 1, bibNo: 2, expect: false, reason: '号码布 212 与学号 XXX01 不对应' },
    { name: '和穗',   body: 2, outfit: 'formal', cardNo: 2, bibNo: 2, expect: false, reason: '未穿运动服' }
  ];

  // 第二关 14 人：两项检查 = 学生证本人 + 正式校服；对错严格交替（T/F/T/F…）
  // 错误样本交替使用「运动服不合格」与「学生证非本人」两类，避免连续同答案
  var LV2_PERSONS = [
    { name: '加加',   body: 1, outfit: 'formal', cardNo: 1, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: 'ratmik', body: 3, outfit: 'sport',  cardNo: 3, expect: false, reason: '运动服不合格（证件本人）' },
    { name: '和穗',   body: 2, outfit: 'formal', cardNo: 2, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: '苗多',   body: 5, outfit: 'formal', cardNo: 7, expect: false, reason: '学生证是小黑的（非本人）' },
    { name: '木木',   body: 4, outfit: 'formal', cardNo: 4, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: '西西',   body: 6, outfit: 'sport',  cardNo: 6, expect: false, reason: '运动服不合格（证件本人）' },
    { name: '大山',   body: 8, outfit: 'formal', cardNo: 8, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: '加加',   body: 1, outfit: 'formal', cardNo: 2, expect: false, reason: '学生证是和穗的（非本人）' },
    { name: '小黑',   body: 7, outfit: 'formal', cardNo: 7, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: '和穗',   body: 2, outfit: 'sport',  cardNo: 2, expect: false, reason: '运动服不合格（证件本人）' },
    { name: '西西',   body: 6, outfit: 'formal', cardNo: 6, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: '木木',   body: 4, outfit: 'formal', cardNo: 8, expect: false, reason: '学生证是大山的（非本人）' },
    { name: '苗多',   body: 5, outfit: 'formal', cardNo: 5, expect: true,  reason: '正式校服 / 学生证本人' },
    { name: 'ratmik', body: 3, outfit: 'sport',  cardNo: 3, expect: false, reason: '运动服不合格（证件本人）' }
  ];

  // 第三关物品库：banned=true 即违禁品；normal 物品仅作干扰项
  var ITEM_DEFS = {
    mold:     { label: '发霉食材', banned: true,  icon: 'item.mold' },
    mushroom: { label: '野生蘑菇', banned: true,  icon: 'item.mushroom' },
    lighter:  { label: '打火机',   banned: true,  icon: 'item.lighter' },
    pot:      { label: '电锅',     banned: true,  icon: 'item.pot' },
    pan:      { label: '煎锅',     banned: true,  icon: 'item.pan' },
    tomato:   { label: '番茄',     banned: false, shape: 'tomato' },
    cabbage:  { label: '白菜',     banned: false, shape: 'cabbage' },
    bowl:     { label: '碗',       banned: false, shape: 'bowl' },
    ladle:    { label: '汤勺',     banned: false, shape: 'ladle' },
    tray:     { label: '托盘',     banned: false, shape: 'tray' },
    chopsticks: { label: '筷子',   banned: false, shape: 'chopsticks' },
    apron:    { label: '围裙',     banned: false, shape: 'apron' },
    cloth:    { label: '抹布',     banned: false, shape: 'cloth' },

    // 第四关（跳蚤市场）：四类违禁品 + 正常二手货干扰项
    r18:      { label: 'R18 刊物', banned: true,  icon: 'item.r18' },
    cigs:     { label: '香烟',     banned: true,  icon: 'item.cigs' },
    medicine: { label: '药品',     banned: true,  icon: 'item.medicine' },
    book:     { label: '旧书',     banned: false, shape: 'book' },
    doll:     { label: '玩偶',     banned: false, shape: 'doll' },
    cup:      { label: '杯子',     banned: false, shape: 'cup' },
    clothes:  { label: '衣服',     banned: false, shape: 'clothes' },
    shoes:    { label: '旧鞋',     banned: false, shape: 'shoes' },
    cd:       { label: 'CD',       banned: false, shape: 'cd' },
    bag:      { label: '背包',     banned: false, shape: 'bag' },
    toy:      { label: '玩具',     banned: false, shape: 'toy' },
    lamp:     { label: '台灯',     banned: false, shape: 'lamp' }
  };
  G.ITEMS = ITEM_DEFS;
  G.BANNED_ITEMS = ['mold', 'mushroom', 'lighter', 'pot', 'pan'];
  G.FLEA_BANNED = ['r18', 'lighter', 'cigs', 'medicine'];

  // 第三关 15 人：三项 = 学生证本人 + 申请表（有效/姓名一致）+ 物品无违禁品
  // 对错严格交替（T/F/T/F…，8 正 7 错）；错误样本分散在学生证、申请表、五类违禁品上
  var LV3_PERSONS = [
    { name: '加加',   body: 1, outfit: 'formal', cardNo: 1, app: { name: '加加',   valid: true },  items: ['tomato', 'bowl'],                    expect: true,  reason: '证件本人 / 申请表有效且姓名一致 / 只有正常食材餐具' },
    { name: 'ratmik', body: 3, outfit: 'sport',  cardNo: 3, app: { name: 'ratmik', valid: true },  items: ['mushroom', 'tomato'],                 expect: false, reason: '摊位有野生蘑菇' },
    { name: '和穗',   body: 2, outfit: 'formal', cardNo: 2, app: { name: '和穗',   valid: true },  items: ['cabbage', 'ladle'],                   expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '苗多',   body: 5, outfit: 'sport',  cardNo: 5, app: { name: '苗多',   valid: false }, items: ['tomato', 'bowl'],                     expect: false, reason: '摊位申请表已过期' },
    { name: '木木',   body: 4, outfit: 'formal', cardNo: 4, app: { name: '木木',   valid: true },  items: ['tomato', 'cabbage', 'tray'],          expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '西西',   body: 6, outfit: 'sport',  cardNo: 6, app: { name: '西西',   valid: true },  items: ['lighter', 'bowl'],                    expect: false, reason: '摊位有打火机' },
    { name: '小黑',   body: 7, outfit: 'formal', cardNo: 7, app: { name: '小黑',   valid: true },  items: ['bowl', 'chopsticks'],                 expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '大山',   body: 8, outfit: 'sport',  cardNo: 8, app: { name: '大山',   valid: true },  items: ['pot', 'tomato'],                      expect: false, reason: '摊位有电锅' },
    { name: '加加',   body: 1, outfit: 'formal', cardNo: 1, app: { name: '加加',   valid: true },  items: ['tomato', 'apron'],                    expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '加加',   body: 1, outfit: 'sport',  cardNo: 1, app: { name: '和穗',   valid: true },  items: ['tomato', 'cloth'],                    expect: false, reason: '申请表姓名是和穗，与本人不符' },
    { name: 'ratmik', body: 3, outfit: 'formal', cardNo: 3, app: { name: 'ratmik', valid: true },  items: ['cabbage', 'tomato'],                  expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '和穗',   body: 2, outfit: 'sport',  cardNo: 6, app: { name: '和穗',   valid: true },  items: ['tomato', 'bowl'],                     expect: false, reason: '学生证是西西的（非本人）' },
    { name: '木木',   body: 4, outfit: 'formal', cardNo: 4, app: { name: '木木',   valid: true },  items: ['cabbage', 'bowl', 'ladle'],           expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' },
    { name: '苗多',   body: 5, outfit: 'sport',  cardNo: 5, app: { name: '苗多',   valid: true },  items: ['mold', 'pan'],                        expect: false, reason: '摊位有发霉食材和煎锅' },
    { name: '小黑',   body: 7, outfit: 'formal', cardNo: 7, app: { name: '小黑',   valid: true },  items: ['tomato', 'chopsticks', 'tray'],        expect: true,  reason: '证件本人 / 申请表有效 / 物品正常' }
  ];


  // 第四关 18 人：学生摊主 = 学生证本人 + 商品无违禁品；游客摊主 = 仅查商品
  // 对错严格交替（9 正 9 错）；学生/游客混排，游客 6 人（约三分之一）
  // 每摊 3~6 件商品，正常二手货（书/玩偶/杯子/衣服/鞋/CD/包/玩具/台灯）作干扰
  var LV4_PERSONS = [
    { name: '加加', body: 1, outfit: 'formal', kind: 'student', cardNo: 1, items: ['book', 'doll', 'cup'],                  expect: true,  reason: '学生证本人 / 商品无违禁品' },
    { name: '胖虎', body: 3, outfit: 'formal', kind: 'visitor', cardNo: 3, items: ['lighter', 'cup', 'book'],               expect: false, reason: '游客摊主免查证件，但摊位有打火机' },
    { name: '和穗', body: 2, outfit: 'formal', kind: 'student', cardNo: 2, items: ['book', 'cup', 'cd'],                    expect: true,  reason: '学生证本人 / 商品无违禁品' },
    { name: '小鹿', body: 5, outfit: 'formal', kind: 'visitor', cardNo: 5, items: ['r18', 'book', 'cup'],                   expect: false, reason: '游客摊主，摊位有 R18 刊物' },
    { name: '木木', body: 4, outfit: 'formal', kind: 'student', cardNo: 4, items: ['clothes', 'shoes', 'doll', 'book'],      expect: true,  reason: '学生证本人 / 商品无违禁品' },
    { name: '西西', body: 6, outfit: 'formal', kind: 'student', cardNo: 6, items: ['cigs', 'book', 'cup'],                  expect: false, reason: '学生证本人，但摊位有香烟' },
    { name: '老周', body: 8, outfit: 'formal', kind: 'visitor', cardNo: 8, items: ['cup', 'lamp', 'bag'],                   expect: true,  reason: '游客摊主免查证件 / 商品无违禁品' },
    { name: '小黑', body: 7, outfit: 'formal', kind: 'student', cardNo: 7, items: ['medicine', 'book', 'cup'],              expect: false, reason: '学生证本人，但摊位有药品' },
    { name: '加加', body: 1, outfit: 'formal', kind: 'student', cardNo: 1, items: ['book', 'cd', 'toy', 'cup', 'bag'],      expect: true,  reason: '学生证本人 / 5 件商品均无违禁品' },
    { name: '和穗', body: 2, outfit: 'formal', kind: 'student', cardNo: 6, items: ['doll', 'cup', 'shoes', 'book'],         expect: false, reason: '学生证是西西的（非本人），商品虽正常' },
    { name: '阿梨', body: 4, outfit: 'formal', kind: 'visitor', cardNo: 4, items: ['book', 'clothes', 'cup', 'shoes'],      expect: true,  reason: '游客摊主免查证件 / 商品无违禁品' },
    { name: '木木', body: 4, outfit: 'formal', kind: 'student', cardNo: 4, items: ['r18', 'lighter', 'cup', 'book'],        expect: false, reason: '摊位同时有 R18 刊物和打火机' },
    { name: '西西', body: 6, outfit: 'formal', kind: 'student', cardNo: 6, items: ['cup', 'book', 'toy', 'doll', 'cd', 'bag'], expect: true, reason: '学生证本人 / 6 件商品均无违禁品' },
    { name: '小满', body: 7, outfit: 'formal', kind: 'visitor', cardNo: 7, items: ['cigs', 'book', 'cup', 'shoes'],         expect: false, reason: '游客摊主，摊位有香烟' },
    { name: '大山', body: 8, outfit: 'formal', kind: 'student', cardNo: 8, items: ['book', 'cup', 'cd', 'toy'],             expect: true,  reason: '学生证本人 / 商品无违禁品' },
    { name: '苗多', body: 5, outfit: 'formal', kind: 'student', cardNo: 5, items: ['medicine', 'book', 'cup', 'clothes'],   expect: false, reason: '学生证本人，但摊位有药品' },
    { name: '阿远', body: 3, outfit: 'formal', kind: 'visitor', cardNo: 3, items: ['doll', 'cd', 'cup', 'lamp'],            expect: true,  reason: '游客摊主免查证件 / 商品无违禁品' },
    { name: '小黑', body: 7, outfit: 'formal', kind: 'student', cardNo: 7, items: ['r18', 'book', 'cup', 'bag', 'shoes'],   expect: false, reason: '学生证本人，但摊位有 R18 刊物（5 件中 1 件）' }
  ];

  G.LEVELS = [
    {
      no: '①',
      name: '运动会',
      scene: '体育场西口',
      title: '① 运动会 · 体育场西口',
      sub: '先听他说号码，再看他的布',
      rules: [
        '学生证是否携带',
        '头像是否本人',
        '号码布是否与自述一致'
      ],
      speaker: '体育老师',
      intro: '同学，开始检录了。先听来的人自报号码，再看他的号码布对不对得上。',
      tutorial: [
        '啊，今天又轮到我值日了，还偏偏是在这么忙碌的运动会，还好我这边检查的人不是很多。',
        '打起精神吧！今天呢，我只需要检查每一位同学的［学生证］和［号码布］就好啦。感觉还是比较轻松啊~',
        '哦对了，如果学生没有穿着［运动服］也不可以进入体育场哦！',
        '那么！准备好了，就开始吧！'
      ],
      total: 10,
      needBib: true,
      persons: LV1_PERSONS
    },
    {
      no: '②',
      name: '校庆日',
      scene: '体育馆入口',
      title: '② 校庆日 · 体育馆入口',
      sub: '证要对人，衣服要对场合',
      rules: [
        '学生证照片是否本人',
        '是否穿着正式校服（运动服或素体不合格）'
      ],
      speaker: '学生会干事',
      intro: '校庆日入场检查：学生证须为本人，并且必须穿正式校服。',
      tutorial: [
        '校庆日的人流量可真不小啊……今天轮到我守在体育馆门口，得把进场的同学一个个看仔细。',
        '今天只查两项：［学生证］上的照片必须是本人，身上也必须穿着［正式校服］。',
        '注意啦，［运动服］和没有穿校服的［素体］都算着装不合格，不能放行哦。',
        '两项都通过才是［正确］，只要有一项不对就是［错误］。那么，开始吧！'
      ],
      total: 14,
      needBib: false,
      persons: LV2_PERSONS
    },
    {
      no: '③',
      name: '美食节',
      scene: '体育馆东口 · 摊位区',
      title: '③ 美食节 · 体育馆东口',
      sub: '证件、申请表、摊位物品，三样都要干净',
      rules: [
        '学生证照片是否本人',
        '摊位申请表是否有效、姓名是否一致',
        '摊位与随身物品有无违禁品（发霉食材 / 野生蘑菇 / 打火机 / 电锅 / 煎锅）'
      ],
      speaker: '市场管理员',
      intro: '美食节摊位检查：学生证须为本人，申请表须在有效期内且姓名一致，摊位上不得出现违禁品。',
      tutorial: [
        '美食节的摊位一路排到体育馆东口，香味一阵一阵飘过来，肚子都开始叫了……',
        '不过今天我不是来吃的。每个摊主都要出示［学生证］和［摊位申请表］，还要让我看看摊位上的东西。',
        '先看证件和申请表：照片得是本人，申请表不能过期、姓名也要对得上；然后再查摊位，［发霉食材］［野生蘑菇］［打火机］［电锅］［煎锅］都不能出现。',
        '证件或申请表有问题可以直接判错，不过摊位物品还是可以点开慢慢看。看仔细了，开始吧！'
      ],
      total: 15,
      needBib: false,
      mode: 'vendor',
      persons: LV3_PERSONS
    },
    {
      no: '④',
      name: '跳蚤市场',
      scene: '学校门口',
      title: '④ 跳蚤市场 · 学校门口',
      sub: '学生摊主看证，游客摊主看牌，商品每件都要看',
      rules: [
        '学生摊主：学生证是否本人',
        '游客摊主：免查学生证（出示游客牌即可）',
        '所有摊位：商品不得出现 R18 刊物 / 打火机 / 香烟 / 药品'
      ],
      speaker: '市场管理员',
      intro: '跳蚤市场摆到了学校门口。学生摊主要出示学生证，游客摊主出示游客牌免查证件；但不管是谁，摊上的每件商品都得查清楚。',
      tutorial: [
        '跳蚤市场搬到学校门口了，旧书、玩偶、杯子、衣服……从校门一直铺到路边。',
        '摊主分两种：本校学生摊主要出示［学生证］，照片得是本人；游客摊主只看［游客牌］，不查学生证，也不因为没学生证判错。',
        '但商品是一样的：［R18 刊物］［打火机］［香烟］［药品］这四类都不能摆出来，其余二手货正常。',
        '每个摊位有 3~6 件东西，要一件件看过去，别漏；学生证对不上本人一样算错。准备好了就开始吧！'
      ],
      total: 18,
      needBib: false,
      mode: 'flea',
      persons: LV4_PERSONS
    }
  ];
})();
