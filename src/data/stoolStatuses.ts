import type {
  BristolType,
  ConsumedFood,
  StoolArchetypeId,
  StoolColorVariant,
  StoolMetrics,
} from '../types/game';

export interface StoolArchetype {
  id: StoolArchetypeId;
  emoji: string;
  badgeColor: string;
  badgeEn: string;
  badgeZh: string;
  nameEn: string;
  nameZh: string;
  taglineEn: string;
  taglineZh: string;
}

export interface StoolCritiqueEntry {
  id: string;
  archetypeId: StoolArchetypeId;
  en: string;
  zh: string;
}

export interface ResolveArchetypeInput {
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  af1Triggered: boolean;
  af2Triggered: boolean;
  hemorrhoidCount?: number;
  hemorrhoidTriggered?: boolean;
  mealsSummary?: ConsumedFood[];
  metrics?: StoolMetrics;
}

export const STOOL_ARCHETYPES: Record<StoolArchetypeId, StoolArchetype> = {
  golden_imperial: {
    id: 'golden_imperial',
    emoji: '👑',
    badgeColor: '#9A6700',
    badgeEn: 'Imperial Gold',
    badgeZh: '皇室黄金',
    nameEn: 'Imperial Golden Coil',
    nameZh: '皇室黄金盘龙',
    taglineEn: 'Museum-grade silkiness worthy of a royal auction gavel.',
    taglineZh: '丝滑到博物馆连夜打玻璃罩供起来的传世杰作。',
  },
  velvet_classic: {
    id: 'velvet_classic',
    emoji: '🎻',
    badgeColor: '#6D4327',
    badgeEn: 'Velvet Classic',
    badgeZh: '丝绒经典',
    nameEn: 'Velvet Salon Ribbon',
    nameZh: '丝绒沙龙缎带',
    taglineEn: 'Graceful form with a charmingly humble salon finish.',
    taglineZh: '曲线讲究又带点松弛感，差一点就封神啦。',
  },
  matcha_zen: {
    id: 'matcha_zen',
    emoji: '🍵',
    badgeColor: '#2E6B3A',
    badgeEn: 'Matcha Zen',
    badgeZh: '抹茶禅意',
    nameEn: 'Rainforest Matcha Log',
    nameZh: '雨林抹茶禅卷',
    taglineEn: 'Powered by heroic leafy greens and peaceful gut vibes.',
    taglineZh: '绿意盎然到仿佛刚在热带雨林做完肠胃瑜伽。',
  },
  kangkong_tornado: {
    id: 'kangkong_tornado',
    emoji: '🌪️',
    badgeColor: '#1E6B52',
    badgeEn: 'Veggie Storm',
    badgeZh: '空心菜风暴',
    nameEn: 'Kangkong Turbo Tornado',
    nameZh: '空心菜暴走龙卷风',
    taglineEn: 'Too much chlorophyll speed turned your bowl into a jungle rally.',
    taglineZh: '青菜和辣油联手飙车，马桶瞬间变成绿野仙踪赛车场。',
  },
  boba_ammo: {
    id: 'boba_ammo',
    emoji: '🧋',
    badgeColor: '#52443C',
    badgeEn: 'Boba Ammo',
    badgeZh: '珍珠弹药',
    nameEn: 'Iron Boba Marbles',
    nameZh: '铁拳珍珠弹珠',
    taglineEn: 'Rock-solid spheres that clink like bowling pins in ceramic.',
    taglineZh: '硬邦邦一颗颗滚落瓷盘，掉下去都能当桌球听回声。',
  },
  chili_boba: {
    id: 'chili_boba',
    emoji: '🌶️',
    badgeColor: '#9E2A2B',
    badgeEn: 'Chili Boba',
    badgeZh: '烈焰弹珠',
    nameEn: 'Cili-Padi Cannon Pellets',
    nameZh: '小辣椒烈焰炮弹',
    taglineEn: 'Compact volcanic pellets forged under fierce heat and strain.',
    taglineZh: '又硬又火辣的袖珍炮弹，排出来的那一刻全靠意志力。',
  },
  dino_fossil: {
    id: 'dino_fossil',
    emoji: '🦕',
    badgeColor: '#5B4B3A',
    badgeEn: 'Dino Fossil',
    badgeZh: '恐龙化石',
    nameEn: 'Prehistoric Dino Club',
    nameZh: '史前恐龙骨化石',
    taglineEn: 'A stubborn, knobby relic begging for a tall glass of water.',
    taglineZh: '凹凸结块宛如考古出土文物，快去狂灌三大杯白开水。',
  },
  desert_baguette: {
    id: 'desert_baguette',
    emoji: '🥖',
    badgeColor: '#7C5329',
    badgeEn: 'Baguette',
    badgeZh: '法棍龟裂',
    nameEn: 'Cracked Kopitiam Baguette',
    nameZh: '茶室龟裂法棍',
    taglineEn: 'Proud artisan posture, just one drink short of silky perfection.',
    taglineZh: '身段笔直自带法式裂纹，多喝一口汤就能晋级王者。',
  },
  buttery_slip: {
    id: 'buttery_slip',
    emoji: '🧈',
    badgeColor: '#9B6B00',
    badgeEn: 'Butter Slip',
    badgeZh: '黄油滑道',
    nameEn: 'Golden Butter Glide',
    nameZh: '浮油琥珀滑梯',
    taglineEn: 'A glossy, fried-food tribute gliding smoothly off the ramp.',
    taglineZh: '油光锃亮得差点反光，昨晚的炸鸡和奶油全供出来了。',
  },
  grease_avalanche: {
    id: 'grease_avalanche',
    emoji: '🍟',
    badgeColor: '#8F5800',
    badgeEn: 'Grease Slide',
    badgeZh: '爆油泥石流',
    nameEn: 'Mamak Grease Avalanche',
    nameZh: '大排档爆油滑坡',
    taglineEn: 'Deep-fried ambitions turned the porcelain bowl into a slick slide.',
    taglineZh: '重油重炸全线失守，连冲水键都要滑一跤的浮油现场。',
  },
  mochi_squad: {
    id: 'mochi_squad',
    emoji: '🍡',
    badgeColor: '#6E5042',
    badgeEn: 'Mochi Squad',
    badgeZh: '麻薯小队',
    nameEn: 'Soft Mochi Dumpling Squad',
    nameZh: '软萌麻薯突击队',
    taglineEn: 'Plump, polite little dumplings arriving slightly ahead of time.',
    taglineZh: '圆滚滚排队报到的小软团，脾气温和就是有点性子急。',
  },
  ghost_latte: {
    id: 'ghost_latte',
    emoji: '🥛',
    badgeColor: '#5B6470',
    badgeEn: 'Ghost Latte',
    badgeZh: '幽灵拿铁',
    nameEn: 'Pale Ghost Latte Clay',
    nameZh: '苍白幽灵奶盖',
    taglineEn: 'Suspiciously chalky like a decaf latte haunting the bathroom.',
    taglineZh: '白得像一杯迷路的淡拿铁，连消化科医生看了都推眼镜。',
  },
  midnight_jazz: {
    id: 'midnight_jazz',
    emoji: '🎷',
    badgeColor: '#2B2538',
    badgeEn: 'Midnight Jazz',
    badgeZh: '午夜爵士',
    nameEn: 'Midnight Espresso Noir',
    nameZh: '午夜浓缩黑爵士',
    taglineEn: 'Deep, brooding dark tones brewed from sweet drinks and night snacks.',
    taglineZh: '乌黑深邃自带萨克斯风配乐，浓甜冰饮与宵夜证据确凿。',
  },
  cili_inferno: {
    id: 'cili_inferno',
    emoji: '🔥',
    badgeColor: '#B52B27',
    badgeEn: 'Cili Inferno',
    badgeZh: '喷火辣椒',
    nameEn: 'Volcanic Cili Inferno',
    nameZh: '火山小辣椒烈焰',
    taglineEn: 'Fiery crimson drama where sambal bravado meets bathroom regret.',
    taglineZh: '红到像刚从铁板烧蹦出来的炽热灵魂，菊花在默默飙泪。',
  },
  sambal_tsunami: {
    id: 'sambal_tsunami',
    emoji: '🌊',
    badgeColor: '#8B1E3F',
    badgeEn: 'Sambal Flood',
    badgeZh: '参巴海啸',
    nameEn: 'Monsoon Sambal Tsunami',
    nameZh: '季候风参巴海啸',
    taglineEn: 'Full flash-flood siren across the bowl — grab warm congee now!',
    taglineZh: '马桶里掀起了十级季候风大洪水，快抱紧温水救命。',
  },
  bargain_chaos: {
    id: 'bargain_chaos',
    emoji: '🏷️',
    badgeColor: '#5B3A7A',
    badgeEn: 'Bargain Chaos',
    badgeZh: '临期暴走',
    nameEn: 'Yellow-Tag Clearance Chaos',
    nameZh: '黄标临期大乱斗',
    taglineEn: 'A discounted gamble exploded into modern-art intestinal chaos.',
    taglineZh: '省下两块钱的勇敢灵魂，换来一场震撼瓷盘的行为艺术。',
  },
  congee_halo: {
    id: 'congee_halo',
    emoji: '🍚',
    badgeColor: '#2D6A74',
    badgeEn: 'Congee Halo',
    badgeZh: '清粥圣光',
    nameEn: 'Humble Congee Angel',
    nameZh: '清粥天使圣光',
    taglineEn: 'Gentle, frugal wisdom wrapped in warm kopitiam mercy.',
    taglineZh: '朴素又温柔的保命清粥之力，省钱养胃两不误。',
  },
  hemorrhoid_warrior: {
    id: 'hemorrhoid_warrior',
    emoji: '💢',
    badgeColor: '#A62C43',
    badgeEn: 'Iron Strain',
    badgeZh: '痔疮战神',
    nameEn: 'Battle-Scarred Strain Warrior',
    nameZh: '猛男铁血战损王',
    taglineEn: 'Decent shape, heroic stubbornness, and way too much pushing!',
    taglineZh: '外形勉强体面，但这股拼命用力的战损气息让人心疼。',
  },
  protein_brick: {
    id: 'protein_brick',
    emoji: '🥩',
    badgeColor: '#7B341E',
    badgeEn: 'Protein Brick',
    badgeZh: '铁血蛋白砖',
    nameEn: 'Dense Carnivore Protein Brick',
    nameZh: '纯肉铁血蛋白砖',
    taglineEn: 'Heavy meat & low greens compacted this into a rock-solid brick!',
    taglineZh: '满肚肉蛋蛋白却缺青菜，硬生生压成一块高密度建筑砖。',
  },
  fiber_monument: {
    id: 'fiber_monument',
    emoji: '🥦',
    badgeColor: '#1E6E46',
    badgeEn: 'Fiber Pillar',
    badgeZh: '高纤巨柱',
    nameEn: 'High-Fiber Emerald Monument',
    nameZh: '高纤绿林纪念碑',
    taglineEn: 'Towering veggie fiber and hydration built an admirable structure.',
    taglineZh: '满满蔬菜纤维与充足水分联手，塑出结实漂亮的绿林巨柱！',
  },
};

