/* ============================================================================
 * EduHub LMS — Nông trại Từ vựng (Avatar-style)
 * Module: mock-data.js — Dữ liệu bài học TPRS mẫu, giống cây, cửa hàng & vật phẩm
 * ============================================================================ */
(function (global) {
  'use strict';

  const CROP_DEFS = {
    tomato:        { id: 'tomato',        name: 'Cà chua',          icon: '🍅', color: '#ef4444', leaf: '#22c55e', sellPrice: 20, lessonGroup: 'lesson_1' },
    strawberry:    { id: 'strawberry',    name: 'Dâu tây',          icon: '🍓', color: '#f43f5e', leaf: '#16a34a', sellPrice: 22, lessonGroup: 'lesson_1' },
    sunflower:     { id: 'sunflower',     name: 'Hướng dương',      icon: '🌻', color: '#f59e0b', leaf: '#22c55e', sellPrice: 28, lessonGroup: 'lesson_2' },
    magic_bean:    { id: 'magic_bean',    name: 'Đậu thần',         icon: '🍀', color: '#10b981', leaf: '#059669', sellPrice: 30, lessonGroup: 'lesson_2' },
    glow_mushroom: { id: 'glow_mushroom', name: 'Nấm phát sáng',    icon: '🍄', color: '#a855f7', leaf: '#c084fc', sellPrice: 38, lessonGroup: 'lesson_9' },
    space_cactus:  { id: 'space_cactus',  name: 'Xương rồng vũ trụ',icon: '🌵', color: '#06b6d4', leaf: '#0891b2', sellPrice: 40, lessonGroup: 'lesson_9' }
  };

  const ITEM_DEFS = {
    grass:     { id: 'grass',     name: 'Cỏ tươi',     icon: '🌿', sellPrice: 8,  category: 'crop' },
    tomato:    { id: 'tomato',    name: 'Cà chua',     icon: '🍅', sellPrice: 20, category: 'crop' },
    strawberry:{ id: 'strawberry',name: 'Dâu tây',     icon: '🍓', sellPrice: 22, category: 'crop' },
    sunflower: { id: 'sunflower', name: 'Hướng dương', icon: '🌻', sellPrice: 28, category: 'crop' },
    magic_bean:{ id: 'magic_bean',name: 'Đậu thần',    icon: '🍀', sellPrice: 30, category: 'crop' },
    glow_mushroom:{ id: 'glow_mushroom', name: 'Nấm phát sáng', icon: '🍄', sellPrice: 38, category: 'crop' },
    space_cactus:{ id: 'space_cactus', name: 'Xương rồng vũ trụ', icon: '🌵', sellPrice: 40, category: 'crop' },
    milk:      { id: 'milk',      name: 'Bình sữa',    icon: '🥛', sellPrice: 32, category: 'animal' },
    perch:     { id: 'perch',     name: 'Cá rô',       icon: '🐟', sellPrice: 25, category: 'fish' },
    carp:      { id: 'carp',      name: 'Cá chép',     icon: '🐟', sellPrice: 35, category: 'fish' },
    koi:       { id: 'koi',       name: 'Cá Koi',      icon: '🐠', sellPrice: 55, category: 'fish' },
    koi_gold:  { id: 'koi_gold',  name: 'Cá Koi vàng', icon: '🐠', sellPrice: 85, category: 'fish' },
    starfruit: { id: 'starfruit', name: 'Khế vàng',    icon: '⭐', sellPrice: 45, category: 'special' }
  };

  const FISH_DEFS = {
    perch:    { id: 'perch',    name: 'Cá Rô',       icon: '🐟', color: '#38bdf8', tail: '#bae6fd', sellPrice: 25, nextSpecies: 'carp' },
    carp:     { id: 'carp',     name: 'Cá Chép',     icon: '🐟', color: '#fb923c', tail: '#fed7aa', sellPrice: 35, nextSpecies: 'koi' },
    koi:      { id: 'koi',      name: 'Cá Koi',      icon: '🐠', color: '#f97316', tail: '#ffffff', sellPrice: 55, nextSpecies: 'koi_gold' },
    koi_gold: { id: 'koi_gold', name: 'Cá Koi Vàng', icon: '🐠', color: '#f59e0b', tail: '#fef08a', sellPrice: 85, nextSpecies: 'koi_gold' }
  };

  const COW_GRAMMAR_POOL = [
    {
      id: 'g_s_es_1',
      tag: 'Chia s/es (Hiện tại đơn)',
      prompt: 'Every morning, Kevin ___ out of the house with one shoe on.',
      buckets: ['rush', 'rushes', 'rushed'],
      correctIndex: 1,
      example: 'Every morning, Kevin rushes out of the house with one shoe on.',
      explainVi: 'Chủ ngữ số ít "Kevin" ở Hiện tại đơn ("Every morning") → động từ tận cùng -sh thêm -es thành "rushes".'
    },
    {
      id: 'g_past_1',
      tag: 'Quá khứ bất quy tắc',
      prompt: 'Yesterday, Kevin ___ up an excuse because he forgot his Science project.',
      buckets: ['make', 'makes', 'made'],
      correctIndex: 2,
      example: 'Yesterday, Kevin made up an excuse because he forgot his Science project.',
      explainVi: 'Có "Yesterday" → quá khứ bất quy tắc của "make" là "made" (không dùng maked).'
    },
    {
      id: 'g_past_2',
      tag: 'Quá khứ bất quy tắc',
      prompt: 'Last week, he played games too much and ___ behind in Math.',
      buckets: ['fall', 'fell', 'fallen'],
      correctIndex: 1,
      example: 'Last week, he played games too much and fell behind in Math.',
      explainVi: 'Quá khứ đơn của "fall" là "fell" ("fell behind" = đã tụt lại phía sau).'
    },
    {
      id: 'g_past_3',
      tag: 'Quá khứ bất quy tắc',
      prompt: 'Two days ago, Kevin ___ the rules by using his phone under the desk.',
      buckets: ['break', 'breaks', 'broke'],
      correctIndex: 2,
      example: 'Two days ago, Kevin broke the rules by using his phone under the desk.',
      explainVi: '"Two days ago" → quá khứ bất quy tắc của "break" là "broke".'
    },
    {
      id: 'g_future_1',
      tag: 'Tương lai đơn (will + V0)',
      prompt: 'Next Friday, our Science club ___ an experiment with solar panels.',
      buckets: ['conducts', 'conducted', 'will conduct'],
      correctIndex: 2,
      example: 'Next Friday, our Science club will conduct an experiment with solar panels.',
      explainVi: 'Có "Next Friday" → dùng Tương lai đơn "will + động từ nguyên mẫu (conduct)".'
    },
    {
      id: 'g_tag_1',
      tag: 'Câu hỏi đuôi (Tag Question)',
      prompt: 'Kevin handed in his homework on time, ___?',
      buckets: ["didn't he", "doesn't he", "isn't he"],
      correctIndex: 0,
      example: "Kevin handed in his homework on time, didn't he?",
      explainVi: 'Vế trước khẳng định ở Quá khứ đơn ("handed") → câu hỏi đuôi phủ định dùng "didn\'t he?".'
    },
    {
      id: 'g_tag_2',
      tag: 'Câu hỏi đuôi (Tag Question)',
      prompt: 'We will meet the deadline tomorrow, ___?',
      buckets: ["don't we", "won't we", "didn't we"],
      correctIndex: 1,
      example: "We will meet the deadline tomorrow, won't we?",
      explainVi: 'Vế trước dùng "will" → câu hỏi đuôi phủ định của "will" là "won\'t we?".'
    },
    {
      id: 'g_s_es_2',
      tag: 'Chia s/es (Hiện tại đơn)',
      prompt: 'My little sister always ___ an eye on our cat in the garden.',
      buckets: ['keep', 'keeps', 'kept'],
      correctIndex: 1,
      example: 'My little sister always keeps an eye on our cat in the garden.',
      explainVi: '"My little sister" (số ít) + "always" → thêm -s thành "keeps".'
    }
  ];

  const PIG_SPEAKING_PROMPTS = [
    {
      id: 'sp_1',
      title: 'Kể chuyện Buổi 1 (Morning)',
      text: 'Kevin rushes out of the house because he is in a hurry',
      vi: 'Kevin lao vội ra khỏi nhà vì cậu đang rất vội vàng.',
      tiles: ['Kevin', 'rushes', 'out', 'of', 'the', 'house', 'because', 'he', 'is', 'in', 'a', 'hurry'],
      icon: '🏃'
    },
    {
      id: 'sp_2',
      title: 'Kể chuyện Buổi 2 (All-nighter)',
      text: 'Kevin pulled an all-nighter to hand in homework',
      vi: 'Kevin đã thức trắng đêm để nộp bài tập về nhà.',
      tiles: ['Kevin', 'pulled', 'an', 'all-nighter', 'to', 'hand', 'in', 'homework'],
      icon: '🦉'
    },
    {
      id: 'sp_3',
      title: 'Kể chuyện Buổi 2 (Excuse)',
      text: 'He made up an excuse and got away with it',
      vi: 'Cậu ấy bịa ra một cái cớ và thoát tội trót lọt.',
      tiles: ['He', 'made', 'up', 'an', 'excuse', 'and', 'got', 'away', 'with', 'it'],
      icon: '😎'
    },
    {
      id: 'sp_4',
      title: 'Kể chuyện Buổi 9 (Lab)',
      text: 'We will conduct an experiment and meet a deadline',
      vi: 'Chúng ta sẽ làm thí nghiệm và hoàn thành đúng hạn.',
      tiles: ['We', 'will', 'conduct', 'an', 'experiment', 'and', 'meet', 'a', 'deadline'],
      icon: '🧪'
    }
  ];

  const SHOP_ITEMS = [
    // Nón & Khăn (80–120)
    { id: 'straw_hat',   slot: 'hat',    name: 'Nón rơm nông dân', price: 80,  icon: '👒', desc: 'Mát mẻ cả ngày chăm vườn' },
    { id: 'cap_blue',    slot: 'hat',    name: 'Mũ lưỡi trai xanh',price: 100, icon: '🧢', desc: 'Năng động như Kevin' },
    { id: 'bandana_red', slot: 'hat',    name: 'Khăn buộc đầu đỏ', price: 120, icon: '🎀', desc: 'Tinh thần bắt sâu 100%' },
    { id: 'wizard_hat',  slot: 'hat',    name: 'Mũ phù thủy từ vựng', price: 240, icon: '🎩', desc: 'Mũ hiếm mở từ Quạ hoặc Shop', rare: true },

    // Trang phục (160–250)
    { id: 'farmer_blue', slot: 'outfit', name: 'Yếm xanh cổ điển', price: 90,  icon: '👕', desc: 'Trang phục khởi đầu thân quen' },
    { id: 'hoodie_mint', slot: 'outfit', name: 'Hoodie bạc hà',    price: 200, icon: '🧥', desc: 'Ấm áp, trẻ trung chuẩn lớp 8' },
    { id: 'jacket_star', slot: 'outfit', name: 'Áo khoác Sao Vàng',price: 250, icon: '🦺', desc: 'Nổi bật khắp quảng trường' },

    // Kính / Phụ kiện (180–250)
    { id: 'none',        slot: 'acc',    name: 'Không đeo phụ kiện', price: 0, icon: '✨', desc: 'Gọn gàng tự nhiên' },
    { id: 'glasses_cool',slot: 'acc',    name: 'Kính râm sành điệu',price: 180, icon: '🕶️', desc: 'Đi hái khế cực ngầu' },
    { id: 'headphones',  slot: 'acc',    name: 'Tai nghe Listening',price: 220, icon: '🎧', desc: 'Nghe chuẩn từng cụm từ' },
    { id: 'scarf_gold',  slot: 'acc',    name: 'Khăn choàng Khế Vàng', price: 240, icon: '🧣', desc: 'Quà hiếm của Con Quạ', rare: true },

    // Trang trí vườn (150–300)
    { id: 'lanterns',    slot: 'decor',  name: 'Đèn lồng vườn cây',price: 180, icon: '🏮', desc: 'Thắp sáng lối đi quanh vườn' },
    { id: 'flower_arch', slot: 'decor',  name: 'Cổng hoa rực rỡ',  price: 260, icon: '🌸', desc: 'Cổng hoa xinh bên Cây Khế' },

    // Pet đi theo (450–600)
    { id: 'cat_orange',  slot: 'pet',    name: 'Mèo Cam lanh lợi', price: 450, icon: '🐱', desc: 'Chạy theo nhắc bắt sâu 🐛!' },
    { id: 'shiba_dog',   slot: 'pet',    name: 'Cún Shiba vui vẻ', price: 520, icon: '🐶', desc: 'Trung thành giữ vườn giúp bạn' },
    { id: 'mini_robot',  slot: 'pet',    name: 'Robot TPRS Mini',  price: 600, icon: '🤖', desc: 'Trợ lý AI siêu dễ thương' },

    // Bảo vệ Streak (100)
    { id: 'streak_freeze', slot: 'consumable', name: 'Ô dù bảo vệ Streak', price: 100, icon: '☂️', desc: 'Giữ nguyên chuỗi ngày học nếu lỡ quên 1 hôm' }
  ];

  const MOCK_LESSON_WORDS = [
    {
      id: 'l1_chunk_01',
      lessonId: 'lesson_1',
      lessonName: "Bài 1: Kevin's Crazy Morning",
      chunk: 'rush out of the house',
      meaningVi: 'lao vội ra khỏi nhà',
      icon: '🏃',
      crop: 'tomato',
      ipa: '/rʌʃ aʊt əv ðə haʊs/',
      example: 'Every morning, Kevin rushes out of the house with one shoe on.',
      tiles: ['rush', 'out', 'of', 'the', 'house'],
      forms: {
        base: 'rush out of the house',
        s_es: 'rushes out of the house',
        past: 'rushed out of the house',
        future: 'will rush out of the house'
      },
      cloze: {
        sentence: 'Kevin wakes up late, so he has to ___ without breakfast.',
        options: ['rush out of the house', 'hand in homework', 'keep an eye on', 'conduct an experiment'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Every weekday, Kevin ___ at 7:15 AM.',
        options: ['rush out of the house', 'rushes out of the house', 'rushed out of the house', 'rushing out of the house'],
        correctIndex: 1,
        explainVi: 'Chủ ngữ số ít "Kevin" + thì Hiện tại đơn ("Every weekday") → thêm -es thành "rushes".'
      }
    },
    {
      id: 'l1_chunk_02',
      lessonId: 'lesson_1',
      lessonName: "Bài 1: Kevin's Crazy Morning",
      chunk: 'be in a hurry',
      meaningVi: 'đang rất vội vàng',
      icon: '⏱️',
      crop: 'strawberry',
      ipa: '/biː ɪn ə ˈhɜːri/',
      example: 'Kevin is always in a hurry because he misses his alarm.',
      tiles: ['be', 'in', 'a', 'hurry'],
      forms: {
        base: 'be in a hurry',
        s_es: 'is in a hurry',
        past: 'was in a hurry',
        future: 'will be in a hurry'
      },
      cloze: {
        sentence: 'Sorry, I cannot chat now — I ___ to catch the bus!',
        options: ['am in a hurry', 'break the rules', 'fall behind', 'pull an all-nighter'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Yesterday morning, Kevin ___ because the school bus arrived early.',
        options: ['is in a hurry', 'are in a hurry', 'was in a hurry', 'be in a hurry'],
        correctIndex: 2,
        explainVi: 'Có "Yesterday morning" (quá khứ đơn) và chủ ngữ số ít "Kevin" → dùng "was in a hurry".'
      }
    },
    {
      id: 'l1_chunk_03',
      lessonId: 'lesson_1',
      lessonName: "Bài 1: Kevin's Crazy Morning",
      chunk: 'hand in homework',
      meaningVi: 'nộp bài tập về nhà',
      icon: '📝',
      crop: 'tomato',
      ipa: '/hænd ɪn ˈhəʊmwɜːk/',
      example: 'Students must hand in homework before the bell rings.',
      tiles: ['hand', 'in', 'homework'],
      forms: {
        base: 'hand in homework',
        s_es: 'hands in homework',
        past: 'handed in homework',
        future: 'will hand in homework'
      },
      cloze: {
        sentence: 'Don’t forget to ___ to Ms. Anna on Friday morning.',
        options: ['get into trouble', 'hand in homework', 'be in a hurry', 'make up an excuse'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'Last Friday, Minh ___ on time and got a sticker.',
        options: ['hand in homework', 'hands in homework', 'handed in homework', 'will hand in homework'],
        correctIndex: 2,
        explainVi: 'Có dấu hiệu quá khứ "Last Friday" → động từ có quy tắc "hand" thêm -ed thành "handed".'
      }
    },
    {
      id: 'l1_chunk_04',
      lessonId: 'lesson_1',
      lessonName: "Bài 1: Kevin's Crazy Morning",
      chunk: 'get into trouble',
      meaningVi: 'gặp rắc rối / bị phạt',
      icon: '🚨',
      crop: 'strawberry',
      ipa: '/ɡet ˈɪntuː ˈtrʌbl/',
      example: 'If Kevin uses his phone in class, he will get into trouble.',
      tiles: ['get', 'into', 'trouble'],
      forms: {
        base: 'get into trouble',
        s_es: 'gets into trouble',
        past: 'got into trouble',
        future: 'will get into trouble'
      },
      cloze: {
        sentence: 'You might ___ if you arrive late three times this week.',
        options: ['meet a deadline', 'get into trouble', 'keep an eye on', 'conduct an experiment'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'Kevin often ___ when he forgets his Science notebook.',
        options: ['get into trouble', 'gets into trouble', 'got into trouble', 'getting into trouble'],
        correctIndex: 1,
        explainVi: 'Trạng từ tần suất "often" + chủ ngữ "Kevin" → Hiện tại đơn chia "gets into trouble".'
      }
    },
    {
      id: 'l2_chunk_01',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'pull an all-nighter',
      meaningVi: 'thức trắng đêm học/làm bài',
      icon: '🦉',
      crop: 'sunflower',
      ipa: '/pʊl ən ˌɔːl ˈnaɪtə/',
      example: 'Kevin pulled an all-nighter to finish his volcano model.',
      tiles: ['pull', 'an', 'all-nighter'],
      forms: {
        base: 'pull an all-nighter',
        s_es: 'pulls an all-nighter',
        past: 'pulled an all-nighter',
        future: 'will pull an all-nighter'
      },
      cloze: {
        sentence: 'He drank two cups of cocoa and decided to ___ before the test.',
        options: ['pull an all-nighter', 'rush out of the house', 'get away with it', 'keep an eye on'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Last night, Kevin ___ so he felt super sleepy in class.',
        options: ['pull an all-nighter', 'pulls an all-nighter', 'pulled an all-nighter', 'will pull an all-nighter'],
        correctIndex: 2,
        explainVi: 'Có "Last night" → dùng Quá khứ đơn "pulled an all-nighter".'
      }
    },
    {
      id: 'l2_chunk_02',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'make up an excuse',
      meaningVi: 'bịa ra một cái cớ',
      icon: '💬',
      crop: 'magic_bean',
      ipa: '/meɪk ʌp ən ɪkˈskjuːs/',
      example: 'He tried to make up an excuse for being late to Science class.',
      tiles: ['make', 'up', 'an', 'excuse'],
      forms: {
        base: 'make up an excuse',
        s_es: 'makes up an excuse',
        past: 'made up an excuse',
        future: 'will make up an excuse'
      },
      cloze: {
        sentence: 'He tried to ___ for being late, saying his dog hid his shoes.',
        options: ['conduct an experiment', 'make up an excuse', 'meet a deadline', 'hand in homework'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'When the teacher asked for the report, Kevin quickly ___.',
        options: ['make up an excuse', 'makes up an excuse', 'made up an excuse', 'making up an excuse'],
        correctIndex: 2,
        explainVi: 'Vế trước ở quá khứ ("asked") → động từ bất quy tắc "make" chuyển thành "made up an excuse".'
      }
    },
    {
      id: 'l2_chunk_03',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'get away with it',
      meaningVi: 'thoát tội trót lọt',
      icon: '😎',
      crop: 'sunflower',
      ipa: '/ɡet əˈweɪ wɪð ɪt/',
      example: 'Kevin ate his sister’s cookie and somehow got away with it.',
      tiles: ['get', 'away', 'with', 'it'],
      forms: {
        base: 'get away with it',
        s_es: 'gets away with it',
        past: 'got away with it',
        future: 'will get away with it'
      },
      cloze: {
        sentence: 'The teacher smiled and didn’t punish him, so Kevin ___!',
        options: ['fell behind', 'got away with it', 'broke the rules', 'was in a hurry'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'Nobody noticed Kevin’s missing page, so he ___ yesterday.',
        options: ['get away with it', 'gets away with it', 'got away with it', 'will get away with it'],
        correctIndex: 2,
        explainVi: 'Có "yesterday" → quá khứ bất quy tắc của "get" là "got away with it".'
      }
    },
    {
      id: 'l2_chunk_04',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'break the rules',
      meaningVi: 'vi phạm nội quy',
      icon: '🚫',
      crop: 'magic_bean',
      ipa: '/breɪk ðə ruːlz/',
      example: 'Do not break the rules in the science lab.',
      tiles: ['break', 'the', 'rules'],
      forms: {
        base: 'break the rules',
        s_es: 'breaks the rules',
        past: 'broke the rules',
        future: 'will break the rules'
      },
      cloze: {
        sentence: 'Bringing snacks into the computer room will ___.',
        options: ['break the rules', 'meet a deadline', 'hand in homework', 'keep an eye on'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Two days ago, Kevin ___ by texting under his desk.',
        options: ['break the rules', 'breaks the rules', 'broke the rules', 'broken the rules'],
        correctIndex: 2,
        explainVi: '"Two days ago" → Quá khứ bất quy tắc của "break" là "broke the rules".'
      }
    },
    {
      id: 'l2_chunk_05',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'fall behind',
      meaningVi: 'bị tụt lại phía sau',
      icon: '📉',
      crop: 'sunflower',
      ipa: '/fɔːl bɪˈhaɪnd/',
      example: 'If you skip practice for a week, you will fall behind in class.',
      tiles: ['fall', 'behind'],
      forms: {
        base: 'fall behind',
        s_es: 'falls behind',
        past: 'fell behind',
        future: 'will fall behind'
      },
      cloze: {
        sentence: 'Kevin played games all week, so he started to ___ in Math.',
        options: ['fall behind', 'conduct an experiment', 'get away with it', 'be in a hurry'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Last month, Kevin was sick for a week and ___ in Science.',
        options: ['fall behind', 'falls behind', 'fell behind', 'will fall behind'],
        correctIndex: 2,
        explainVi: '"Last month" → quá khứ bất quy tắc của "fall" là "fell behind".'
      }
    },
    {
      id: 'l2_chunk_06',
      lessonId: 'lesson_2',
      lessonName: "Bài 2: Kevin's Science Project",
      chunk: 'conduct an experiment',
      meaningVi: 'tiến hành một thí nghiệm',
      icon: '🧪',
      crop: 'magic_bean',
      ipa: '/kənˈdʌkt ən ɪkˈsperɪmənt/',
      example: 'Tomorrow our team will conduct an experiment with baking soda.',
      tiles: ['conduct', 'an', 'experiment'],
      forms: {
        base: 'conduct an experiment',
        s_es: 'conducts an experiment',
        past: 'conducted an experiment',
        future: 'will conduct an experiment'
      },
      cloze: {
        sentence: 'Put on your safety goggles before we ___ in the lab.',
        options: ['make up an excuse', 'conduct an experiment', 'break the rules', 'rush out of the house'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'Next Monday, our class ___ about plant growth.',
        options: ['conducts an experiment', 'conducted an experiment', 'will conduct an experiment', 'conducting an experiment'],
        correctIndex: 2,
        explainVi: '"Next Monday" là tương lai → dùng "will conduct an experiment".'
      }
    },
    {
      id: 'l9_chunk_01',
      lessonId: 'lesson_9',
      lessonName: 'Bài 9: Future Science Club',
      chunk: 'keep an eye on',
      meaningVi: 'để mắt trông chừng',
      icon: '👀',
      crop: 'glow_mushroom',
      ipa: '/kiːp ən aɪ ɒn/',
      example: 'Please keep an eye on the bubbling beaker while I get a towel.',
      tiles: ['keep', 'an', 'eye', 'on'],
      forms: {
        base: 'keep an eye on',
        s_es: 'keeps an eye on',
        past: 'kept an eye on',
        future: 'will keep an eye on'
      },
      cloze: {
        sentence: 'Can you ___ my backpack while I buy some water?',
        options: ['keep an eye on', 'get into trouble', 'fall behind', 'pull an all-nighter'],
        correctIndex: 0
      },
      grammar: {
        sentence: 'Tomorrow, the robot ___ the greenhouse temperature for us.',
        options: ['keeps an eye on', 'kept an eye on', 'will keep an eye on', 'keeping an eye on'],
        correctIndex: 2,
        explainVi: 'Có "Tomorrow" → thì Tương lai đơn "will keep an eye on".'
      }
    },
    {
      id: 'l9_chunk_02',
      lessonId: 'lesson_9',
      lessonName: 'Bài 9: Future Science Club',
      chunk: 'meet a deadline',
      meaningVi: 'hoàn thành đúng hạn chót',
      icon: '🎯',
      crop: 'space_cactus',
      ipa: '/miːt ə ˈdedlaɪn/',
      example: 'With a good study plan, Minh always meets a deadline easily.',
      tiles: ['meet', 'a', 'deadline'],
      forms: {
        base: 'meet a deadline',
        s_es: 'meets a deadline',
        past: 'met a deadline',
        future: 'will meet a deadline'
      },
      cloze: {
        sentence: 'We finished our poster early so we could ___ without stress.',
        options: ['break the rules', 'meet a deadline', 'be in a hurry', 'make up an excuse'],
        correctIndex: 1
      },
      grammar: {
        sentence: 'If we start today, we ___ next Friday easily.',
        options: ['met a deadline', 'meets a deadline', 'will meet a deadline', 'meeting a deadline'],
        correctIndex: 2,
        explainVi: 'Câu điều kiện loại 1 ("If we start today...") → vế chính dùng "will meet a deadline".'
      }
    }
  ];

  global.EduHubFarmData = {
    CROP_DEFS,
    ITEM_DEFS,
    FISH_DEFS,
    SHOP_ITEMS,
    MOCK_LESSON_WORDS,
    COW_GRAMMAR_POOL,
    PIG_SPEAKING_PROMPTS
  };
})(window);
