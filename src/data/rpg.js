const RPG_CLASSES = {
  warrior: { name: 'فارس', emoji: '⚔️', bonus: { gold: 1.2, xp: 1.0, hp: 1.5, atk: 1.3 }, desc: 'قوة جسدية ودفاع عالي (+50% HP, +30% ATK)' },
  mage: { name: 'ساحر', emoji: '🔮', bonus: { gold: 1.0, xp: 1.3, hp: 0.8, atk: 2.0 }, desc: 'هجوم سحري فتاك مقابل صحة أقل (+100% ATK)' },
  hunter: { name: 'قناص', emoji: '🏹', bonus: { gold: 1.3, xp: 1.1, hp: 1.0, atk: 1.6 }, desc: 'رشاقة وسرعة في الهجوم (+60% ATK, +30% Gold)' },
  healer: { name: 'معالج', emoji: '✨', bonus: { gold: 1.0, xp: 1.5, hp: 1.2, heal: 2.0 }, desc: 'قوة شفاء هائلة (+100% Heal, +50% XP)' },
  assassin: { name: 'سفاح', emoji: '🗡️', bonus: { gold: 1.5, xp: 1.2, hp: 0.9, atk: 2.5 }, desc: 'ضرر حرج هائل وسرعة كسب مال (+150% ATK)' }
};

const RPG_RACES = {
  human: { 
    name: 'بشري', 
    emoji: '🧑', 
    bonus: { hp: 1.1, atk: 1.1, gold: 1.1 }, 
    desc: 'متوازن وطموح في كسب المال',
    skills: [
      { id: 'focus', name: 'التركيز الذهني', desc: 'زيادة الضرر القادم بنسبة 50%', type: 'buff', multiplier: 1.5, emoji: '🧘' }
    ]
  },
  elf: { 
    name: 'إلف', 
    emoji: '🧝', 
    bonus: { hp: 1.0, atk: 1.4, xp: 1.2 }, 
    desc: 'ذكاء حاد وسرعة تعلم',
    skills: [
      { id: 'wind_arrow', name: 'سهم الرياح', desc: 'ضربة سريعة تتجاهل 30% من دفاع الوحش', type: 'attack', multiplier: 1.8, emoji: '🏹' }
    ]
  },
  orc: { 
    name: 'أورك', 
    emoji: '💪', 
    bonus: { hp: 1.8, atk: 1.2, gold: 0.9 }, 
    desc: 'تحمل جبار وصحة عالية جداً',
    skills: [
      { id: 'berserk', name: 'الغضب العارم', desc: 'تضحية بـ 10% من الصحة مقابل ضربة مضاعفة', type: 'attack', multiplier: 2.5, selfDamage: 0.1, emoji: '💢' }
    ]
  },
  demon: { 
    name: 'شيطان', 
    emoji: '😈', 
    bonus: { hp: 0.9, atk: 1.8, xp: 1.1 }, 
    desc: 'قوة تدميرية مستمدة من الظلام',
    skills: [
      { id: 'soul_drain', name: 'امتصاص الأرواح', desc: 'سحب صحة من الوحش وتحويلها لك', type: 'lifesteal', multiplier: 1.5, heal: 0.2, emoji: '🩸' }
    ]
  },
  dwarf: { 
    name: 'قزم', 
    emoji: '🧔', 
    bonus: { hp: 1.4, atk: 1.3, gold: 1.5 }, 
    desc: 'خبير في المعادن والكنوز',
    skills: [
      { id: 'gold_strike', name: 'ضربة الثراء', desc: 'ضربة قوية تزيد من الذهب المكتسب عند الفوز', type: 'attack', multiplier: 1.4, goldBonus: 0.5, emoji: '💰' }
    ]
  }
};