export const STOOL_CRITIQUES: StoolCritiqueEntry[] = [
  // golden_imperial (2)
  {
    id: 'golden_imperial_1',
    archetypeId: 'golden_imperial',
    en: 'STOP THE PRESSES! My monocle just leaped into my teh tarik — a velvety golden coil fit for a KL auction house!',
    zh: '全场安静！我的单边眼镜直接吓掉进拉茶里了——这丝滑黄金曲线，今晚就能上吉隆坡拍卖行压轴！',
  },
  {
    id: 'golden_imperial_2',
    archetypeId: 'golden_imperial',
    en: 'Bravo, maestro! Even Michelin inspectors would weep tears of joy seeing a glide this dignified and balanced.',
    zh: '太绝了大师！米其林密探看了这优雅流畅的盘龙造型，估计当场都要掏出小手帕抹眼泪。',
  },
  // velvet_classic (2)
  {
    id: 'velvet_classic_1',
    archetypeId: 'velvet_classic',
    en: 'Ooh la la, very polite salon posture! Trim just a whisper of oil or spice and you will own the global throne.',
    zh: '哎呀呀，好有礼貌的沙龙佳作！少一点油或辣，明天就能让整个排行榜为你起立鼓掌。',
  },
  {
    id: 'velvet_classic_2',
    archetypeId: 'velvet_classic',
    en: 'Smooth operator with a subtle jazz swing. Not quite museum royalty yet, but definitely worthy of a velvet rope!',
    zh: '自带爵士摇摆感的体面作品！离皇室巅峰就差半步，先给你拉条丝绒红绳围观一下。',
  },
  // matcha_zen (2)
  {
    id: 'matcha_zen_1',
    archetypeId: 'matcha_zen',
    en: 'Mon dieu, lush rainforest chlorophyll! Someone inhaled kangkong and matcha like a polite woodland superhero.',
    zh: '我的天，扑面而来的雨林叶绿素！你今天是不是把空心菜和抹茶当仙丹一样狂吸？',
  },
  {
    id: 'matcha_zen_2',
    archetypeId: 'matcha_zen',
    en: 'Serene, leafy, and shockingly civilised. My mustache curls in respect for your fibrous green discipline!',
    zh: '祥和、翠绿又体面得不像话，连我这把八字胡都忍不住向你的高纤自律敬礼！',
  },
  // kangkong_tornado (2)
  {
    id: 'kangkong_tornado_1',
    archetypeId: 'kangkong_tornado',
    en: 'WHOA! Greens drove at highway speed today — a wild botanical storm ripped straight through innocent porcelain!',
    zh: '哇老！今天青菜直接上高速飙车了——一场绿色植物风暴把无辜马桶刮得七零八落！',
  },
  {
    id: 'kangkong_tornado_2',
    archetypeId: 'kangkong_tornado',
    en: 'Half jungle spa, half turbo rally! Your kangkong had noble intentions, even if the exit got terribly dramatic.',
    zh: '一半森林水疗，一半拉力赛车！空心菜本来一片好心，奈何冲线那刻太戏剧化了。',
  },
  // boba_ammo (2)
  {
    id: 'boba_ammo_1',
    archetypeId: 'boba_ammo',
    en: 'Good heavens, I called a geologist instead of a plumber! Those glossy marbles could shatter bathroom tiles.',
    zh: '老天鹅啊，这哪该叫水电工，该叫地质学家！这几颗硬弹珠砸在瓷砖上估计能响半分钟。',
  },
  {
    id: 'boba_ammo_2',
    archetypeId: 'boba_ammo',
    en: 'Fascinating percussion instrument! Next time toss in plain water and leafy veg before you build a pearl factory.',
    zh: '真是了不起的打击乐器！下次建珍珠加工厂之前，拜托先灌两杯水再吃点菜好吗。',
  },
  // chili_boba (2)
  {
    id: 'chili_boba_1',
    archetypeId: 'chili_boba',
    en: 'Tiny cannonballs dipped in dragon salsa! Hard to pass, fiery to remember — a heroic yet tragic combo.',
    zh: '蘸满恶魔辣酱的袖珍铁炮弹！出来费劲、回忆滚烫，简直是肠胃界最悲壮的史诗。',
  },
  {
    id: 'chili_boba_2',
    archetypeId: 'chili_boba',
    en: 'My monocle steamed up from pure tension! Dehydrated heat turned your poor colon into a volcanic marble oven.',
    zh: '我眼镜片都被这股狠劲熏起雾了！缺水加爆辣，硬生生把肠胃炼成了火山弹珠窑。',
  },
  // dino_fossil (2)
  {
    id: 'dino_fossil_1',
    archetypeId: 'dino_fossil',
    en: 'Magnificent excavation, professor! This rugged prehistoric club was clearly forged by snacks and stubbornness.',
    zh: '教授出土辛苦了！这根棱角分明的史前骨棒，一看就是零食和倔强联手锻造的。',
  },
  {
    id: 'dino_fossil_2',
    archetypeId: 'dino_fossil',
    en: 'Tough as a forgotten keropok! Slip in extra soup, fruit, and greens tomorrow or risk another Jurassic sequel.',
    zh: '硬得像忘封口的虾饼！明天不补点汤水、水果和青菜，小心侏罗纪公园拍续集。',
  },
  // desert_baguette (2)
  {
    id: 'desert_baguette_1',
    archetypeId: 'desert_baguette',
    en: 'Magnifique crunch-look, chef! Like an artisanal French baguette baked a touch dry — add hydration for gold.',
    zh: '这法棍造型很有主厨范儿！就是稍微烤干了一点点，多补杯水明天就能摸到黄金线。',
  },
  {
    id: 'desert_baguette_2',
    archetypeId: 'desert_baguette',
    en: 'Dignified cracks of character! You are tantalisingly close to the elite lounge; just soften the landing, lah.',
    zh: '表面那几道裂纹很有沧桑故事感！你离便神贵宾厅就差临门一脚，下次记得让它更丝滑些。',
  },
  // buttery_slip (2)
  {
    id: 'buttery_slip_1',
    archetypeId: 'buttery_slip',
    en: 'Slippery, shiny, and scandalously indulgent! I practically need sunglasses to appraise that golden butter sheen.',
    zh: '油亮、顺滑还带着一丝放纵的罪恶感！鉴赏这层琥珀黄油光泽，我差点要掏墨镜出来。',
  },
  {
    id: 'buttery_slip_2',
    archetypeId: 'buttery_slip',
    en: 'Ooh, glossy fried-food charisma! Charming enough to glide by, though your arteries filed a polite memo.',
    zh: '嚯，自带炸物高光滤镜！虽然顺顺当当溜出来了，但你的肠胃默默递了张轻食建议单。',
  },
  // grease_avalanche (2)
  {
    id: 'grease_avalanche_1',
    archetypeId: 'grease_avalanche',
    en: 'Sacre bleu! Did you drink straight from the frying wok? Even gravity couldn’t brake this gleaming oil slide!',
    zh: '我的老天爷！你是不是直接拿吸管喝炸锅油了？连地心引力都刹不住这波浮油滑坡！',
  },
  {
    id: 'grease_avalanche_2',
    archetypeId: 'grease_avalanche',
    en: 'A decadent neon-amber slip-n-slide! Tomorrow calls for herbal tea, veggies, and zero extra-oily dares.',
    zh: '华丽又失控的琥珀油滑梯！明天请务必安排凉茶和青菜，别再跟爆油菜单赌命啦。',
  },
  // mochi_squad (2)
  {
    id: 'mochi_squad_1',
    archetypeId: 'mochi_squad',
    en: 'Adorable little mochi dumplings lining up for roll call! A fraction more fiber will knit them into one legend.',
    zh: '软乎乎一排小麻薯整齐点名！再多补一点纤维，就能把它们捏成一条传世黄金啦。',
  },
  {
    id: 'mochi_squad_2',
    archetypeId: 'mochi_squad',
    en: 'Gentle, bouncy, and charmingly eager. Like soft pillows tumbling down a staircase before the bell rings.',
    zh: '软糯有弹性还挺急脾气，仿佛还没打下课铃就一窝蜂滚下楼梯的小枕头们。',
  },
  // ghost_latte (2)
  {
    id: 'ghost_latte_1',
    archetypeId: 'ghost_latte',
    en: 'Fascinatingly pale! It resembles a haunted oat latte wandering through an art gallery — scientists are baffled.',
    zh: '苍白得令人啧啧称奇！活像一杯在美术馆迷路的幽灵燕麦拿铁，连专家都要扶眼镜研究。',
  },
  {
    id: 'ghost_latte_2',
    archetypeId: 'ghost_latte',
    en: 'Chalky minimalist couture! Ease off creamy milk bombs and invite some colorful Malaysian greens to the party.',
    zh: '极简北欧风陶瓷白！先少灌点奶盖饮料，拉几位大马翠绿青菜进来拯救色调吧。',
  },
  // midnight_jazz (2)
  {
    id: 'midnight_jazz_1',
    archetypeId: 'midnight_jazz',
    en: 'Smooth saxophone energy! Deep espresso noir hints at Milo ais, dark chocolate, and sneaky late-night munching.',
    zh: '萨克斯风响起来！这深沉浓啡色，简直把冰美禄、巧克力饼干和深夜嘴馋写满全脸。',
  },
  {
    id: 'midnight_jazz_2',
    archetypeId: 'midnight_jazz',
    en: 'Mysterious, moody, and unmistakably nocturnal. A chic silhouette — just swap one sweet drink for plain water!',
    zh: '神秘、暗黑又充满深夜都市情调！造型挺有格调，但下次记得把一杯甜饮换成白开水。',
  },
  // cili_inferno (2)
  {
    id: 'cili_inferno_1',
    archetypeId: 'cili_inferno',
    en: 'HOT DIGGITY! Crimson fireworks crackling with cili-padi bravado — your tastebuds cheered while your rear wept.',
    zh: '火辣辣登场！绯红焰火炸裂全场——嘴上喊着够爽够过瘾，屁股已经在后台拉响防空警报。',
  },
  {
    id: 'cili_inferno_2',
    archetypeId: 'cili_inferno',
    en: 'Passionately spicy jazz solo! I swear I heard a tiny sizzle echo off the tiles when this masterpiece landed.',
    zh: '激情澎湃的辣味独奏！我发誓这作品落进马桶那一刻，瓷砖都隐约响了一声“滋啦”。',
  },
  // sambal_tsunami (2)
  {
    id: 'sambal_tsunami_1',
    archetypeId: 'sambal_tsunami',
    en: 'SOUND THE SIRENS! A full monsoon sambal flood swept the stadium — hug plain congee and hydrate immediately!',
    zh: '拉响全城警报！十级季候风参巴大洪水席卷全场——快抱紧清粥和电解质，保命第一！',
  },
  {
    id: 'sambal_tsunami_2',
    archetypeId: 'sambal_tsunami',
    en: 'Pure liquid opera! Your digestive tract just performed a breathless drum solo straight onto innocent porcelain.',
    zh: '纯正液体歌剧！你的消化道刚在无辜的瓷盘上飙完一段令人窒息的重金属架子鼓。',
  },
  // bargain_chaos (2)
  {
    id: 'bargain_chaos_1',
    archetypeId: 'bargain_chaos',
    en: 'Aha! The unmistakable bouquet of a yellow-tag discount dare! Your wallet cheered; your stomach filed a lawsuit.',
    zh: '啊哈！这股浓郁的黄标临期豪赌气息瞒不住我！钱包省了两块钱，肠胃已经准备上法院起诉了。',
  },
  {
    id: 'bargain_chaos_2',
    archetypeId: 'bargain_chaos',
    en: 'Avant-garde clearance chaos! Bold financial strategy, catastrophic plumbing reviews — respect the fearless spirit.',
    zh: '先锋派打折大乱斗！省钱策略满分，管道风评被害——先给你这颗无畏的吃货之心敬一杯。',
  },
  // congee_halo (2)
  {
    id: 'congee_halo_1',
    archetypeId: 'congee_halo',
    en: 'How tender and humble! Warm kopitiam congee blessed this specimen with frugal serenity and gentle mercy.',
    zh: '好温柔、好朴素的气质！那碗免费暖心清粥简直给作品渡上了一层慈悲的茶室圣光。',
  },
  {
    id: 'congee_halo_2',
    archetypeId: 'congee_halo',
    en: 'Wallet saved, tummy soothed! Simple rice wisdom never steals headlines, yet my monocle gleams warmly at it.',
    zh: '钱包保住了，肚子也被温柔安抚！虽然清粥从不抢头条，但我的单边眼镜看它格外顺眼。',
  },
  // hemorrhoid_warrior (2)
  {
    id: 'hemorrhoid_warrior_1',
    archetypeId: 'hemorrhoid_warrior',
    en: 'WHOA — battle scars everywhere! Decent silhouette, yet you squeezed like trying to turn coal into diamond!',
    zh: '哇老——浑身都是铁血战损痕迹！形状还算过关，但你发力狠得像想把煤块捏成钻石！',
  },
  {
    id: 'hemorrhoid_warrior_2',
    archetypeId: 'hemorrhoid_warrior',
    en: 'Brave push, bruised dignity! Please treat your poor rear end like delicate dim sum during the next six seconds.',
    zh: '勇气可嘉，屁股惨烈！下次六秒挑战拜托像端虾饺一样温柔发力，别再硬杠啦。',
  },
  // protein_brick (2)
  {
    id: 'protein_brick_1',
    archetypeId: 'protein_brick',
    en: 'My goodness, pure gym-bro density! All that roast meat without greens welded a structural masonry brick.',
    zh: '我的天，健身教练看了都喊硬核！满肚子烤肉炸鸡没配青菜，直接压出了一块实心红砖！',
  },
  {
    id: 'protein_brick_2',
    archetypeId: 'protein_brick',
    en: 'High protein, zero leafy rescue! Your stool practically passed a civil engineering load test.',
    zh: '蛋白质爆表却少吃菜，这硬度简直能直接拿去盖双峰塔地基啦！',
  },
  // fiber_monument (2)
  {
    id: 'fiber_monument_1',
    archetypeId: 'fiber_monument',
    en: 'OH! What botanical architecture! Crisp veg fiber and hydration forged an effortlessly sturdy monument.',
    zh: '哇喔！植物学建筑奇迹！满满蔬菜纤维配上充足水分，塑造出又稳又顺的绿林巨柱！',
  },
  {
    id: 'fiber_monument_2',
    archetypeId: 'fiber_monument',
    en: 'Bravo, veggie champion! My monocle salutes the sheer fiber bulk and smooth hydraulic balance.',
    zh: '高纤冠军请受我一拜！纤维扎实又水润平衡，我这副单边眼镜都在为你反光！',
  },
];

