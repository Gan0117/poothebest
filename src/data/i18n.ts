import type { BristolType, Language, StoolColorVariant } from '../types/game';

export interface I18nStrings {
  appTitle: string;
  appTagline: string;
  langToggle: string;
  dayMode: string;
  nightMode: string;
  loading: string;
  close: string;
  confirm: string;
  cancel: string;
  auth: {
    title: string;
    subtitle: string;
    loginTab: string;
    signupTab: string;
    emailLabel: string;
    passwordLabel: string;
    usernameLabel: string;
    loginBtn: string;
    signupBtn: string;
    guestBtn: string;
    guestBadge: string;
    upgradeBtn: string;
    signOut: string;
    errorInvalid: string;
  };
  onboarding: {
    title: string;
    next: string;
    start: string;
    skip: string;
    steps: Array<{ title: string; body: string }>;
  };
  hud: {
    day: string;
    money: string;
    fullness: string;
    breakfast: string;
    lunch: string;
    dinner: string;
    activeBuff: string;
    noBuff: string;
    debuffAf1: string;
    debuffAf2: string;
    goToilet: string;
    ranking: string;
    avatar: string;
  };
  shops: {
    pickShop: string;
    backToStreet: string;
    buyBtn: string;
    congeeBtn: string;
    congeeHint: string;
    congeeLimitHit: string;
    congeeUsed: string;
    skipToNight: string;
    fullHint: string;
    brokeHint: string;
    statusLabel: string;
    ingredientsLabel: string;
    fullnessHint: string;
    tapauDone: string;
  };
  alerts: {
    af1Title: string;
    af1Body: string;
    af2Title: string;
    af2Body: string;
    hemorrhoidTitle: string;
    hemorrhoidBody: string;
  };
  minigame: {
    title: string;
    subtitle: string;
    pushBtn: string;
    holdHint: string;
    zoneUnder: string;
    zonePerfect: string;
    zoneOver: string;
    hemorrhoidWarning: string;
    timeLeft: string;
    af2Active: string;
  };
  reveal: {
    title: string;
    mysteryTitle: string;
    mysteryHint: string;
    flushMysteryAmount: string;
    healthScore: string;
    bristolLabel: string;
    appraiserName: string;
    flushBtn: string;
    flushHint: string;
    appraiseBtn: string;
    appraiseFee: string;
    passiveLabel: string;
    nextDayBtn: string;
    cannotAffordAppraise: string;
    replaceModalTitle: string;
    replaceModalBody: string;
    keepOldBtn: string;
    replaceNewBtn: string;
    currentRankedLabel: string;
    newStoolLabel: string;
  };
  leaderboard: {
    title: string;
    liveBadge: string;
    offlineBadge: string;
    rankBonusLabel: string;
    emptyState: string;
    youBadge: string;
    colRank: string;
    colPlayer: string;
    colStool: string;
    colScore: string;
    colEffect: string;
  };
  avatar: {
    title: string;
    genderLabel: string;
    male: string;
    female: string;
    hairStyle: string;
    hairColor: string;
    topColor: string;
    bottomColor: string;
    accessory: string;
    accessories: { none: string; cap: string; glasses: string; tudung: string };
    saveBtn: string;
  };
}

