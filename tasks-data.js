/**
 * تعريف المهام - كل مهمة تعطي XP وعملة عند إنجازها
 */

module.exports = {
  // المهام الدائمة (مرة واحدة فقط)
  ONETIME_TASKS: [
    { id: 'first_message', name: 'أول كلمة', desc: 'أرسل أول رسالة في الشات', requirement: { messages: 1 }, xp: 10, currency: 50 },
    { id: 'messages_5', name: 'نشط في الشات', desc: 'أرسل 5 رسائل', requirement: { messages: 5 }, xp: 25, currency: 100 },
    { id: 'messages_25', name: 'متحدث', desc: 'أرسل 25 رسالة', requirement: { messages: 25 }, xp: 50, currency: 200 },
    { id: 'messages_100', name: 'ثرثار', desc: 'أرسل 100 رسالة', requirement: { messages: 100 }, xp: 100, currency: 500 },
    { id: 'first_work', name: 'أول عمل', desc: 'استخدم /work مرة', requirement: { work_count: 1 }, xp: 20, currency: 80 },
    { id: 'work_5', name: 'موظف', desc: 'اعمل 5 مرات', requirement: { work_count: 5 }, xp: 60, currency: 250 },
    { id: 'first_daily', name: 'يومي مكافأة', desc: 'استلم المكافأة اليومية', requirement: { daily_count: 1 }, xp: 30, currency: 150 },
    { id: 'daily_7', name: 'ملتزم أسبوع', desc: 'استلم المكافأة 7 أيام', requirement: { daily_count: 7 }, xp: 150, currency: 700 },
    { id: 'first_slots', name: 'مقامر مبتدئ', desc: 'العب السلوتس مرة', requirement: { slots_count: 1 }, xp: 25, currency: 100 },
    { id: 'first_dungeon', name: 'محارب', desc: 'ادخل الدانجن مرة', requirement: { dungeon_count: 1 }, xp: 40, currency: 180 },
    { id: 'dungeon_5', name: 'صياد وحوش', desc: 'ادخل الدانجن 5 مرات', requirement: { dungeon_count: 5 }, xp: 100, currency: 450 },
    { id: 'first_farm', name: 'زارع', desc: 'ازرع في المزرعة', requirement: { farm_plant: 1 }, xp: 30, currency: 120 },
    { id: 'first_harvest', name: 'حصاد', desc: 'احصد من المزرعة', requirement: { farm_harvest: 1 }, xp: 35, currency: 140 },
    { id: 'first_pay', name: 'كريم', desc: 'حوّل عملة لشخص', requirement: { pay_count: 1 }, xp: 25, currency: 100 },
    { id: 'level_5', name: 'متعلم', desc: 'وصل للمستوى 5', requirement: { level: 5 }, xp: 50, currency: 200 },
    { id: 'level_10', name: 'محترف', desc: 'وصل للمستوى 10', requirement: { level: 10 }, xp: 150, currency: 600 },
    { id: 'level_20', name: 'خبير', desc: 'وصل للمستوى 20', requirement: { level: 20 }, xp: 300, currency: 1200 },
    { id: 'balance_5000', name: 'ثري', desc: 'اجمع 5000 عملة', requirement: { balance: 5000 }, xp: 80, currency: 300 },
    { id: 'balance_20000', name: 'أمير', desc: 'اجمع 20000 عملة', requirement: { balance: 20000 }, xp: 200, currency: 1000 }
  ],

  // المهام اليومية (تُعاد كل 24 ساعة)
  DAILY_TASKS: [
    { id: 'daily_chat', name: 'تحدث اليوم', desc: 'أرسل 3 رسائل اليوم', requirement: { messages_today: 3 }, xp: 15, currency: 60 },
    { id: 'daily_work', name: 'اعمل اليوم', desc: 'اعمل مرة واحدة اليوم', requirement: { work_today: 1 }, xp: 20, currency: 80 },
    { id: 'daily_daily', name: 'استلم اليومي', desc: 'استلم المكافأة اليومية', requirement: { daily_today: 1 }, xp: 25, currency: 100 },
    { id: 'daily_game', name: 'العب اليوم', desc: 'العب أي لعبة (سلوتس/دانجن/مزرعة)', requirement: { game_today: 1 }, xp: 20, currency: 90 }
  ]
};