export function formatMetricDiagnosis(metrics: StoolMetrics): { en: string; zh: string } {
  if (metrics.proteinDensity >= 72 && metrics.fiberIndex < 55) {
    return {
      en: `Data: Protein ${metrics.proteinDensity}% vs Fiber ${metrics.fiberIndex}% (Hardness ${metrics.hardness}) — meat-heavy density made it extra firm.`,
      zh: `检测：蛋白 ${metrics.proteinDensity}% vs 纤维 ${metrics.fiberIndex}%（硬度 ${metrics.hardness}），肉多菜少所以特别硬实。`,
    };
  }
  if (metrics.spiciness >= 65) {
    return {
      en: `Data: Spice ${metrics.spiciness}%, Hydration ${metrics.hydrationLevel}% — blazing heat sped up the exit!`,
      zh: `检测：辣度 ${metrics.spiciness}%、水分 ${metrics.hydrationLevel}%，火辣刺激直接拉快肠胃车速！`,
    };
  }
  if (metrics.oiliness >= 68) {
    return {
      en: `Data: Oil ${metrics.oiliness}%, Hardness ${metrics.hardness} — heavy grease turned it slippery and soft.`,
      zh: `检测：油脂 ${metrics.oiliness}%、硬度 ${metrics.hardness}，重油炸物让它变得油滑偏软。`,
    };
  }
  if (metrics.fiberIndex >= 80 && metrics.hydrationLevel >= 55) {
    return {
      en: `Data: Fiber ${metrics.fiberIndex}%, Water ${metrics.hydrationLevel}%, Hardness ${metrics.hardness} — leafy veg gave crisp structure!`,
      zh: `检测：纤维 ${metrics.fiberIndex}%、水分 ${metrics.hydrationLevel}%、硬度 ${metrics.hardness}，蔬菜给足了漂亮支撑！`,
    };
  }
  if (metrics.hydrationLevel < 35) {
    return {
      en: `Data: Water ${metrics.hydrationLevel}%, Hardness ${metrics.hardness} — low hydration baked it noticeably dry.`,
      zh: `检测：水分仅 ${metrics.hydrationLevel}%、硬度 ${metrics.hardness}，严重缺水让成品干硬费劲。`,
    };
  }
  return {
    en: `Data: Fiber ${metrics.fiberIndex}% • Protein ${metrics.proteinDensity}% • Water ${metrics.hydrationLevel}% • Hardness ${metrics.hardness}.`,
    zh: `检测：纤维 ${metrics.fiberIndex}%・蛋白 ${metrics.proteinDensity}%・水分 ${metrics.hydrationLevel}%・硬度 ${metrics.hardness}。`,
  };
}

