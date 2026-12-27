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
  bag: {
    title: string;
    subtitle: string;
    upgradeBtn: string;
    maxedBadge: string;
    needMoneyHint: string;
    fullHint: string;
    emptyState: string;
    storeBtn: string;
    saveAppraisedBtn: string;
    savedBadge: string;
    storedTitle: string;
    storedBody: string;
    unappraisedBadge: string;
    appraisedBadge: string;
    equipBtn: string;
    onThroneBadge: string;
    discardBtn: string;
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
          body: 'Over-oily or near-expiry gambles cause sudden stomach upset. Skipping fiber brings constipation tomorrow!',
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
      backToStreet: 'Back Home',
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
      af1Title: 'Aiyo! Tummy Emergency!',
      af1Body: 'Your gut waved the white flag — straight to the jamban! Tomorrow’s fullness cap drops.',
      af2Title: 'Alamak! Too Little Fiber!',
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
      af2Active: 'Constipated: Heavy Resistance!',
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
    bag: {
      title: 'Super Mega Container',
      subtitle: 'Vacuum-sealed museum jar for your finest logs.',
      upgradeBtn: '+1 Slot • RM 10',
      maxedBadge: 'MAX 50',
      needMoneyHint: 'Need RM 10.00 to expand +1 slot.',
      fullHint: 'Container is full! Expand capacity or flush/discard one.',
      emptyState: 'Your jar is sparkling empty! Store a log after the toilet minigame.',
      storeBtn: 'Store in Super Mega Container',
      saveAppraisedBtn: 'Save to Container',
      savedBadge: 'Saved in Container ✓',
      storedTitle: 'Vacuum-Sealed!',
      storedBody: 'Safely tucked inside your Super Mega Container. Inspect, flush, or appraise it anytime!',
      unappraisedBadge: 'Unappraised',
      appraisedBadge: 'Appraised',
      equipBtn: 'Put on Ranking',
      onThroneBadge: 'On Throne ✓',
      discardBtn: 'Discard',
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
          body: '乱吃临期或爆油爆辣会突然闹肚子！青菜吃太少明天就会便秘要用力。',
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
      day: '天',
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
      backToStreet: '回家选店',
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
      af1Title: '哎哟！突然闹肚子了！',
      af1Body: '肠胃举白旗了，马上冲去厕所！明天的饱腹上限会下降。',
      af2Title: '惨了！纤维吃太少！',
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
      af2Active: '便秘状态：阻力变大！',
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
    bag: {
      title: '真空无敌保留罐',
      subtitle: '锁鲜防味，专门收藏你最得意的人生杰作！',
      upgradeBtn: '扩容 +1 格 • RM 10',
      maxedBadge: '已满 50 格',
      needMoneyHint: '钱包需要 RM 10.00 才能扩充 1 格容量。',
      fullHint: '保留罐满啦！花 RM 10 扩容，或者先冲掉/丢掉一个。',
      emptyState: '罐子还空空如也！拉完屎可以随时收进来收藏哦。',
      storeBtn: '收进真空无敌保留罐',
      saveAppraisedBtn: '收藏进真空罐',
      savedBadge: '已收入罐中 ✓',
      storedTitle: '真空封存成功！',
      storedBody: '已完美锁进「真空无敌保留罐」！随时打开就能看卖相、冲掉换钱或找鉴定师。',
      unappraisedBadge: '未鉴定',
      appraisedBadge: '已鉴定',
      equipBtn: '挂上排行榜',
      onThroneBadge: '已在榜上 ✓',
      discardBtn: '清理丢掉',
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
    descEn: 'Meteor-hard rabbit marbles that could crack bathroom tiles — hydration SOS!',
    descZh: '堪比陨石硬度的珍珠弹珠，掉进马桶都能听见回声，快去灌水吧！',
  },
  2: {
    type: 2,
    nameEn: 'Lumpy Sausage',
    nameZh: '凹凸硬香肠',
    tierEn: 'Suboptimal',
    tierZh: '一般',
    descEn: 'A chunky prehistoric fossil welded together by pure willpower and zero veg.',
    descZh: '靠钢铁意志焊出来的史前凹凸化石，青菜估计只闻过味儿没吃进嘴！',
  },
  3: {
    type: 3,
    nameEn: 'Cracked Sausage',
    nameZh: '裂纹小香肠',
    tierEn: 'Good',
    tierZh: '良好',
    descEn: 'A proud French baguette with dramatic desert cracks — practically knocking on greatness.',
    descZh: '法棍面包般硬挺的外形自带龟裂纹，差一口水就封神啦！',
  },
  4: {
    type: 4,
    nameEn: 'Golden Smooth Snake',
    nameZh: '丝滑黄金香蕉',
    tierEn: 'Gold Standard',
    tierZh: '黄金巅峰',
    descEn: 'Silky soft-serve runway perfection — slides out like butter and deserves a glass museum case!',
    descZh: '丝滑软糯宛如米其林冰淇淋拉花，出场自带柔光滤镜，简直想裱进博物馆！',
  },
  5: {
    type: 5,
    nameEn: 'Soft Little Blobs',
    nameZh: '松软小团块',
    tierEn: 'Fair–Good',
    tierZh: '还不错',
    descEn: 'Polite fluffy mochi dumplings marching out slightly ahead of schedule.',
    descZh: '软乎乎像排队报到的小麻薯，性格有点急但脾气还挺乖！',
  },
  6: {
    type: 6,
    nameEn: 'Mushy Fluffy Chaos',
    nameZh: '蓬松泥巴糊',
    tierEn: 'Loose & Risky',
    tierZh: '偏稀不适',
    descEn: 'An avant-garde modern art splatter — oil, spice, or a wild bargain threw a party in your gut!',
    descZh: '后现代抽象派泥石流现场，油辣与临期美食联手在肚子里开了个蹦迪局！',
  },
  7: {
    type: 7,
    nameEn: 'Pure River Water',
    nameZh: '奔腾瀑布汤',
    tierEn: 'Critical',
    tierZh: '危急',
    descEn: 'Full monsoon flash-flood alert in the porcelain bowl — hug plain congee and pray!',
    descZh: '马桶里瞬间爆发季候风大洪水！快抱紧清粥和电解质保命吧！',
  },
};

export function getBristolInfo(type: BristolType): BristolInfo {
  return BRISTOL_TABLE[type];
}

const BLIND_SHAPE_DESC: Record<BristolType, { en: string; zh: string }> = {
  1: {
    en: 'cluster of meteor-hard boba marbles that probably clinked like bowling pins',
    zh: '散落一盘、硬到像珍珠弹珠砸瓷砖还带回声的小圆球',
  },
  2: {
    en: 'knobby, over-packed prehistoric dinosaur club sculpted through sheer stubbornness',
    zh: '凹凸结块、宛如恐龙骨头化石般倔强成型的粗壮长条',
  },
  3: {
    en: 'sturdy artisanal baguette etched with tiny desert-canyon cracks',
    zh: '气质稳重、表面刻满细小龟裂纹的法棍造型长条',
  },
  4: {
    en: 'velvet-smooth, glossy soft-serve coil glowing with dramatic main-character energy',
    zh: '丝滑圆润、泛着温柔光泽，自带主角光环的流畅螺旋长条',
  },
  5: {
    en: 'tidy little squad of soft, bouncy mochi dumplings hanging out together',
    zh: '几团圆嘟嘟、软乎乎像刚出笼小麻薯一样排队集合的小软块',
  },
  6: {
    en: 'wild avant-garde splatter of ragged, mushy foam-like clumps mid-explosion',
    zh: '边缘炸毛、像抽象派画家情绪失控甩出来的一滩蓬松糊团',
  },
  7: {
    en: 'turbulent monsoon flash-flood puddle rippling wildly across the porcelain bowl',
    zh: '气势汹汹铺满整盘、还在微微起浪花的季候风大瀑布',
  },
};

const BLIND_COLOR_ADJ: Record<StoolColorVariant, { en: string; zh: string }> = {
  brown: { en: 'A Milo-rich cocoa-brown', zh: '美禄可可般浓郁棕色的' },
  green: { en: 'A mystical rainforest matcha-green', zh: '热带雨林抹茶般翠绿色的' },
  yellow: { en: 'A suspiciously shiny butter-amber', zh: '泛着夸张炸物琥珀油光的' },
  pale: { en: 'A weirdly ghostly pale-latte', zh: '诡异苍白得像忘了加咖啡的' },
  red: { en: 'A blazing cili-padi volcanic-red', zh: '透着小辣椒火山般火红杀气的' },
  dark: { en: 'A brooding midnight-espresso dark', zh: '深沉乌黑得宛如半夜浓缩咖啡的' },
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
    ? ' — tiny flies are already throwing a VIP rooftop rave overhead!'
    : hasSteam
      ? ' — dragon-breath steam is curling upward like fresh street wok smoke!'
      : ' — sitting there silently, practically begging for a dramatic spotlight.';
  const fxZh = hasFlies
    ? '——头顶一群小苍蝇已经自觉开起 VIP 电音派对！'
    : hasSteam
      ? '——还冒着滚烫白烟，活像刚出大排档铁锅的爆辣灵魂！'
      : '——安安静静稳坐瓷盘中央，气场强到仿佛在等聚光灯！';

  return {
    en: `${color.en} ${shape.en}${fxEn}`,
    zh: `${color.zh}${shape.zh}${fxZh}`,
  };
}

const COLOR_PREFIX: Record<StoolColorVariant, { en: string; zh: string; noteEn: string; noteZh: string }> = {
  brown: {
    en: 'Classic Cocoa',
    zh: '经典可可',
    noteEn: 'A museum-grade chestnut finish — dignified, balanced, and shockingly respectable.',
    noteZh: '博物馆典藏般的端庄栗棕色，体面得让我都想鼓掌起立！',
  },
  green: {
    en: 'Jade Matcha',
    zh: '翡翠抹茶',
    noteEn: 'Lush jungle chlorophyll! Someone clearly inhaled kangkong and matcha like a superhero.',
    noteZh: '这股扑面而来的热带雨林翠绿，空心菜和抹茶估计都立大功了！',
  },
  yellow: {
    en: 'Buttery Amber',
    zh: '浮油琥珀',
    noteEn: 'So gloriously glossy it practically needs sunglasses — fried indulgence sings loudly here.',
    noteZh: '油光闪得我差点要戴墨镜！昨天的炸物和奶油肯定嗨翻天了。',
  },
  pale: {
    en: 'Porcelain Clay',
    zh: '白瓷陶土',
    noteEn: 'Eerily chalky like a haunted latte — a bizarre vintage that leaves scientists scratching their heads.',
    noteZh: '苍白得像一杯迷路的奶盖拿铁，连消化科教授看了都要扶眼镜！',
  },
  red: {
    en: 'Volcanic Chili',
    zh: '火山爆辣',
    noteEn: 'Passionate crimson fireworks! Pure cili-padi bravado mixed with spicy bathroom regret.',
    noteZh: '炽烈到快要喷火的绯红色！小辣椒勇气满分，屁股灵魂在尖叫。',
  },
  dark: {
    en: 'Midnight Espresso',
    zh: '午夜浓啡',
    noteEn: 'Velvety noir worthy of a late-night jazz solo — dark drinks and sneaky midnight snacks confirmed.',
    noteZh: '黑得深邃又爵士，明显藏着浓甜饮料与深夜偷吃饼干的作案痕迹！',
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
    linesEn.push('STOP THE PRESSES! My monocle just popped off and landed in my tea — pure velvet royalty worthy of an auction house!');
    linesZh.push('全场起立！我的单边眼镜都惊掉进红茶里了——这丝滑曲线简直可以直接上拍卖行抢拍！');
  } else if (bristolType === 3 || bristolType === 5) {
    linesEn.push('Ooh la la, very polite posture! A respectable salon piece — tweak one meal and you might start a bidding war.');
    linesZh.push('哎呀呀，挺讲究的沙龙佳作！身段端正只差一点火候，再调一顿饭就能封神。');
  } else if (bristolType <= 2) {
    linesEn.push('Good heavens, I called a geologist instead of a plumber! This masterpiece could double as a paperweight — drink water, lah!');
    linesZh.push('我的老天鹅，这哪是排便，简直是在出土文物！拿去压泡面盖都绰绰有余，快去狂喝水吧！');
  } else {
    linesEn.push('DRAMATIC! CHAOTIC! Your colon just performed a heavy-metal drum solo across innocent porcelain!');
    linesZh.push('震撼人心！狂暴澎湃！你的肠胃刚刚在无辜的马桶里飙了一整段重金属架子鼓！');
  }

  linesEn.push(color.noteEn);
  linesZh.push(color.noteZh);

  if (af1) {
    linesEn.push('That risky spicy or near-expiry gamble turned your feast into an express evacuation — salute to your brave stomach!');
    linesZh.push('那口高危美食直接把饭局变成紧急疏散演习——钱包赢了面子，肠胃流了泪。');
  } else if (af2) {
    linesEn.push('Almost zero fiber detected! Tomorrow’s toilet session shall be filmed as an action movie.');
    linesZh.push('纤维含量几乎归零！明天坐上马桶那刻，建议自带燃系战歌当背景乐。');
  }

  if (hemorrhoidTriggered) {
    linesEn.push('WHOA — I detect seismic over-pushing battle scars! Please treat your poor rear end like delicate dim sum next time.');
    linesZh.push('哇老——作品里写满了拼命用力的惨烈战损！下次拜托像对待虾饺一样温柔些好吗！');
  }

  return {
    stoolNameEn,
    stoolNameZh,
    critiqueEn: linesEn.join(' '),
    critiqueZh: linesZh.join(''),
  };
}