export const I18N: Record<Language, I18nStrings> = {
  en: {
    appTitle: 'PooTheBest',
    appTagline: 'Eat around Malaysia. Push like a champion. Flex your log!',
    langToggle: '中文',
    dayMode: 'Day',
    nightMode: 'Night',
    loading: 'Brewing kopi...',
    close: 'Close',
    confirm: 'Confirm',
    cancel: 'Cancel',
    auth: {
      title: 'Welcome, Boss!',
      subtitle: 'Ready to rank Malaysia’s finest golden logs?',
      loginTab: 'Login',
      signupTab: 'Sign Up',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      usernameLabel: 'Nickname',
      loginBtn: 'Masuk!',
      signupBtn: 'Create Account',
      guestBtn: 'Play as Guest (Try First)',
      guestBadge: 'Guest Mode',
      upgradeBtn: 'Save Progress',
      signOut: 'Log Out',
      errorInvalid: 'Aiyo, check your email or password again lah.',
    },
    onboarding: {
      title: 'Quick Kopitiam Briefing',
      next: 'Next',
      start: "Let's Makan!",
      skip: 'Skip',
      steps: [
        {
          title: '1. Tapau Smart (No Raw Scores!)',
          body: 'Visit 6 Malaysian eateries. Read the ingredients & status badges — zero spoiler health numbers!',
        },
        {
          title: '2. Watch Your Gut',
          body: 'Over-oily or near-expiry gambles trigger AF1 (forced diarrhea). Skipping fiber brings AF2 constipation tomorrow!',
        },
        {
          title: '3. Hold to Push (6 Seconds)',
          body: 'At night, hold PUSH to keep force in the green Perfect Zone. Over-pushing triggers butt pain and shrinks the zone!',
        },
        {
          title: '4. Flush or Appraise',
          body: 'Flush to earn RM — OR pay the Poo Appraiser to unlock a passive buff and claim your single ranked throne.',
        },
      ],
    },
    hud: {
      day: 'Day',
      money: 'RM',
      fullness: 'Fullness',
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      activeBuff: 'Active Buff',
      noBuff: 'None ranked yet',
      debuffAf1: 'Sensitive Tummy (Max Fullness Reduced)',
      debuffAf2: 'Constipated (Harder Push Today)',
      goToilet: 'Go Toilet',
      ranking: 'Ranking',
      avatar: 'Avatar',
    },
    shops: {
      pickShop: 'Where to makan today?',
      backToStreet: 'Back to Street',
      buyBtn: 'Order',
      congeeBtn: 'Free Plain Congee (RM 0)',
      congeeHint: 'Wallet kosong? One free warm bowl per day keeps you going!',
      congeeLimitHit: 'Max 1 free congee per day, boss!',
      congeeUsed: '1/1 Today',
      skipToNight: 'Skip to Night Toilet',
      fullHint: 'Walao, stomach full already! Head to the toilet.',
      brokeHint: 'Not enough RM — try free congee or skip to night!',
      statusLabel: 'Status',
      ingredientsLabel: 'What’s inside',
      fullnessHint: 'Filling',
      tapauDone: 'Shiok! Added to your tummy.',
    },
    alerts: {
      af1Title: 'Aiyo! Stomach Upset (AF1)!',
      af1Body: 'Your gut waved the white flag — straight to the jamban! Tomorrow’s fullness cap drops.',
      af2Title: 'Alamak! Low Fiber (AF2)!',
      af2Body: 'Not enough greens today. Tomorrow you gotta push extra hard!',
      hemorrhoidTitle: 'WALAO! Butt Pain!',
      hemorrhoidBody: 'Too much force! The green zone just shrank!',
    },
    minigame: {
      title: 'Night Toilet Sprint',
      subtitle: 'Keep your push inside the green Perfect Zone!',
      pushBtn: 'PUSH!',
      holdHint: 'Hold button or Spacebar',
      zoneUnder: 'Too Weak',
      zonePerfect: 'Shiok Zone',
      zoneOver: 'OW! Too Hard!',
      hemorrhoidWarning: 'Butt pain! Ease off slightly!',
      timeLeft: 'Left',
      af2Active: 'AF2 Active: Heavy Resistance!',
    },
    reveal: {
      title: 'Masterpiece Revealed',
      mysteryTitle: "Tonight's Creation",
      mysteryHint: 'Inspect the look & decide: cash out or pay the Appraiser?',
      flushMysteryAmount: 'Mystery Cash',
      healthScore: 'Health Score',
      bristolLabel: 'Bristol Scale',
      appraiserName: 'The Poo Appraiser',
      flushBtn: 'Flush & Earn RM',
      flushHint: 'Strictly cash out — skips appraisal & ranking',
      appraiseBtn: 'Appraise & Roll Buff',
      appraiseFee: 'Fee',
      passiveLabel: 'Rolled Passive Effect',
      nextDayBtn: 'Start Next Day',
      cannotAffordAppraise: 'Not enough RM for appraisal fee!',
      replaceModalTitle: 'Replace Ranked Stool?',
      replaceModalBody: 'Only 1 stool can sit on the leaderboard (and activate its passive buff) at a time.',
      keepOldBtn: 'Keep Current',
      replaceNewBtn: 'Replace with New',
      currentRankedLabel: 'Current Throne',
      newStoolLabel: 'New Contender',
    },
    leaderboard: {
      title: 'Community Throne (All-Time)',
      liveBadge: 'LIVE',
      offlineBadge: 'SYNCED',
      rankBonusLabel: 'Flush Bonus Tier',
      emptyState: 'Nobody on the throne yet — be Malaysia’s #1!',
      youBadge: 'YOU',
      colRank: '#',
      colPlayer: 'Player',
      colStool: 'Specimen',
      colScore: 'Score',
      colEffect: 'Buff',
    },
    avatar: {
      title: 'Chibi Wardrobe',
      genderLabel: 'Gender',
      male: 'Male',
      female: 'Female',
      hairStyle: 'Hair Style',
      hairColor: 'Hair Color',
      topColor: 'Top',
      bottomColor: 'Bottom',
      accessory: 'Accessory',
      accessories: { none: 'None', cap: 'Cap', glasses: 'Glasses', tudung: 'Tudung' },
      saveBtn: 'Save Look',
    },
  },
  zh: {
    appTitle: 'PooTheBest 便界之王',
    appTagline: '吃遍大马美食，六秒稳稳发力，冲上便神榜！',
    langToggle: 'EN',
    dayMode: '白天',
    nightMode: '夜晚',
    loading: '泡茶中...',
    close: '关闭',
    confirm: '确认',
    cancel: '取消',
    auth: {
      title: '欢迎啊老板！',
      subtitle: '准备好鉴定全马最漂亮的黄金便便了吗？',
      loginTab: '登录',
      signupTab: '注册',
      emailLabel: '邮箱',
      passwordLabel: '密码',
      usernameLabel: '昵称',
      loginBtn: '进入！',
      signupBtn: '创建账号',
      guestBtn: '游客试玩',
      guestBadge: '游客模式',
      upgradeBtn: '绑定账号',
      signOut: '退出登录',
      errorInvalid: '哎哟，邮箱或密码好像不太对哦。',
    },
    onboarding: {
      title: '茶室新手三分钟',
      next: '下一步',
      start: '开吃！',
      skip: '跳过',
      steps: [
        {
          title: '1. 凭感觉点餐（不透题！）',
          body: '逛 6 家大马经典食肆，看食材描述和状态徽章，绝对不会直接告诉你健康分数！',
        },
        {
          title: '2. 小心肠胃抗议',
          body: '乱吃临期或爆油爆辣会触发 AF1 拉肚子！菜吃太少明天就会 AF2 便秘要用力。',
        },
        {
          title: '3. 按住用力（6秒挑战）',
          body: '夜晚按住“用力”把力度条稳在绿色最佳区。用力过猛会痔疮屁股痛，绿区越缩越小！',
        },
        {
          title: '4. 冲掉 或 找鉴定师',
          body: '冲掉赚 RM 零用钱，或者付费请大便鉴定师评分并抽取被动增益，登上排行榜！',
        },
      ],
    },
    hud: {
      day: '第几天',
      money: 'RM',
      fullness: '饱腹度',
      breakfast: '早餐',
      lunch: '午餐',
      dinner: '晚餐',
      activeBuff: '当前加成',
      noBuff: '暂未上榜',
      debuffAf1: '肠胃敏感（今日饱腹上限降低）',
      debuffAf2: '便秘警告（今晚要更用力）',
      goToilet: '去拉屎',
      ranking: '排行榜',
      avatar: '换装',
    },
    shops: {
      pickShop: '今天想去哪吃？',
      backToStreet: '回街上',
      buyBtn: '点这份',
      congeeBtn: '免费清粥 (RM 0)',
      congeeHint: '钱包空空？每天限一碗暖心清粥免费管饱！',
      congeeLimitHit: '免费清粥一天最多只能吃一碗哦！',
      congeeUsed: '今日已吃 1/1',
      skipToNight: '直接跳过到夜晚',
      fullHint: '哇老，吃撑了啦！快去厕所报到。',
      brokeHint: 'RM 不够啦，喝碗免费清粥或直接去厕所！',
      statusLabel: '状态',
      ingredientsLabel: '里面有什么',
      fullnessHint: '饱腹感',
      tapauDone: '爽！吃进肚子里啦。',
    },
    alerts: {
      af1Title: '哎哟！拉肚子了 (AF1)！',
      af1Body: '肠胃举白旗了，马上冲去厕所！明天的饱腹上限会下降。',
      af2Title: '惨了！纤维不够 (AF2)！',
      af2Body: '今天青菜吃太少，明天拉屎要用吃奶的力气咯！',
      hemorrhoidTitle: '哇老！屁股好痛！',
      hemorrhoidBody: '用力过猛啦，最佳绿区缩水了！',
    },
    minigame: {
      title: '夜晚冲刺六秒',
      subtitle: '把力度稳稳控制在绿色最佳区！',
      pushBtn: '用力！',
      holdHint: '按住按钮或空格键',
      zoneUnder: '太轻了',
      zonePerfect: '刚刚好爽',
      zoneOver: '痛！太用力！',
      hemorrhoidWarning: '痔疮警告！稍微松一点！',
      timeLeft: '剩余',
      af2Active: 'AF2 便秘中：阻力变大！',
    },
    reveal: {
      title: '今日杰作诞生',
      mysteryTitle: '今晚的新鲜成品',
      mysteryHint: '看卖相自己判断：直接冲掉拿钱，还是付费请鉴屎师定级？',
      flushMysteryAmount: '未知收益',
      healthScore: '健康评分',
      bristolLabel: '布里斯托分类',
      appraiserName: '大便鉴定师',
      flushBtn: '冲掉赚 RM',
      flushHint: '二选一：冲掉后不能鉴定或上榜',
      appraiseBtn: '请鉴定师评分',
      appraiseFee: '鉴定费',
      passiveLabel: '抽到被动效果',
      nextDayBtn: '迎接新一天',
      cannotAffordAppraise: 'RM 不够付鉴定费啦！',
      replaceModalTitle: '替换榜上作品吗？',
      replaceModalBody: '每位玩家同时只能有 1 份作品上榜，并激活它的被动效果。',
      keepOldBtn: '保留原来的',
      replaceNewBtn: '换成新的',
      currentRankedLabel: '目前上榜',
      newStoolLabel: '今日新品',
    },
    leaderboard: {
      title: '全马便神榜（总榜）',
      liveBadge: '实时',
      offlineBadge: '已同步',
      rankBonusLabel: '冲水加成档位',
      emptyState: '宝座还空着，快来当大马第一！',
      youBadge: '你',
      colRank: '名次',
      colPlayer: '玩家',
      colStool: '作品',
      colScore: '分数',
      colEffect: '被动',
    },
    avatar: {
      title: '潮玩换装间',
      genderLabel: '性别',
      male: '男',
      female: '女',
      hairStyle: '发型',
      hairColor: '发色',
      topColor: '上衣',
      bottomColor: '下装',
      accessory: '配饰',
      accessories: { none: '无', cap: '鸭舌帽', glasses: '眼镜', tudung: '头巾' },
      saveBtn: '保存造型',
    },
  },
};

