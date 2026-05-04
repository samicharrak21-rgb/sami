const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS } = require('../../utils/embeds');
const config = require('../../config');

const EMOJI_SETS = [
  { emojis: ['🍔', '🍟', '🍕', '🥤'], name: 'الوجبات السريعة' },
  { emojis: ['🚗', '🚕', '🚓', '🚑'], name: 'السيارات' },
  { emojis: ['🍎', '🍌', '🍇', '🍓'], name: 'الفواكه' },
  { emojis: ['⚽', '🏀', '🏈', '🎾'], name: 'الرياضة' },
  { emojis: ['🐱', '🐶', '🐭', '🐹'], name: 'الحيوانات الأليفة' },
  { emojis: ['🌍', '🌎', '🌏', '🌕'], name: 'الكواكب' }
];

module.exports = {
  aliases: ['ايموجي', 'تخمين_ايموجي', 'ترتيب_ايموجي', 'emoji'],
  data: new SlashCommandBuilder()
    .setName('emoji')
    .setDescription('🎮 ألعاب الإيموجي العصرية: تخمين وترتيب')
    .addStringOption(o => o.setName('mode').setDescription('نمط اللعبة').setRequired(true).addChoices(
      { name: '🧩 ترتيب الإيموجي', value: 'sort' },
      { name: '🧐 تخمين الإيموجي المختلف', value: 'guess' }
    )),
  async execute(interaction) {
    const mode = interaction.options?.getString('mode') || (interaction.customId?.includes('sort') ? 'sort' : 'guess');
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };

    // Anti-loophole: Lock bet if needed (Emoji is usually free or small fee)
    const fee = 50;
    if (u.balance < fee) return interaction.reply({ content: '❌ تحتاج إلى 50 جوهرة للمشاركة في هذه المسابقة.', ephemeral: true });
    
    u.balance -= fee;
    writeGuild(guildId, g);

    if (mode === 'sort') {
      await handleSortMode(interaction, u, g);
    } else {
      await handleGuessMode(interaction, u, g);
    }
  }
};

