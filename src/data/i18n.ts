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
    googleBtn: string;
    googleNotEnabled: string;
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
    poorStreakLabel: string;
    goToilet: string;
    poopingTime: string;
    menu: string;
    homeTitle: string;
    swipeHint: string;
    openMenu: string;
    ranking: string;
    avatar: string;
    musicOn: string;
    musicOff: string;
    sfxOn: string;
    sfxOff: string;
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
    minFullnessHint: string;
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
    overeatTitle: string;
    overeatBody: string;
    undereatTitle: string;
    undereatBody: string;
    overeatWarn: string;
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
    sellAppraisedBtn: string;
    sellAppraisedHint: string;
    soldToast: string;
  };
  cutscene: {
    poopBadge: string;
    poopTitle: string;
    poopSub: string;
    poopReady: string;
    appraiseBadge: string;
    appraiseTitle: string;
    appraiseSub: string;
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
    tapHint: string;
    backToBoard: string;
    detailTitle: string;
    ownerSection: string;
    specimenSection: string;
    ownerDay: string;
    producedDay: string;
    outfitLabel: string;
    critiqueLabel: string;
    metricsLabel: string;
    loadError: string;
    notFound: string;
    inspectBtn: string;
  };
  avatar: {
    title: string;
    tabTop: string;
    tabBottom: string;
    tabAcc: string;
    tabShoe: string;
    tabOutfit: string;
    tabGear: string;
    tabLook: string;
    randomizeBtn: string;
    backBtn: string;
    buyAndWear: string;
    ownedBadge: string;
    equippedBadge: string;
    freeBadge: string;
    lockedCount: string;
    revertTryOn: string;
    dragToRotate: string;
    notEnoughMoney: string;
    genderLabel: string;
    male: string;
    female: string;
    hairStyle: string;
    hairColor: string;
    topStyle: string;
    topStyles: {
      tshirt: string;
      hoodie: string;
      batik: string;
      baju_kurung: string;
      jacket: string;
      apron: string;
    };
    topColor: string;
    bottomStyle: string;
    bottomStyles: {
      shorts: string;
      pants: string;
      skirt: string;
      sarong: string;
    };
    bottomColor: string;
    accessory: string;
    accessories: {
      none: string;
      cap: string;
      glasses: string;
      sunglasses: string;
      tudung: string;
      songkok: string;
      headphones: string;
      crown: string;
    };
    gearLabel: string;
    gears: {
      none: string;
      backpack: string;
      crossbody: string;
      scarf: string;
    };
    shoeStyle: string;
    shoeStyles: {
      sneakers: string;
      sandals: string;
      boots: string;
    };
    shoeColor: string;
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
      googleBtn: 'Continue with Google',
      googleNotEnabled: 'Google sign-in is not enabled on Supabase yet. Ask the project admin to add Google OAuth credentials in Supabase Dashboard.',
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
      poorStreakLabel: 'Poor Streak',
      goToilet: 'Go Toilet',
      poopingTime: 'Pooping Time!',
      menu: 'Menu',
      homeTitle: 'Home NO. 28',
      swipeHint: 'Swipe or tap arrows to explore shops',
      openMenu: 'Open Menu',
      ranking: 'Ranking',
      avatar: 'Avatar',
      musicOn: 'Music: ON',
      musicOff: 'Music: OFF',
      sfxOn: 'SFX: ON',
      sfxOff: 'SFX: OFF',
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
      minFullnessHint: 'Eat to at least 30% fullness before hitting the toilet!',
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
      overeatTitle: 'Overate — Doctor Visit -RM 10.00',
      overeatBody: 'Stuffed past your limit! Clinic visit costs -RM 10.00 on settlement.',
      undereatTitle: 'Too Hungry — Midnight Snack -RM 6.00',
      undereatBody: 'Under 50 fullness! You snuck a late-night snack for -RM 6.00 on settlement.',
      overeatWarn: 'Careful! This dish pushes you over your limit (Doctor visit -RM 10).',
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
      sellAppraisedBtn: 'Sell to Appraiser',
      sellAppraisedHint: 'Not keeping or ranking it? Sell it back to the Appraiser for a flat RM 5.00 rebate.',
      soldToast: 'Sold to the Appraiser!',
    },
    cutscene: {
      poopBadge: 'LOCK IN • 6 SECONDS',
      poopTitle: 'POOPING TIME!',
      poopSub: 'Steady the force in the green zone — get ready!',
      poopReady: 'GO! GO! GO!',
      appraiseBadge: 'VIP INSPECTION',
      appraiseTitle: 'THE POO APPRAISER',
      appraiseSub: 'Adjusting monocle & inspecting your specimen...',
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
      tapHint: 'Tap any player to inspect their outfit & specimen',
      backToBoard: 'Back',
      detailTitle: 'Throne Dossier',
      ownerSection: 'Owner & Outfit',
      specimenSection: 'Ranked Specimen',
      ownerDay: 'Current',
      producedDay: 'Produced',
      outfitLabel: 'Equipped Outfit',
      critiqueLabel: 'Appraiser Notes',
      metricsLabel: 'Lab Metrics',
      loadError: 'Could not load player details. Try again.',
      notFound: 'This player is no longer on the ranking.',
      inspectBtn: 'View',
    },
    avatar: {
      title: 'Chibi Wardrobe',
      tabTop: 'Tops',
      tabBottom: 'Bottoms',
      tabAcc: 'Head',
      tabShoe: 'Shoes',
      tabOutfit: 'Outfit',
      tabGear: 'Gear',
      tabLook: 'Look',
      randomizeBtn: 'Random',
      backBtn: 'Back',
      buyAndWear: 'Buy & Wear',
      ownedBadge: 'Owned',
      equippedBadge: 'Worn',
      freeBadge: 'Free',
      lockedCount: 'new items',
      revertTryOn: 'Revert',
      dragToRotate: 'Drag to spin 360°',
      notEnoughMoney: 'Not enough RM — sell or flush a stool first!',
      genderLabel: 'Gender',
      male: 'Male',
      female: 'Female',
      hairStyle: 'Hair Style',
      hairColor: 'Hair Color',
      topStyle: 'Top Style',
      topStyles: {
        tshirt: 'T-Shirt',
        hoodie: 'Hoodie',
        batik: 'Batik',
        baju_kurung: 'Baju Kurung',
        jacket: 'Jacket',
        apron: 'Apron',
      },
      topColor: 'Top Color',
      bottomStyle: 'Bottom Style',
      bottomStyles: {
        shorts: 'Shorts',
        pants: 'Pants',
        skirt: 'Skirt',
        sarong: 'Sarong',
      },
      bottomColor: 'Bottom Color',
      accessory: 'Head / Face',
      accessories: {
        none: 'None',
        cap: 'Cap',
        glasses: 'Glasses',
        sunglasses: 'Shades',
        tudung: 'Tudung',
        songkok: 'Songkok',
        headphones: 'Phones',
        crown: 'Crown',
      },
      gearLabel: 'Bag / Neck',
      gears: {
        none: 'None',
        backpack: 'Backpack',
        crossbody: 'Sling Bag',
        scarf: 'Scarf',
      },
      shoeStyle: 'Footwear',
      shoeStyles: {
        sneakers: 'Sneakers',
        sandals: 'Selipar',
        boots: 'Boots',
      },
      shoeColor: 'Shoe Color',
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
      googleBtn: '使用 Google 账号继续',
      googleNotEnabled: 'Supabase 尚未开启 Google 登录，请先在 Supabase 控制台配置 Google OAuth 凭证。',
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
      poorStreakLabel: '连拉不好',
      goToilet: '去拉屎',
      poopingTime: '狂暴时间!',
      menu: '菜单',
      homeTitle: '我家 NO. 28',
      swipeHint: '左右滑动或点箭头逛街',
      openMenu: '进店点餐',
      ranking: '排行榜',
      avatar: '换装',
      musicOn: '音乐：开',
      musicOff: '音乐：关',
      sfxOn: '音效：开',
      sfxOff: '音效：关',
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
      minFullnessHint: '至少吃满 30% 饱腹度才能去拉屎哦！',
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
      overeatTitle: '吃超标闹肚子 • 看医生 -RM 10.00',
      overeatBody: '吃撑爆表啦！结算时需付医药费 -RM 10.00。',
      undereatTitle: '吃太少饿坏 • 偷吃宵夜 -RM 6.00',
      undereatBody: '饱腹度少过 50！半夜忍不住偷吃花掉 -RM 6.00。',
      overeatWarn: '小心！吃完会爆表闹肚子（结算看医生 -RM 10）。',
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
      sellAppraisedBtn: '卖给鉴定师',
      sellAppraisedHint: '不收藏也不上榜？可统一以 RM 5.00 卖给鉴定师回血。',
      soldToast: '已卖给鉴定师！',
    },
    cutscene: {
      poopBadge: '全神贯注 • 6秒冲刺',
      poopTitle: '狂暴时间!',
      poopSub: '深呼吸！准备把力度稳在绿色最佳区！',
      poopReady: '准备开拉！',
      appraiseBadge: '尊贵鉴定仪式',
      appraiseTitle: '大便鉴定师登场！',
      appraiseSub: '正在擦亮单片眼镜，仔细端详你的杰作…',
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
      tapHint: '点击任意玩家，查看穿搭造型与上榜便便详情',
      backToBoard: '返回榜单',
      detailTitle: '榜上作品档案',
      ownerSection: '玩家与穿搭',
      specimenSection: '上榜大便状态',
      ownerDay: '当前进度',
      producedDay: '产出时间',
      outfitLabel: '当前服装',
      critiqueLabel: '鉴定师评语',
      metricsLabel: '成分检测',
      loadError: '读取详情失败，请稍后重试。',
      notFound: '该玩家已不在排行榜上。',
      inspectBtn: '查看',
    },
    avatar: {
      title: '潮玩换装间',
      tabTop: '上衣',
      tabBottom: '下装',
      tabAcc: '头饰',
      tabShoe: '鞋子',
      tabOutfit: '衣服',
      tabGear: '配饰',
      tabLook: '形象',
      randomizeBtn: '随机',
      backBtn: '返回',
      buyAndWear: '购买并穿戴',
      ownedBadge: '已拥有',
      equippedBadge: '已穿戴',
      freeBadge: '免费',
      lockedCount: '件未购',
      revertTryOn: '还原试穿',
      dragToRotate: '左右拖动 360° 旋转',
      notEnoughMoney: 'RM 不够啦，先冲掉或卖掉便便赚钱！',
      genderLabel: '性别',
      male: '男',
      female: '女',
      hairStyle: '发型',
      hairColor: '发色',
      topStyle: '上衣款式',
      topStyles: {
        tshirt: 'T恤',
        hoodie: '卫衣',
        batik: '巴迪衫',
        baju_kurung: '马来装',
        jacket: '夹克',
        apron: '茶室围裙',
      },
      topColor: '上衣颜色',
      bottomStyle: '下装款式',
      bottomStyles: {
        shorts: '短裤',
        pants: '长裤',
        skirt: '短裙',
        sarong: '纱笼',
      },
      bottomColor: '下装颜色',
      accessory: '头饰 / 眼镜',
      accessories: {
        none: '无',
        cap: '鸭舌帽',
        glasses: '眼镜',
        sunglasses: '墨镜',
        tudung: '头巾',
        songkok: '宋谷帽',
        headphones: '耳机',
        crown: '皇冠',
      },
      gearLabel: '包包 / 围巾',
      gears: {
        none: '无',
        backpack: '双肩包',
        crossbody: '斜挎包',
        scarf: '围巾',
      },
      shoeStyle: '鞋子',
      shoeStyles: {
        sneakers: '运动鞋',
        sandals: '人字拖',
        boots: '马丁靴',
      },
      shoeColor: '鞋子颜色',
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

export const BLIND_SHAPE_DESCRIPTIONS: Record<BristolType, Array<{ en: string; zh: string }>> = {
  1: [
    {
      en: 'cluster of meteor-hard boba marbles that probably clinked like bowling pins',
      zh: '散落一盘、硬到像珍珠弹珠砸瓷砖还带回声的小圆球',
    },
    {
      en: 'handful of stubborn gravel nuggets forged like tiny kopitiam cannonballs',
      zh: '一把硬邦邦、宛如茶室迷你铁炮弹般倔强滚动的小石子',
    },
    {
      en: 'scattered constellation of dry cocoa pebbles bouncing loudly across porcelain',
      zh: '东一颗西一颗、落地仿佛能演奏打击乐的干脆可可小圆豆',
    },
  ],
  2: [
    {
      en: 'knobby, over-packed prehistoric dinosaur club sculpted through sheer stubbornness',
      zh: '凹凸结块、宛如恐龙骨头化石般倔强成型的粗壮长条',
    },
    {
      en: 'chunky mosaic of fused boulders clinging tightly together like jam-packed LRT commuters',
      zh: '像早高峰轻快铁乘客一样紧紧挤成一团的凹凸粗石棒',
    },
    {
      en: 'rugged alpine ridge welded firmly into one heroic, heavy-duty baton',
      zh: '棱角分明、仿佛在瓷盘里拔地而起的迷你山脊化石棒',
    },
  ],
  3: [
    {
      en: 'sturdy artisanal baguette etched with tiny desert-canyon cracks',
      zh: '气质稳重、表面刻满细小龟裂纹的法棍造型长条',
    },
    {
      en: 'handsome rustic breadstick sporting dramatic dry hairline fissures',
      zh: '轮廓挺拔、带着几道故事感干裂纹的手工烘烤长棍',
    },
    {
      en: 'firm, well-proportioned log lined with subtle crackling bark texture',
      zh: '身形结实、表皮微带树皮裂纹质感的端正长条',
    },
  ],
  4: [
    {
      en: 'velvet-smooth, glossy soft-serve coil glowing with dramatic main-character energy',
      zh: '丝滑圆润、泛着温柔光泽，自带主角光环的流畅螺旋长条',
    },
    {
      en: 'sleek, runway-ready ribbon curled cleanly like a boutique pastry swirl',
      zh: '线条流畅、盘绕得宛如精品甜品店拉花般的丝绒螺旋条',
    },
    {
      en: 'gracefully tapered sculpture gleaming effortlessly under imaginary gallery lights',
      zh: '弧度优雅、仿佛天生就该摆进美术馆展柜的柔滑长卷',
    },
  ],
  5: [
    {
      en: 'tidy little squad of soft, bouncy mochi dumplings hanging out together',
      zh: '几团圆嘟嘟、软乎乎像刚出笼小麻薯一样排队集合的小软块',
    },
    {
      en: 'polite platoon of fluffy pillowy puffs resting gently side by side',
      zh: '一排蓬松柔软、像小枕头般并排报到的圆润软团子',
    },
    {
      en: 'cheerful cluster of tender steamed-bun bites arriving slightly ahead of schedule',
      zh: '几颗软绵绵、好像没等点名就抢先出笼的小馒头软块',
    },
  ],
  6: [
    {
      en: 'wild avant-garde splatter of ragged, mushy foam-like clumps mid-explosion',
      zh: '边缘炸毛、像抽象派画家情绪失控甩出来的一滩蓬松糊团',
    },
    {
      en: 'chaotic street-art splash of fluffy, fraying dollops partying off-script',
      zh: '边角飞散、活像街头涂鸦失手泼出来的一片软烂糊状堆',
    },
    {
      en: 'dramatic mudslide composition of airy, uneven mounds seeking immediate peace',
      zh: '散成一片、起伏不平宛如迷你泥石流现场的松散软泥团',
    },
  ],
  7: [
    {
      en: 'turbulent monsoon flash-flood puddle rippling wildly across the porcelain bowl',
      zh: '气势汹汹铺满整盘、还在微微起浪花的季候风大瀑布',
    },
    {
      en: 'glossy soup-bowl tsunami sloshing dramatically from rim to rim',
      zh: '波涛起伏、几乎快把马桶边缘拍湿的奔腾浓汤大海啸',
    },
    {
      en: 'mirror-flat midnight river glistening with pure liquid theatrical chaos',
      zh: '铺成一整片、泛着水光仿佛能划小船的汹涌湍流',
    },
  ],
};

export const BLIND_COLOR_DESCRIPTORS: Record<StoolColorVariant, Array<{ en: string; zh: string }>> = {
  brown: [
    { en: 'A Milo-rich cocoa-brown', zh: '美禄可可般浓郁棕色的' },
    { en: 'A roasted kopi-O chestnut-brown', zh: '烘焙黑咖啡般沉稳栗棕色的' },
    { en: 'A warm gula-melaka caramel-brown', zh: '椰糖焦糖般温润褐棕色的' },
  ],
  green: [
    { en: 'A mystical rainforest matcha-green', zh: '热带雨林抹茶般翠绿色的' },
    { en: 'A vibrant pandan-leaf emerald-green', zh: '香兰叶般鲜亮碧绿色的' },
    { en: 'A leafy kampung-garden moss-green', zh: '乡野菜园苔藓般浓郁深绿色的' },
  ],
  yellow: [
    { en: 'A suspiciously shiny butter-amber', zh: '泛着夸张炸物琥珀油光的' },
    { en: 'A glossy fried-banana honey-amber', zh: '像炸香蕉脆皮般闪亮琥珀黄色的' },
    { en: 'A gleaming teh-peng golden-ochre', zh: '带着拉茶奶黄反光感的' },
  ],
  pale: [
    { en: 'A weirdly ghostly pale-latte', zh: '诡异苍白得像忘了加咖啡的' },
    { en: 'A misty teh-susu chalk-ivory', zh: '雾蒙蒙得像稀释炼乳般的' },
    { en: 'An oddly washed-out porcelain-beige', zh: '淡得仿佛快融进瓷砖里的浅米白' },
  ],
  red: [
    { en: 'A blazing cili-padi volcanic-red', zh: '透着小辣椒火山般火红杀气的' },
    { en: 'A fierce sambal-tumis crimson-red', zh: '带着参巴热浪般炽烈绯红色的' },
    { en: 'A dramatic tom-yam ember-red', zh: '像滚烫东炎汤般燃感十足的赤红色' },
  ],
  dark: [
    { en: 'A brooding midnight-espresso dark', zh: '深沉乌黑得宛如半夜浓缩咖啡的' },
    { en: 'A mysterious kicap-manis obsidian-dark', zh: '漆黑发亮得像浓稠甜酱油般的' },
    { en: 'A velvet charcoal-noir deep', zh: '墨黑深邃宛如午夜爵士幕布般的' },
  ],
};

export const BLIND_FX_ENDINGS: Record<'flies' | 'steam' | 'calm', Array<{ en: string; zh: string }>> = {
  flies: [
    {
      en: ' — tiny flies are already throwing a VIP rooftop rave overhead!',
      zh: '——头顶一群小苍蝇已经自觉开起 VIP 电音派对！',
    },
    {
      en: ' — buzzing fans are circling like helicopters looking for landing pads!',
      zh: '——几只嗡嗡飞的小粉丝正像直升机一样疯狂绕场致敬！',
    },
    {
      en: ' — a tiny insect choir has booked front-row seats above the bowl!',
      zh: '——一只虫虫合唱团已经霸占了马桶上空的前排观景位！',
    },
    {
      en: ' — winged paparazzi are swarming overhead demanding an exclusive shot!',
      zh: '——长翅膀的狗仔队正在头顶盘旋抢拍头条大片！',
    },
    {
      en: ' — airborne security drones are already doing dizzy victory laps!',
      zh: '——迷你侦察虫已经开始在半空激动地绕圈撒欢！',
    },
  ],
  steam: [
    {
      en: ' — dragon-breath steam is curling upward like fresh street wok smoke!',
      zh: '——还冒着滚烫白烟，活像刚出大排档铁锅的爆辣灵魂！',
    },
    {
      en: ' — wispy sauna clouds drift up as if fresh out of a mamak steamer!',
      zh: '——缕缕热气直往上飘，宛如刚掀盖的茶室蒸笼现场！',
    },
    {
      en: ' — dramatic smoke rings whisper warnings of tonight’s spicy daring!',
      zh: '——飘散的白雾仿佛在悄悄诉说今晚那顿有多猛！',
    },
    {
      en: ' — warm hazy fumes shimmer like highway asphalt under noon sun!',
      zh: '——热腾腾的蒸气晃悠悠升起，连空气都微微发颤！',
    },
    {
      en: ' — fierce aromatic vapor curls upward like an angry kettle whistle!',
      zh: '——滚烫烟雾卷成小旋风，气势堪比烧开的老水壶！',
    },
  ],
  calm: [
    {
      en: ' — sitting there silently, practically begging for a dramatic spotlight.',
      zh: '——安安静静稳坐瓷盘中央，气场强到仿佛在等聚光灯！',
    },
    {
      en: ' — poised with eerie calm like a trophy awaiting the auction hammer.',
      zh: '——端端正正静待品鉴，活像准备迎接拍卖锤的藏品！',
    },
    {
      en: ' — resting peacefully without a single ripple, full of quiet mystery.',
      zh: '——静悄悄停在中央纹丝不动，浑身散发着神秘气质！',
    },
    {
      en: ' — holding court in total silence while you weigh cash against glory.',
      zh: '——屏息凝神稳如泰山，就等你决定冲掉拿钱还是请师鉴赏！',
    },
    {
      en: ' — gleaming softly in the hush, radiating unexpected bathroom elegance.',
      zh: '——在安静的瓷盘上微微反光，莫名透着一丝优雅从容！',
    },
  ],
};

/** Purely visual/sensory one-liner with zero Bristol numbers, tiers, or scores. */
export function getBlindRevealDescription(
  bristolType: BristolType,
  colorVariant: StoolColorVariant,
  hasSteam: boolean,
  hasFlies: boolean,
  seed = 0,
): { en: string; zh: string } {
  const s = Math.abs(Math.floor(seed));
  const shapes = BLIND_SHAPE_DESCRIPTIONS[bristolType];
  const colors = BLIND_COLOR_DESCRIPTORS[colorVariant];
  const fxKey: 'flies' | 'steam' | 'calm' = hasFlies ? 'flies' : hasSteam ? 'steam' : 'calm';
  const fxs = BLIND_FX_ENDINGS[fxKey];

  const shape = shapes[s % shapes.length];
  const color = colors[(s + bristolType * 3) % colors.length];
  const fx = fxs[(s + bristolType * 5) % fxs.length];

  return {
    en: `${color.en} ${shape.en}${fx.en}`,
    zh: `${color.zh}${shape.zh}${fx.zh}`,
  };
}