export interface BristolInfo {
  type: BristolType;
  nameEn: string;
  nameZh: string;
  tierEn: string;
  tierZh: string;
  descEn: string;
  descZh: string;
}

const BRISTOL_TABLE: Record<BristolType, BristolInfo> = {
  1: {
    type: 1,
    nameEn: 'Hard Little Pebbles',
    nameZh: '硬邦邦羊粪球',
    tierEn: 'Poor',
    tierZh: '偏弱',
    descEn: 'Separate stubborn lumps — severe constipation vibes.',
    descZh: '一颗颗硬邦邦，明显严重便秘啦。',
  },
  2: {
    type: 2,
    nameEn: 'Lumpy Sausage',
    nameZh: '凹凸硬香肠',
    tierEn: 'Suboptimal',
    tierZh: '一般',
    descEn: 'Firm and knobby — needs more greens and water.',
    descZh: '偏干硬凹凸不平，该多吃青菜多喝水咯。',
  },
  3: {
    type: 3,
    nameEn: 'Cracked Sausage',
    nameZh: '裂纹小香肠',
    tierEn: 'Good',
    tierZh: '良好',
    descEn: 'Solid shape with light surface cracks — almost gold!',
    descZh: '成形不错带点小裂纹，离黄金标准很近啦。',
  },
  4: {
    type: 4,
    nameEn: 'Golden Smooth Snake',
    nameZh: '丝滑黄金香蕉',
    tierEn: 'Gold Standard',
    tierZh: '黄金巅峰',
    descEn: 'Smooth, soft, effortless perfection. Chef’s kiss!',
    descZh: '光滑柔软不费力，完美无瑕的艺术品！',
  },
  5: {
    type: 5,
    nameEn: 'Soft Little Blobs',
    nameZh: '松软小团块',
    tierEn: 'Fair–Good',
    tierZh: '还不错',
    descEn: 'Easy soft pieces with neat edges — slightly breezy.',
    descZh: '松软边缘清晰，稍微偏快一点点。',
  },
  6: {
    type: 6,
    nameEn: 'Mushy Fluffy Chaos',
    nameZh: '蓬松泥巴糊',
    tierEn: 'Poor (AF1 Risk)',
    tierZh: '偏稀（小心AF1）',
    descEn: 'Ragged fluffy mush — spicy, oily, or cheeky bargain hit hard.',
    descZh: '松散糊状，不是太油太辣就是捡到临期刺激了。',
  },
  7: {
    type: 7,
    nameEn: 'Pure River Water',
    nameZh: '奔腾瀑布汤',
    tierEn: 'Critical',
    tierZh: '危急',
    descEn: 'Entirely liquid emergency. Drink water and hug congee!',
    descZh: '完全水状暴击，快喝水喝清粥保命吧！',
  },
};