export function resolveStoolArchetype({
  bristolType,
  colorVariant,
  healthScore,
  af1Triggered,
  hemorrhoidCount = 0,
  hemorrhoidTriggered = false,
  mealsSummary = [],
  metrics,
}: ResolveArchetypeInput): StoolArchetype {
  const hasRiskyStatus = mealsSummary.some(
    (m) => m.statusId === 'near_expiry' || m.statusId === 'overnight',
  );
  const hasCongee = mealsSummary.some((m) => m.foodId === 'free_plain_congee');

  if (
    bristolType === 4 &&
    healthScore >= 85 &&
    (colorVariant === 'brown' || colorVariant === 'green') &&
    !af1Triggered &&
    !hemorrhoidTriggered
  ) {
    return STOOL_ARCHETYPES.golden_imperial;
  }

  if (hemorrhoidCount >= 2 && bristolType >= 3 && bristolType <= 5) {
    return STOOL_ARCHETYPES.hemorrhoid_warrior;
  }

  if (bristolType <= 2 && (colorVariant === 'red' || hemorrhoidTriggered)) {
    return STOOL_ARCHETYPES.chili_boba;
  }

  if (
    bristolType >= 6 &&
    (hasRiskyStatus ||
      (af1Triggered &&
        colorVariant !== 'red' &&
        colorVariant !== 'yellow' &&
        colorVariant !== 'green' &&
        bristolType === 6))
  ) {
    return STOOL_ARCHETYPES.bargain_chaos;
  }

  if (bristolType >= 6 && colorVariant === 'yellow') {
    return STOOL_ARCHETYPES.grease_avalanche;
  }

  if (colorVariant === 'green' && (bristolType <= 2 || bristolType >= 6)) {
    return STOOL_ARCHETYPES.kangkong_tornado;
  }

  if (bristolType === 7 || (bristolType === 6 && af1Triggered && colorVariant === 'red')) {
    return STOOL_ARCHETYPES.sambal_tsunami;
  }

  if (colorVariant === 'red' && bristolType >= 3 && bristolType <= 6) {
    return STOOL_ARCHETYPES.cili_inferno;
  }

  if (
    metrics &&
    metrics.fiberIndex >= 85 &&
    metrics.hydrationLevel >= 60 &&
    bristolType >= 3 &&
    bristolType <= 5 &&
    !af1Triggered &&
    !hemorrhoidTriggered
  ) {
    return STOOL_ARCHETYPES.fiber_monument;
  }

  if (
    metrics &&
    metrics.proteinDensity >= 72 &&
    metrics.fiberIndex < 52 &&
    bristolType <= 3 &&
    !af1Triggered &&
    !hemorrhoidTriggered
  ) {
    return STOOL_ARCHETYPES.protein_brick;
  }

  if (colorVariant === 'pale') {
    return STOOL_ARCHETYPES.ghost_latte;
  }

  if (colorVariant === 'dark') {
    return STOOL_ARCHETYPES.midnight_jazz;
  }

  if (hasCongee && !af1Triggered && bristolType >= 2 && bristolType <= 5) {
    return STOOL_ARCHETYPES.congee_halo;
  }

  if (colorVariant === 'green') {
    return STOOL_ARCHETYPES.matcha_zen;
  }

  if (colorVariant === 'yellow' && bristolType >= 3 && bristolType <= 5) {
    return STOOL_ARCHETYPES.buttery_slip;
  }

  if (bristolType === 1) return STOOL_ARCHETYPES.boba_ammo;
  if (bristolType === 2) return STOOL_ARCHETYPES.dino_fossil;
  if (bristolType === 3) return STOOL_ARCHETYPES.desert_baguette;
  if (bristolType === 4) return STOOL_ARCHETYPES.velvet_classic;
  if (bristolType === 5) return STOOL_ARCHETYPES.mochi_squad;

  return bristolType >= 7 ? STOOL_ARCHETYPES.sambal_tsunami : STOOL_ARCHETYPES.bargain_chaos;
}

export function pickStoolCritique(
  archetypeId: StoolArchetypeId,
  seed: number,
  metrics?: StoolMetrics,
): StoolCritiqueEntry {
  const matches = STOOL_CRITIQUES.filter((entry) => entry.archetypeId === archetypeId);
  const pool = matches.length > 0 ? matches : STOOL_CRITIQUES;
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  const base = pool[idx];
  if (!metrics) return base;
  const diag = formatMetricDiagnosis(metrics);
  return {
    ...base,
    en: `${base.en} ${diag.en}`,
    zh: `${base.zh} ${diag.zh}`,
  };
}
