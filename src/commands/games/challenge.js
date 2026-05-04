const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  aliases: ['تحدي', 'تحدي_بوت', 'challenge'],
  data: new SlashCommandBuilder()
    .setName('challenge')
    .setDescription('⚔️ تحدي قتال ملحمي ضد لاعب آخر')
    .addUserOption(o => o.setName('opponent').setDescription('الشخص الذي تريد تحديه').setRequired(true))
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان (اختياري)').setMinValue(50)),

  async execute(interaction) {
    const opponent = interaction.options.getUser('opponent');
    const bet = interaction.options.getInteger('bet') || 0;
    const userId = interaction.user.id;
    const guildId = interaction.guild.id;

    if (opponent.id === userId) return interaction.reply({ content: '❌ لا يمكنك تحدي نفسك!', ephemeral: true });
    if (opponent.bot) return interaction.reply({ content: '❌ البوتات لا تقاتل!', ephemeral: true });

    const g = readGuild(guildId);
    const u1 = g.users[userId] || { balance: 0 };
    const u2 = g.users[opponent.id] || { balance: 0 };

    if (u1.balance < bet) return interaction.reply({ content: `❌ ليس لديك رصيد كافٍ للرهان (${bet}).`, ephemeral: true });
    if (u2.balance < bet) return interaction.reply({ content: `❌ الخصم ليس لديه رصيد كافٍ للرهان (${bet}).`, ephemeral: true });

    const embed = new EmbedBuilder()
      .setColor(COLORS.phantom)
      .setTitle('⚔️ طلب مبارزة ملحمية')
      .setDescription(`${interaction.member.displayName} يرمي قفاز التحدي أمام ${opponent}!\n\n**الرهان:** ${bet.toLocaleString()} ${config.CURRENCY || '💎'}\n\nهل تقبل المبارزة؟`)
      .setThumbnail('https://cdn-icons-png.flaticon.com/512/3408/3408545.png');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('challenge_accept').setLabel('أقبل المبارزة! 🛡️').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('challenge_decline').setLabel('انسحاب 🏳️').setStyle(ButtonStyle.Secondary)
    );

    const msg = await interaction.reply({ content: `${opponent}`, embeds: [embed], components: [row], fetchReply: true });

    const collector = msg.createMessageComponentCollector({ 
      filter: i => i.user.id === opponent.id, 
      time: 60000, 
      max: 1 
    });

    collector.on('collect', async i => {
      if (i.customId === 'challenge_decline') {
        return i.update({ content: '❌ تم رفض المبارزة.', embeds: [], components: [] });
      }

      await i.update({ content: '⚔️ بدأت المبارزة... طبول الحرب تقرع! 🥁', components: [] });

      // Simulate a multi-stage battle
      const stages = [
        'المبارزان يستلان سيوفهما... ⚔️',
        'تبادل الضربات العنيفة... 🛡️💥',
        'لحظة الحسم تقترب... ✨'
      ];

      let currentStage = 0;
      const battleInterval = setInterval(async () => {
        if (currentStage < stages.length) {
          const battleEmbed = new EmbedBuilder()
            .setColor(COLORS.primary)
            .setTitle('⚔️ ساحة المعركة')
            .setDescription(`${interaction.member.displayName} 🆚 ${opponent.displayName || opponent.username}\n\n**الحالة:** ${stages[currentStage]}`);
          
          await interaction.editReply({ embeds: [battleEmbed] }).catch(() => {});
          currentStage++;
        } else {
          clearInterval(battleInterval);
          
          const winner = Math.random() < 0.5 ? interaction.member : opponent;
          const winnerId = winner.id;
          const loserId = winnerId === userId ? opponent.id : userId;
          
          const finalG = readGuild(guildId);
          if (bet > 0) {
            finalG.users[winnerId].balance += bet;
            finalG.users[loserId].balance -= bet;
            writeGuild(guildId, finalG);
          }

          const resultEmbed = new EmbedBuilder()
            .setColor(COLORS.success)
            .setTitle('🏆 انتهاء المبارزة!')
            .setDescription(`المنتصر العظيم هو: **${winner.displayName || winner.username}**!\n\n${bet > 0 ? `💰 غنائم الحرب: **${bet.toLocaleString()}** جواهر!` : 'لقد كانت مبارزة للتاريخ!'}`)
            .setImage('https://i.postimg.cc/cLky0W3d/mor.gif');

          await interaction.editReply({ embeds: [resultEmbed] });
        }
      }, 2500);
    });
  }
};