async function handleSortMode(interaction, u, g) {
  const set = EMOJI_SETS[Math.floor(Math.random() * EMOJI_SETS.length)];
  const original = [...set.emojis];
  const shuffled = [...original].sort(() => Math.random() - 0.5);
  
  if (JSON.stringify(original) === JSON.stringify(shuffled)) shuffled.reverse();

  const embed = new EmbedBuilder()
    .setColor(COLORS.phantom)
    .setTitle('🧩 تحدي الترتيب السريع')
    .setAuthor({ name: interaction.member?.displayName, iconURL: interaction.user.displayAvatarURL() })
    .setDescription(`قم بترتيب هذه الإيموجيات كما تظهر في قائمة **${set.name}**:\n\n# ${shuffled.join(' ')}\n\n*اكتب الترتيب الصحيح بدون مسافات!*`)
    .setImage('https://i.postimg.cc/mD8RzG1L/task.gif')
    .setFooter({ text: '⏳ لديك 15 ثانية فقط! | الجائزة: 500 💎' })
    .setTimestamp();

  const msg = interaction.isButton() 
    ? await interaction.update({ embeds: [embed], components: [], fetchReply: true })
    : await interaction.reply({ embeds: [embed], components: [], fetchReply: true });

  const filter = m => m.author.id === interaction.user.id;
  const collector = interaction.channel.createMessageCollector({ filter, time: 15000, max: 1 });

  collector.on('collect', async m => {
    const isCorrect = m.content.replace(/\s+/g, '') === original.join('');
    if (isCorrect) {
      const reward = 500;
      u.balance += reward;
      u.xp += 100;
      writeGuild(interaction.guild.id, g);

      const winEmbed = new EmbedBuilder()
        .setColor(COLORS.success)
        .setTitle('⚡ سرعة خارقة!')
        .setDescription(`كفو! الترتيب الصحيح هو: ${original.join(' ')}\n🎁 ربحت **${reward}** جواهر و **100** خبرة!`)
        .setImage('https://i.postimg.cc/J44F9YWS/gun.gif')
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} 💎` });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('emoji_sort_again').setLabel('تحدي آخر 🧩').setStyle(ButtonStyle.Success)
      );
      await interaction.editReply({ embeds: [winEmbed], components: [row] });
    } else {
      const failEmbed = new EmbedBuilder()
        .setColor(COLORS.error)
        .setTitle('❌ فشل التحدي!')
        .setDescription(`للأسف الترتيب الصحيح كان: ${original.join(' ')}\nحاول التركيز أكثر في المرة القادمة!`);
      
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('emoji_sort_again').setLabel('حاول مرة أخرى 🧩').setStyle(ButtonStyle.Secondary)
      );
      await interaction.editReply({ embeds: [failEmbed], components: [row] });
    }
    if (m.deletable) m.delete().catch(() => {});
  });
}

async function handleGuessMode(interaction, u, g) {
  const emojiTypes = [
    { base: '🍎', diff: '🍏' },
    { base: '🐱', diff: '🐱‍👤' },
    { base: '🌑', diff: '🌚' },
    { base: 'heart', items: ['❤️','🧡','💛','💚','💙','💜','🤎','🖤','🤍'], diff: null },
    { base: 'clock', items: ['🕐','🕑','🕒','🕓','🕔','🕕','🕖','🕗','🕘'], diff: null }
  ];
  
  const type = emojiTypes[Math.floor(Math.random() * emojiTypes.length)];
  let shuffled = [];
  let target = '';
  
  if (type.items) {
    target = type.items[Math.floor(Math.random() * type.items.length)];
    const base = type.items.find(i => i !== target);
    shuffled = Array(9).fill(base);
    const targetPos = Math.floor(Math.random() * 9);
    shuffled[targetPos] = target;
  } else {
    target = type.diff;
    shuffled = Array(9).fill(type.base);
    const targetPos = Math.floor(Math.random() * 9);
    shuffled[targetPos] = target;
  }
  
  const embed = new EmbedBuilder()
    .setColor(COLORS.cyan)
    .setTitle('🧐 تحدي الملاحظة السريعة')
    .setAuthor({ name: interaction.member?.displayName, iconURL: interaction.user.displayAvatarURL() })
    .setDescription(`أوجد الإيموجي المختلف واضغط على رقمه بسرعة!\n\n${shuffled.map((e, i) => `**[ ${i + 1} ]** ${e}`).join('  ')}`)
    .setImage('https://i.postimg.cc/mD8RzG1L/task.gif')
    .setFooter({ text: '⏳ لديك 10 ثوانٍ! | الجائزة: 300 💎' })
    .setTimestamp();

  const rows = [];
  let currentRow = new ActionRowBuilder();
  for (let i = 0; i < 9; i++) {
    if (i > 0 && i % 3 === 0) {
      rows.push(currentRow);
      currentRow = new ActionRowBuilder();
    }
    currentRow.addComponents(
      new ButtonBuilder()
        .setCustomId(`emoji_guess_${i}_${shuffled[i] === target}`)
        .setLabel(`${i + 1}`)
        .setStyle(ButtonStyle.Secondary)
    );
  }
  rows.push(currentRow);

  const msg = interaction.isButton() 
    ? await interaction.update({ embeds: [embed], components: rows, fetchReply: true })
    : await interaction.reply({ embeds: [embed], components: rows, fetchReply: true });

  const collector = msg.createMessageComponentCollector({ 
    componentType: ComponentType.Button, 
    time: 10000,
    filter: i => i.user.id === interaction.user.id 
  });

  collector.on('collect', async i => {
    const isCorrect = i.customId.endsWith('true');
    if (isCorrect) {
      const reward = 300;
      u.balance += reward;
      u.xp += 60;
      writeGuild(interaction.guild.id, g);

      const winEmbed = new EmbedBuilder()
        .setColor(COLORS.success)
        .setTitle('🎯 ملاحظة عبقرية!')
        .setDescription(`فعلاً! الإيموجي المختلف ${target} كان في الرقم **${parseInt(i.customId.split('_')[2]) + 1}**\n🎁 ربحت **${reward}** جواهر و **60** خبرة!`)
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} 💎` });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('emoji_guess_again').setLabel('تحدي آخر 🧐').setStyle(ButtonStyle.Success)
      );
      await i.update({ embeds: [winEmbed], components: [row] });
    } else {
      const failEmbed = new EmbedBuilder()
        .setColor(COLORS.error)
        .setTitle('❌ أخطأت الهدف!')
        .setDescription(`للأسف الإيموجي المختلف كان ${target} في موقع آخر.`);
      
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('emoji_guess_again').setLabel('حاول مرة أخرى 🧐').setStyle(ButtonStyle.Secondary)
      );
      await i.update({ embeds: [failEmbed], components: [row] });
    }
    collector.stop();
  });
}