export function getBristolInfo(type: BristolType): BristolInfo {
  return BRISTOL_TABLE[type];
}

const BLIND_SHAPE_DESC: Record<BristolType, { en: string; zh: string }> = {
  1: { en: 'scattered hard dry pebbles', zh: '零散干硬的小圆球' },
  2: { en: 'a bumpy, knotted sausage log', zh: '凹凸结块的粗条状' },
  3: { en: 'a firm log veined with fine cracks', zh: '表面带着细裂纹的成型长条' },
  4: { en: 'a sleek, smooth, glistening coil', zh: '光滑圆润、线条流畅的卷曲长条' },
  5: { en: 'a few soft, tidy little blobs', zh: '几团松软规整的小软块' },
  6: { en: 'ragged, mushy fluffy clumps', zh: '边缘毛躁的松散糊团' },
  7: { en: 'a splashy, rippling puddle', zh: '水汪汪铺开的一滩液体' },
};

const BLIND_COLOR_ADJ: Record<StoolColorVariant, { en: string; zh: string }> = {
  brown: { en: 'Warm cocoa-brown', zh: '暖可可棕色的' },
  green: { en: 'Mossy leafy-green', zh: '苔绿菜叶色的' },
  yellow: { en: 'Glossy buttery-yellow', zh: '泛着油亮黄光的' },
  pale: { en: 'Muted pale-clay', zh: '偏淡发白的' },
  red: { en: 'Fiery reddish', zh: '透着火辣泛红的' },
  dark: { en: 'Deep espresso-dark', zh: '深沉乌黑的' },
};

