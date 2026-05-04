const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  aliases: ['خمن', 'تخمين', 'رقم', 'guess'],
  data: new SlashCommandBuilder()
    .setName('guess')
    .setDescription('🔢 تحدي التخمين: خمن رقماً من 1 إلى 100 خلال 5 محاولات'),
  async execute(interaction) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };

    const fee = 100;
    if (u.balance < fee) return interaction.reply({ content: `❌ تحتاج إلى **${fee}** جوهرة للمشاركة.`, ephemeral: true });
    
    u.balance -= fee;
    writeGuild(guildId, g);

    const secret = Math.floor(Math.random() * 100) + 1;
    let attempts = 5;
    let gameOver = false;

    const embed = createStyledEmbed(interaction, '🔢 خمن الرقم', COLORS.info)
      .setDescription(`خمن رقماً بين **1** و **100**.\nلديك **${attempts}** محاولات!`)
      .setImage('https://i.postimg.cc/mD8RzG1L/loading.gif');

    await interaction.reply({ embeds: [embed] });

    const filter = m => m.author.id === userId && !isNaN(m.content) && parseInt(m.content) >= 1 && parseInt(m.content) <= 100;
    const collector = interaction.channel.createMessageCollector({ filter, time: 60000, max: 5 });

    collector.on('collect', async m => {
      const guess = parseInt(m.content);
      attempts--;

      // Delete user message to keep chat clean (optional, but good for games)
      try { await m.delete(); } catch (e) {}

      if (guess === secret) {
        gameOver = true;
        collector.stop('win');
      } else if (attempts === 0) {
        collector.stop('out_of_attempts');
      } else {
        const hint = guess < secret ? '⬆️ فوق (أكبر)' : '⬇️ تحت (أصغر)';
        const hintEmbed = createStyledEmbed(interaction, '🔢 محاولة غير صحيحة', COLORS.warning)
          .setDescription(`الرقم **${guess}** غير صحيح.\n\nتلميح: **${hint}**\nالمحاولات المتبقية: **${attempts}**`)
          .setFooter({ text: 'اكتب رقمك القادم الآن' });
        
        await interaction.editReply({ embeds: [hintEmbed] });
      }
    });

    collector.on('end', async (collected, reason) => {
      const g_final = readGuild(guildId);
      const u_final = g_final.users[userId];
      let finalEmbed;

      if (reason === 'win') {
        const reward = 2000;
        u_final.balance += reward;
        u_final.xp += 100;
        
        finalEmbed = createStyledEmbed(interaction, '🎉 مبروك! فوز ساحق', COLORS.success)
          .setDescription(`أحسنت! الرقم السري كان بالفعل **${secret}**.\nلقد خمنت الرقم بنجاح!\n\n🎁 الجائزة: **${reward.toLocaleString()}** 💎`)
          .setImage('https://i.postimg.cc/mD8RzG1L/loading.gif');
      } else if (reason === 'out_of_attempts') {
        finalEmbed = createStyledEmbed(interaction, '💥 حظاً أوفر!', COLORS.error)
          .setDescription(`لقد استنفدت جميع محاولاتك. الرقم السري كان **${secret}**.\n\nلا تقلق، يمكنك المحاولة لاحقاً!`)
          .setImage('https://i.postimg.cc/7LpX1Z8N/gameover.gif');
      } else {
        finalEmbed = createStyledEmbed(interaction, '⏰ انتهى الوقت', COLORS.warning)
          .setDescription(`لقد تأخرت كثيراً في الرد. الرقم السري كان **${secret}**.`);
      }

      u_final.stats = u_final.stats || {};
      u_final.stats.guess_count = (u_final.stats.guess_count || 0) + 1;
      writeGuild(guildId, g_final);

      finalEmbed.setFooter({ text: `رصيدك الجديد: ${u_final.balance.toLocaleString()} 💎` });
      await interaction.editReply({ embeds: [finalEmbed] });
    });
  }
};