const STAGES = [
  { id: 1, name: 'مغارة العناكب المظلمة', minLevel: 0, multiplier: 1.2, image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg' },
  { id: 2, name: 'كهف الغيلان الممسوسة', minLevel: 10, multiplier: 1.8, image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg' },
  { id: 3, name: 'وادي التنانين القديمة', minLevel: 25, multiplier: 3.0, image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg' },
  { id: 4, name: 'عرين الوحوش العملاقة', minLevel: 50, multiplier: 5.0, image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg' },
  { id: 5, name: 'بوابة الجحيم المستعر', minLevel: 80, multiplier: 8.5, image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg' },
  ...Array.from({ length: 45 }, (_, i) => {
    const stageId = i + 6;
    return {
      id: stageId,
      name: `المغارة الأسطورية ${stageId}`,
      minLevel: (i + 5) * 10,
      multiplier: 10 + (i * 2),
      image: 'https://image.tmdb.org/t/p/original/foLRVFCsbm8Y3cbanU1D1YOzrC6.jpg'
    };
  })
];

const MONSTER_IMAGES = [
  'https://media.craiyon.com/2025-10-03/2wo0CjN2TO6SYD1ia8GXeg.webp',
  'https://img.craftpix.net/2023/09/Top-Down-Pixel-Monster-Sprites-for-Tower-Defense.jpg',
  'https://img.craftpix.net/2025/01/Imp-Mobs-Pixel-Art-Character-Sprite-Pack.jpg',
  'https://img.craftpix.net/2025/02/Top-Down-Pixel-Skeletons-Character-Sprite-Pack4-720x480.webp',
  'https://img.craftpix.net/2025/02/Top-Down-Pixel-Skeletons-Character-Sprite-Pack.jpg',
  'https://img.craftpix.net/2023/08/Undead-Enemies-Pixel-Art-for-Tower-Defense.webp',
  'https://opengameart.org/sites/default/files/composite_preview.png',
  'https://img.craftpix.net/2022/08/Undead-Warriors-Pixel-Art-Asset-Pack2.webp',
  'https://img.craftpix.net/2022/09/Undead-Avatar-Icons-64x64-Pixel-Art1.webp',
  'https://img.itch.zone/aW1hZ2UvMTg4Mjc3Mi8xMTA2MjMxOC5wbmc=/original/RwsxOK.png',
  'https://img.itch.zone/aW1hZ2UvMTE5Mzg3OC85MDc0NTAyLnBuZw==/original/RBhfM6.png',
  'https://img.itch.zone/aW1nLzE1MjA3MDg5LmdpZg==/originalm/kSgtey.gif',
  'https://img.itch.zone/aW1hZ2UvMTE5Mzg3OC85MDc0NTA2LmpwZw==/original/uyUx93.jpg',
  'https://img.itch.zone/aW1hZ2UvMTY5MzM5My8xNTU1MDExMi5qcGVn/original/tJB47L.jpeg',
  'https://img.craftpix.net/2024/11/Golem-Pixel-Art-Top-Down-Sprite-Pack4-720x480.webp'
];

const BOSS_IMAGES = [
  'https://i.redd.it/n3rgndyp6g421.png',
  'https://www.shutterstock.com/shutterstock/photos/2140669287/display_1500/stock-vector-pixel-art-knight-and-fire-breathing-dragon-on-lava-dungeon-rpg-game-location-bit-adventure-2140669287.jpg',
  'https://darkrpgs.home.blog/wp-content/uploads/2023/08/frail1.png?w=1024',
  'https://img.itch.zone/aW1hZ2UvMjUyNTIwOS8xNTAxNzE2MC5qcGc=/original/8J1sul.jpg',
  'https://img.itch.zone/aW1hZ2UvMjUyNTIwOS8xNTAxNzE2MS5qcGc=/original/AEcKbU.jpg',
  'https://www.shutterstock.com/shutterstock/photos/2672196377/display_1500/stock-vector-a-pixel-art-depiction-of-an-bit-skeleton-king-boss-character-2672196377.jpg',
  'https://media.craiyon.com/2025-08-18/XexEJ56RSiS7vww_eAFOPA.webp',
  'https://p7.hiclipart.com/preview/544/972/858/darkest-dungeon-pixel-dungeon-pig-boss-dungeon-crawl-dark-souls.jpg',
  'https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/d8f9008f-6797-4e25-b678-bdcd8bc7b515/dcsb149-004180a9-f05f-43f7-997e-4ea1559b361a.png/v1/fill/w_1200,h_628,q_80,strp/undead_castle_battle___pixel_art_game_mockup_by_rgbfumes_dcsb149-fullview.jpg?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9NjI4IiwicGF0aCI6Ii9mL2Q4ZjkwMDhmLTY3OTctNGUyNS1iNjc4LWJkY2Q4YmM3YjUxNS9kY3NiMTQ5LTAwNDE4MGE5LWYwNWYtNDNmNy05OTdlLTRlYTE1NTliMzYxYS5wbmciLCJ3aWR0aCI6Ijw9MTIwMCJ9XV0sImF1ZCI6WyJ1cm46c2VydmljZTppbWFnZS5vcGVyYXRpb25zIl19.WPbPxLvYoGhEQKPotDZeQ9vw1MWPy1r5CYEaBFmm5hE',
  'https://external-preview.redd.it/i-made-a-boss-fight-for-my-monster-taming-metroidvania-rpg-v0-cml2ZGpxMmY2c3hlMZFzZcUsjDHE2FryJDw0h8tZYyTm1-T9q0WZxN2sK2al.png?format=pjpg&auto=webp&s=58dffa3903f1e52cb2f531aee6676deafddcaaf3',
  'https://i.redd.it/khisam3z1odf1.jpeg',
  'https://img.craftpix.net/2022/06/Undead-Characters-Full-Length-Pixel-Art.jpg',
  'https://litrpgreads.com/wp-content/uploads/2018/10/slimedungeongamelitrpg.jpg',
  'https://img.itch.zone/aW1hZ2UvMzIzNjA5OC8xOTU5NTY4MC5wbmc=/original/ECi82m.png'
];

const ENEMIES = [
  // Stage 1: مغارة العناكب
  { 
    name: 'ناثر الأشواك الملعون', 
    emoji: '🌵', 
    hp: 55, 
    atk: 25, 
    stage: 1, 
    image: MONSTER_IMAGES[0],
    moves: [
      { name: 'إطلاق الأشواك', damage: 1.2, log: '🌵 أطلق الناثر وابلًا من الأشواك المسمومة!' },
      { name: 'الالتفاف الشائك', damage: 1.5, log: '🩸 التفت الأشواك حول جسدك مسببة نزيفاً!' }
    ]
  },
  { 
    name: 'الناهش الملون', 
    emoji: '🦎', 
    hp: 65, 
    atk: 20, 
    stage: 1, 
    image: MONSTER_IMAGES[1],
    moves: [
      { name: 'النهشة السريعة', damage: 1.3, log: '🦎 هجم الناهش بسرعة البرق ونهش درعك!' }
    ]
  },
  { 
    name: 'متربص الظلال', 
    emoji: '👥', 
    hp: 50, 
    atk: 28, 
    stage: 1, 
    image: MONSTER_IMAGES[2],
    moves: [
      { name: 'ضربة من الخلف', damage: 1.6, log: '🌑 ظهر المتربص من خلفك ووجه ضربة غادرة!' }
    ]
  },
  { 
    name: 'وحش الأعماق الغامض', 
    emoji: '👾', 
    hp: 60, 
    atk: 22, 
    stage: 1, 
    image: MONSTER_IMAGES[3],
    moves: [
      { name: 'النبضة الكهربائية', damage: 1.4, log: '⚡ أطلق الوحش نبضة كهربائية شلت حركتك!' }
    ]
  },
  // Stage 2: كهف الغيلان
  { 
    name: 'الغول المتربص', 
    emoji: '👹', 
    hp: 120, 
    atk: 35, 
    stage: 2, 
    image: MONSTER_IMAGES[4],
    moves: [
      { name: 'ضربة الظلال', damage: 1.4, log: '🌑 ضربك الغول بقوة الظلام المستعرة!' }
    ]
  },
  { 
    name: 'الناهش العملاق', 
    emoji: '🧟', 
    hp: 150, 
    atk: 30, 
    stage: 2, 
    image: MONSTER_IMAGES[5] 
  },

  // Stage 3: وادي التنانين
  { 
    name: 'تنين النار القديم', 
    emoji: '🐉', 
    hp: 500, 
    atk: 120, 
    stage: 3, 
    image: MONSTER_IMAGES[6],
    moves: [
      { name: 'أنفاس التنين', damage: 1.8, log: '🔥 أطلق التنين أنفاساً نارية حرقت كل شيء!' }
    ]
  },
  { 
    name: 'حارس العرين', 
    emoji: '🗡️', 
    hp: 400, 
    atk: 150, 
    stage: 3, 
    image: MONSTER_IMAGES[7] 
  },

  // Stage 4: عرين الوحوش العملاقة
  { 
    name: 'وحش القرون الهائل', 
    emoji: '🐃', 
    hp: 1500, 
    atk: 350, 
    stage: 4, 
    image: MONSTER_IMAGES[8],
    moves: [
      { name: 'النطحة المدمرة', damage: 2.0, log: '🐃 نطحك الوحش بقرونه الذهبية!' }
    ]
  },
  { 
    name: 'المدمر العظيم', 
    emoji: '🌋', 
    hp: 2000, 
    atk: 280, 
    stage: 4, 
    image: MONSTER_IMAGES[9] 
  },

  // Stage 5: بوابة الجحيم
  { 
    name: 'كيان الظلام المستعر', 
    emoji: '🌑', 
    hp: 5000, 
    atk: 850, 
    stage: 5, 
    image: MONSTER_IMAGES[10],
    moves: [
      { name: 'انفجار الظلام', damage: 2.5, log: '🌑 أطلق الكيان انفجاراً من الطاقة السوداء!' }
    ]
  },
  { 
    name: 'شيطان الفراغ', 
    emoji: '🔥', 
    hp: 4500, 
    atk: 1000, 
    stage: 5, 
    image: MONSTER_IMAGES[11] 
  },

  // Stage 6-50 (Generated)
  ...Array.from({ length: 44 }, (_, i) => {
    const stageId = i + 6;
    return {
      name: `وحش النخبة ${stageId}`,
      emoji: '👾',
      hp: 8000 + (i * 2000),
      atk: 1500 + (i * 500),
      stage: stageId,
      image: MONSTER_IMAGES[i % MONSTER_IMAGES.length]
    };
  })
];

const BOSSES = [
  { 
    name: '👑 ملكة العناكب الأرملة', 
    emoji: '🕷️',
    hp: 1500, 
    atk: 150, 
    stage: 1, 
    image: BOSS_IMAGES[0],
    description: 'تحكم مغارة العناكب وتنسج خيوط الموت لكل مغامر',
    reward: { min: 1000, max: 2000 },
    moves: [
      { name: 'شبكة الموت', damage: 1.5, log: '🕸️ غطتك الملكة بخيوطها اللزجة!' }
    ]
  },
  { 
    name: '👑 غول الأعماق العظيم', 
    emoji: '👹',
    hp: 4000, 
    atk: 350, 
    stage: 2, 
    image: BOSS_IMAGES[1],
    description: 'أقوى غيلان الكهوف، ضربته كفيلة بتحطيم الجبال',
    reward: { min: 3000, max: 5000 },
    moves: [
      { name: 'الزلزال الأرضي', damage: 1.8, log: '🌋 ضرب الغول الأرض بقوة مما تسبب في زلزال!' }
    ]
  },
  { 
    name: '👑 التنين الأحمر الأزلي', 
    emoji: '🐉',
    hp: 12000, 
    atk: 950, 
    stage: 3, 
    image: BOSS_IMAGES[2],
    description: 'سيد وادي التنانين، أنفاسه تحرق الأرواح قبل الأجساد',
    reward: { min: 8000, max: 15000 },
    moves: [
      { name: 'الجحيم المستعر', damage: 2.2, log: '🔥 أطلق التنين جحيماً من النيران الأزلية!' }
    ]
  },
  { 
    name: '👑 عملاق القرون المحطم', 
    emoji: '🐃',
    hp: 35000, 
    atk: 2500, 
    stage: 4, 
    image: BOSS_IMAGES[3],
    description: 'وحش قديم استيقظ من سباته ليدمر كل من يقف في طريقه',
    reward: { min: 20000, max: 40000 },
    moves: [
      { name: 'الاندفاع العظيم', damage: 2.5, log: '💨 اندفع العملاق نحوك بسرعة البرق!' }
    ]
  },
  { 
    name: '👑 لورد الجحيم المطلق', 
    emoji: '🔥',
    hp: 100000, 
    atk: 7500, 
    stage: 5, 
    image: BOSS_IMAGES[4],
    description: 'حاكم بوابة الجحيم، الكيان الذي تخشاه حتى الشياطين',
    reward: { min: 50000, max: 100000 },
    moves: [
      { name: 'لعنة الفراغ', damage: 3.0, log: '💀 ألقى لورد الجحيم لعنة الفراغ على الفريق!' }
    ]
  },
  ...Array.from({ length: 45 }, (_, i) => {
    const stageId = i + 6;
    return {
      name: `زعيم المرحلة ${stageId}`,
      emoji: '👑',
      hp: 200000 + (i * 100000),
      atk: 15000 + (i * 5000),
      stage: stageId,
      image: BOSS_IMAGES[i % BOSS_IMAGES.length],
      description: `الزعيم النهائي للمرحلة ${stageId}`,
      reward: { min: 100000 * (i + 1), max: 200000 * (i + 1) }
    };
  })
];

const UPGRADES = {
  hp: { name: 'ترقية الصحة القصوى', emoji: '❤️', basePrice: 1000, increment: 500, benefit: 100 },
  atk: { name: 'ترقية قوة الهجوم', emoji: '⚔️', basePrice: 1000, increment: 500, benefit: 15 }
};

const SHOP_ITEMS = {
  weapons: [
    { id: 'iron_sword', name: 'سيف حديدي', price: 500, atk: 15, emoji: '⚔️' },
    { id: 'magic_staff', name: 'عصا سحرية', price: 1500, atk: 40, emoji: '🪄' },
    { id: 'bow_of_light', name: 'قوس النور', price: 3500, atk: 85, emoji: '🏹' },
    { id: 'dragon_slayer', name: 'قاتل التنانين', price: 10000, atk: 200, emoji: '🗡️' },
    { id: 'shadow_dagger', name: 'خنجر الظلال', price: 7000, atk: 130, emoji: '🗡️' },
    { id: 'volcanic_blade', name: 'نصل بركاني', price: 18000, atk: 280, emoji: '🔥' },
    { id: 'frost_greatsword', name: 'سيف جليدي عظيم', price: 25000, atk: 360, emoji: '❄️' },
    { id: 'celestial_spear', name: 'رمح سماوي', price: 40000, atk: 520, emoji: '🌟' }
  ],
  armor: [
    { id: 'leather_armor', name: 'درع جلدي', price: 400, hp: 50, emoji: '🛡️' },
    { id: 'steel_plate', name: 'درع فولاذي', price: 2000, hp: 250, emoji: '🥋' },
    { id: 'mythril_mail', name: 'قميص الميثريل', price: 6000, hp: 800, emoji: '💎' },
    { id: 'holy_armor', name: 'درع مقدس', price: 15000, hp: 2500, emoji: '✨' },
    { id: 'obsidian_shield', name: 'درع السبج', price: 22000, hp: 3800, emoji: '🛡️' },
    { id: 'frozen_plate', name: 'درع متجمد', price: 30000, hp: 5200, emoji: '❄️' },
    { id: 'phoenix_guard', name: 'حارس العنقاء', price: 45000, hp: 8000, emoji: '🔥' }
  ],
  potions: [
    { id: 'hp_potion', name: 'جرعة صحة صغرى', price: 100, heal: 100, emoji: '🧪' },
    { id: 'mega_potion', name: 'جرعة صحة كبرى', price: 400, heal: 500, emoji: '⚗️' },
    { id: 'full_restore', name: 'إعادة إحياء كاملة', price: 1500, heal: 5000, emoji: '🌟' },
    { id: 'elixir_of_power', name: 'إكسير القوة', price: 2000, heal: 0, emoji: '💥', atkBoost: 0.25 },
    { id: 'elixir_of_resolve', name: 'إكسير الصمود', price: 2500, heal: 0, emoji: '🛡️', reduceNext: 0.5 }
  ],
  skills: [
    { id: 'fireball', name: 'كرة النار', price: 2000, desc: 'ضرر سحري قوي (2.2x)', multiplier: 2.2, type: 'attack', emoji: '🔥' },
    { id: 'shield_wall', name: 'جدار الدروع', price: 2500, desc: 'تقليل الضرر القادم بنسبة 50% للدور القادم', type: 'buff', multiplier: 1.0, reduction: 0.5, emoji: '🛡️' },
    { id: 'divine_heal', name: 'الشفاء المقدس', price: 3000, desc: 'شفاء 40% من صحتك القصوى', type: 'heal', multiplier: 0, percentage: 0.4, emoji: '🕊️' },
    { id: 'ice_spike', name: 'شوكة الجليد', price: 3500, desc: 'ضرر جليدي متوسط (1.6x) مع إبطاء العدو', multiplier: 1.6, type: 'attack', emoji: '❄️' },
    { id: 'lava_burst', name: 'انفجار الحمم', price: 5000, desc: 'ضرر ناري قوي (2.8x)', multiplier: 2.8, type: 'attack', emoji: '🌋' },
    { id: 'shadow_step', name: 'خطوة الظل', price: 4200, desc: 'تجنب الهجمة القادمة بالكامل', type: 'buff', multiplier: 1.0, reduction: 1.0, emoji: '🌑' },
    { id: 'holy_smite', name: 'الضربة المقدسة', price: 6500, desc: 'ضرر مقدس شديد (3.2x)', multiplier: 3.2, type: 'attack', emoji: '✨' }
  ]
};

const RAIDS = [
  { 
    id: 1, 
    name: 'الصحراء القاحلة', 
    minLevel: 10, 
    image: 'https://img.itch.zone/aW1hZ2UvMTg4Mjc3Mi8xMTA2MjMxOC5wbmc=/original/RwsxOK.png',
    enemies: [
      { 
        name: 'العقرب العملاق', 
        hp: 500, 
        atk: 80, 
        image: 'https://img.itch.zone/aW1hZ2UvMTE5Mzg3OC85MDc0NTA2LmpwZw==/original/uyUx93.jpg',
        drops: { gold: [200, 400], xp: [100, 200] }
      },
      { 
        name: 'المومياء الثائرة', 
        hp: 650, 
        atk: 95, 
        image: 'https://img.craftpix.net/2023/08/Undead-Enemies-Pixel-Art-for-Tower-Defense.webp',
        drops: { gold: [300, 500], xp: [150, 250] }
      }
    ],
    boss: {
      name: '👑 ملك الرمال الملعون',
      hp: 3000,
      atk: 250,
      image: 'https://www.shutterstock.com/shutterstock/photos/2672196377/display_1500/stock-vector-a-pixel-art-depiction-of-an-bit-skeleton-king-boss-character-2672196377.jpg',
      reward: { gold: [1000, 2000], xp: [500, 1000] }
    }
  },
  { 
    id: 2, 
    name: 'الغابة المسحورة', 
    minLevel: 30, 
    image: 'https://img.itch.zone/aW1hZ2UvMTU4MjMwMi8xMDczNTAzNC5wbmc=/original/HAi%2Fzz.png',
    enemies: [
      { 
        name: 'الذئب المتحول', 
        hp: 1500, 
        atk: 220, 
        image: 'https://img.craftpix.net/2023/09/Top-Down-Pixel-Monster-Sprites-for-Tower-Defense.jpg',
        drops: { gold: [600, 1000], xp: [400, 600] }
      },
      { 
        name: 'الغول الحجري', 
        hp: 2000, 
        atk: 180, 
        image: 'https://img.craftpix.net/2024/11/Golem-Pixel-Art-Top-Down-Sprite-Pack4-720x480.webp',
        drops: { gold: [800, 1200], xp: [500, 800] }
      }
    ],
    boss: {
      name: '👑 حارس الغابة العظيم',
      hp: 8000,
      atk: 600,
      image: 'https://www.shutterstock.com/shutterstock/photos/2140669287/display_1500/stock-vector-pixel-art-knight-and-fire-breathing-dragon-on-lava-dungeon-rpg-game-location-bit-adventure-2140669287.jpg',
      reward: { gold: [3000, 6000], xp: [2000, 4000] }
    }
  },
  {
    id: 'volcano_abyss',
    name: '🌋 فوهة البركان المستعر',
    description: 'الأرض تغلي، والوحوش هنا مصنوعة من نار وحمم، لا ينجو هنا إلا الأقوياء فقط.',
    image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-0.png',
    minLevel: 40,
    difficulty: 'صعب',
    monsters: [
      { 
        name: 'وحش الحمم الهائج', 
        emoji: '🔥', 
        hp: 3000, 
        atk: 550, 
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-0.png',
        moves: [{ name: 'اللمسة الحارقة', damage: 1.5, log: '🔥 أحرقك الوحش بلمسة من حممه السائلة!' }]
      },
      { 
        name: 'تنين النار اليافع', 
        emoji: '🐉', 
        hp: 4500, 
        atk: 500, 
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-0.png',
        moves: [{ name: 'نفثة اللهب', damage: 1.8, log: '🔥 أطلق التنين نفثة لهب أذابت الدروع!' }]
      },
      {
        name: 'شيطان الصخور النارية',
        emoji: '👿',
        hp: 4000,
        atk: 600,
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-0.png',
        moves: [{ name: 'انفجار الصهارة', damage: 2.0, log: '💥 تسبب الشيطان في انفجار صهارة تحت قدميك!' }]
      }
    ],
    boss: {
      name: '👑 تنين الحمم الأزلي',
      emoji: '🌋',
      hp: 50000,
      atk: 2500,
      image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-0.png',
      moves: [
        { name: 'انفجار البركان الشامل', damage: 2.5, log: '💥 أطلق التنين انفجاراً بركانياً مدمراً هز أركان المكان!' },
        { name: 'الجحيم المطلق', damage: 3.0, log: '🔥 حول التنين الساحة إلى جحيم من النيران التي لا تنطفئ!' }
      ]
    }
  },
  {
    id: 'frozen_citadel',
    name: '❄️ قلعة الجليد الأبدية',
    description: 'برد قارس يجمد الأنفاس، وحراس من الجليد الصلب لا يعرفون الرحمة أو التعب.',
    image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-3.png',
    minLevel: 75,
    difficulty: 'خبير',
    monsters: [
      { 
        name: 'فارس الجليد الملعون', 
        emoji: '🛡️', 
        hp: 12000, 
        atk: 1800, 
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-3.png',
        moves: [{ name: 'الضربة المتجمدة', damage: 1.4, log: '❄️ ضربك الفارس بسيفه الجليدي مما جمد أطرافك!' }]
      },
      { 
        name: 'عملاق الثلج المحطم', 
        emoji: '❄️', 
        hp: 18000, 
        atk: 1500, 
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-3.png',
        moves: [{ name: 'السحق الجليدي', damage: 1.7, log: '🌨️ سحقك العملاق بضربة من قبضة جليدية ضخمة!' }]
      },
      {
        name: 'طيف الصقيع',
        emoji: '👻',
        hp: 10000,
        atk: 2200,
        image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-3.png',
        moves: [{ name: 'امتصاص الحرارة', damage: 1.5, log: '🥶 سحب الطيف كل الحرارة من جسدك وتركه متيبساً!' }]
      }
    ],
    boss: {
      name: '👑 ملك الجليد المطلق',
      emoji: '👑',
      hp: 150000,
      atk: 8500,
      image: 'https://mint-trae.s3.us-east-1.amazonaws.com/1740576307374-3.png',
      moves: [
        { name: 'عاصفة الصقيع القاتلة', damage: 3.0, log: '🥶 جمد الملك الجميع بعاصفة صقيع قاتلة لا تبقي ولا تذر!' },
        { name: 'سجن الجليد الأبدي', damage: 2.5, log: '🧊 حبس الملك الفريق في سجون جليدية تستنزف حياتهم!' }
      ]
    }
  }
];

const MONSTER_SOURCES = [
  'https://i.postimg.cc/8PzXKmzZ/monster-1.png',
  'https://i.postimg.cc/XvzXKmz/monster-2.png',
  'https://i.postimg.cc/YvzXKmz/monster-3.png',
  'https://i.postimg.cc/ZvzXKmz/monster-4.png',
  'https://i.postimg.cc/PfXmZzXm/monster-5.png',
  'https://i.postimg.cc/mD8RzG1L/monster-6.png',
  'https://i.postimg.cc/B6rRHdCm/nathr-alashwak.png',
  'https://i.postimg.cc/d0mFsQmk/alnahsh-alml-wn.png',
  'https://i.postimg.cc/2STpM9zV/mtrbs-alzlal.png',
  'https://i.postimg.cc/d1ndBX7B/download.gif',
  'https://i.postimg.cc/8PzXKmzZ/spider.png',
  'https://i.postimg.cc/0jXmZzXm/dragon.png',
  'https://i.postimg.cc/PfXmZzXm/minotaur.png',
  'https://i.postimg.cc/PfXmZzXm/demon.png',
  'https://i.postimg.cc/PfXmZzXm/ogre.png'
];

// Enriching STAGES with more variety
STAGES.forEach((s, i) => {
  if (i > 4) {
    const stageImages = [
      'https://i.postimg.cc/B6rRHdCm/nathr-alashwak.png',
      'https://i.postimg.cc/d0mFsQmk/alnahsh-alml-wn.png',
      'https://i.postimg.cc/2STpM9zV/mtrbs-alzlal.png',
      'https://i.postimg.cc/8PzXKmzZ/spider.png'
    ];
    s.image = stageImages[i % stageImages.length];
  }
});

// Adding more ENEMIES for better variety
const EXTRA_ENEMIES = [
  { name: 'ذئب البراري المسعور', emoji: '🐺', hp: 80, atk: 35, stage: 1, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'هيكل عظمي محارب', emoji: '💀', hp: 120, atk: 45, stage: 2, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'غول الصخور المتحرك', emoji: '🪨', hp: 450, atk: 90, stage: 3, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'شبح القصر المهجور', emoji: '👻', hp: 350, atk: 130, stage: 3, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'تنين الجليد الصغير', emoji: '❄️', hp: 120, atk: 25, stage: 4, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'فارس الظلام الملعون', emoji: '🛡️', hp: 300, atk: 60, stage: 5, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'غول الحمم الثائر', emoji: '🔥', hp: 450, atk: 85, stage: 5, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'العنكبوت المدرع', emoji: '🕷️', hp: 110, atk: 40, stage: 1, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'خفاش الدم العملاق', emoji: '🦇', hp: 95, atk: 30, stage: 1, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'محارب الأورك المنفي', emoji: '🧌', hp: 350, atk: 75, stage: 2, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'غول المستنقع اللزج', emoji: '🧟', hp: 280, atk: 60, stage: 2, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'عملاق الثلج الغاضب', emoji: '❄️', hp: 500, atk: 120, stage: 4, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'روح الظلام الهائمة', emoji: '👻', hp: 150, atk: 45, stage: 3, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'مدمر العوالم', emoji: '🌑', hp: 2000, atk: 350, stage: 5, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'ملك العظام', emoji: '💀', hp: 800, atk: 180, stage: 4, image: 'https://i.postimg.cc/mD8RzG1L/monster.gif' }
];

// Massively generate ENEMIES for infinite variety
const MONSTER_ADJECTIVES = ['العملاق', 'المقدس', 'المظلم', 'المتمرد', 'المسكون', 'الأسطوري', 'المجنون', 'المنفي', 'المفترس', 'العتيق'];
const MONSTER_TYPES = [
  { name: 'ذئب', emoji: '🐺', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'غول', emoji: '👹', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'تنين', emoji: '🐉', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'هيكل عظمي', emoji: '💀', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'شبح', emoji: '👻', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'عنكبوت', emoji: '🕷️', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'خفاش', emoji: '🦇', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'أورك', emoji: '🧌', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'فارس ميت', emoji: '⚔️', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' },
  { name: 'وحش صخري', emoji: '🪨', img: 'https://i.postimg.cc/mD8RzG1L/monster.gif' }
];

for (let s = 1; s <= 50; s++) {
  for (let i = 0; i < 10; i++) {
    const type = MONSTER_TYPES[Math.floor(Math.random() * MONSTER_TYPES.length)];
    const adj = MONSTER_ADJECTIVES[Math.floor(Math.random() * MONSTER_ADJECTIVES.length)];
    EXTRA_ENEMIES.push({
      name: `${type.name} ${adj}`,
      emoji: type.emoji,
      hp: Math.floor(50 * s * (1 + Math.random())),
      atk: Math.floor(15 * s * (1 + Math.random())),
      stage: s,
      image: type.img
    });
  }
}

ENEMIES.push(...EXTRA_ENEMIES);

module.exports = { RPG_CLASSES, RPG_RACES, STAGES, ENEMIES, BOSSES, SHOP_ITEMS, UPGRADES, RAIDS, MONSTER_SOURCES };