/** Purely visual/sensory one-liner with zero Bristol numbers, tiers, or scores. */
export function getBlindRevealDescription(
  bristolType: BristolType,
  colorVariant: StoolColorVariant,
  hasSteam: boolean,
  hasFlies: boolean,
): { en: string; zh: string } {
  const shape = BLIND_SHAPE_DESC[bristolType];
  const color = BLIND_COLOR_ADJ[colorVariant];
  const fxEn = hasFlies
    ? ' while tiny flies circle overhead.'
    : hasSteam
      ? ' with wisps of hot steam drifting up.'
      : ' resting quietly on the plate.';
  const fxZh = hasFlies
    ? '，头顶还有小飞虫在打转。'
    : hasSteam
      ? '，热腾腾冒着辣气白烟。'
      : '，安安静静地摆在盘子上。';

  return {
    en: `${color.en} ${shape.en}${fxEn}`,
    zh: `${color.zh}${shape.zh}${fxZh}`,
  };
}

const COLOR_PREFIX: Record<StoolColorVariant, { en: string; zh: string; noteEn: string; noteZh: string }> = {
  brown: {
    en: 'Classic Cocoa',
    zh: '经典可可',
    noteEn: 'A dignified chestnut hue that whispers healthy balance.',
    noteZh: '端庄沉稳的栗棕色，透着健康均衡的气质。',
  },
  green: {
    en: 'Jade Matcha',
    zh: '翡翠抹茶',
    noteEn: 'Verdant botanical tones — I detect ambitious kangkong or matcha!',
    noteZh: '翠意盎然的草木色调，我闻到了满满空心菜与抹茶的雄心！',
  },
  yellow: {
    en: 'Buttery Amber',
    zh: '浮油琥珀',
    noteEn: 'A glossy golden sheen hinting at glorious fried indulgence.',
    noteZh: '油光发亮的琥珀色，诉说着昨晚炸物与奶油的狂欢。',
  },
  pale: {
    en: 'Porcelain Clay',
    zh: '白瓷陶土',
    noteEn: 'An unexpectedly pale vintage — quite the quirky cream-heavy mystery.',
    noteZh: '罕见的苍白复古色泽，仿佛一杯过于纯粹的奶油浓汤之谜。',
  },
  red: {
    en: 'Volcanic Chili',
    zh: '火山爆辣',
    noteEn: 'Passionate crimson drama — pure pedas courage (or straining regret).',
    noteZh: '炽热澎湃的绯红色，充满小辣椒的勇气与灵魂的呐喊。',
  },
  dark: {
    en: 'Midnight Espresso',
    zh: '午夜浓啡',
    noteEn: 'Deep glossy noir — echoes of dark sweet drinks and late-night snacks.',
    noteZh: '深邃闪亮的暗黑爵士色，回荡着甜饮料与宵夜饼干的余韵。',
  },
};

export function getCritique(
  bristolType: BristolType,
  colorVariant: StoolColorVariant,
  af1: boolean,
  af2: boolean,
  hemorrhoidTriggered: boolean,
): { stoolNameEn: string; stoolNameZh: string; critiqueEn: string; critiqueZh: string } {
  const info = BRISTOL_TABLE[bristolType];
  const color = COLOR_PREFIX[colorVariant];

  const stoolNameEn = `${color.en} ${info.nameEn}`;
  const stoolNameZh = `${color.zh}${info.nameZh}`;

  const linesEn: string[] = [];
  const linesZh: string[] = [];

  if (bristolType === 4) {
    linesEn.push('Magnifique! A velvet silhouette worthy of a marble pedestal in Kuala Lumpur.');
    linesZh.push('妙极了！如丝绒般流畅的线条，简直配得上放在大理石展台上巡展！');
  } else if (bristolType === 3 || bristolType === 5) {
    linesEn.push('Respectable craft, darling — steady form, polite finish, room for fine tuning.');
    linesZh.push('相当体面的作品啊——姿态稳重、收尾得体，稍加打磨便是巅峰。');
  } else if (bristolType <= 2) {
    linesEn.push('Good heavens, this feels like a geology sample. Drink more water, lah!');
    linesZh.push('我的天，这简直像块地质标本。拜托多喝点水多吃菜吧！');
  } else {
    linesEn.push('Dramatic! Bold! Practically orchestral turbulence in porcelain.');
    linesZh.push('太有戏剧张力了！狂放不羁，宛如在马桶里上演交响海啸。');
  }

  linesEn.push(color.noteEn);
  linesZh.push(color.noteZh);

  if (af1) {
    linesEn.push('A spicy or near-expiry gamble ended your feast early — brave wallet, bruised belly.');
    linesZh.push('一顿高危美食让你提前直奔厕所——钱包赢了勇气，肠胃输了尊严。');
  } else if (af2) {
    linesEn.push('Scant fiber today. Tomorrow’s session shall demand heroic determination!');
    linesZh.push('今日纤维严重告急，明天的你将需要史诗级的发力意志！');
  }

  if (hemorrhoidTriggered) {
    linesEn.push('My monocle fogged — I sense fierce over-pushing battle scars. Breathe gently next time!');
    linesZh.push('我的单边眼镜都起雾了——作品里透着过度用力的惨痛印记，下次温柔些吧！');
  }

  return {
    stoolNameEn,
    stoolNameZh,
    critiqueEn: linesEn.join(' '),
    critiqueZh: linesZh.join(''),
  };
}
