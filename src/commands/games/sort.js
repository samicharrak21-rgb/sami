const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS } = require('../../utils/embeds');
const config = require('../../config');

function shuffledWord() {
  const words = ['DRAGON','FOREST','VOLCANO','EMPIRE','SWORD','SHIELD','POTION'];
  const w = words[Math.floor(Math.random() * words.length)];
  return { original: w, scrambled: w.split('').sort(() => Math.random() - 0.5).join('') };
}

module.exports = {
  aliases: ['ترتيب', 'ترتيب_كلمات', 'sort'],
  data: new SlashCommandBuilder()
    .setName('sort')
    .setDescription('🔤 لعبة الترتيب - كلمة مبعثرة مع جائزة'),
  async execute(interaction) {
    const { original, scrambled } = shuffledWord();
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };
    const reward = Math.floor(60 + Math.random() * 120);
    u.balance += reward;
    u.xp += Math.floor(reward / 2);
    u.stats = u.stats || {};
    u.stats.sort_count = (u.stats.sort_count || 0) + 1;
    g.users[userId] = u;
    writeGuild(guildId, g);

    const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
    
    const embed = new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle('🔤 لعبة الترتيب')
      .setDescription(`الكلمة المبعثرة هي: **${scrambled}**\n\nلديك **30 ثانية** لكتابة الكلمة الصحيحة في الشات!`)
      .setAuthor({ name: interaction.member?.displayName || interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
      .setImage('https://i.postimg.cc/3Np26Tx9/download.gif')
      .setFooter({ text: 'أجب بكتابة الكلمة مباشرة في الشات' })
      .setTimestamp();

    const response = await ((interaction.isButton && interaction.isButton()) ? interaction.update({ embeds: [embed], components: [], fetchReply: true }) : interaction.reply({ embeds: [embed], components: [], fetchReply: true }));
    
    const filter = m => m.author.id === userId && m.content.toUpperCase() === original;
    const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

    collector.on('collect', async m => {
      const winEmbed = new EmbedBuilder()
        .setColor(COLORS.success)
        .setTitle('🎉 إجابة صحيحة!')
        .setDescription(`أحسنت! الكلمة هي بالفعل **${original}**.\n🎁 جائزتك: **${reward.toLocaleString()}** ${config.CURRENCY_NAME || 'جواهر'}`)
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} ${config.CURRENCY || '💎'}` })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('sort_again').setLabel('جولة أخرى 🔤').setStyle(ButtonStyle.Primary).setDisabled(true)
      );

      await interaction.editReply({ embeds: [winEmbed], components: [row] });
      
      setTimeout(() => {
        row.components[0].setDisabled(false);
        interaction.editReply({ components: [row] }).catch(() => {});
      }, 3000);

      if (m.deletable) m.delete().catch(() => {});
    });

    collector.on('end', async (collected, reason) => {
      if (reason === 'time' && collected.size === 0) {
        const failEmbed = new EmbedBuilder()
          .setColor(COLORS.error)
          .setTitle('⏰ انتهى الوقت!')
          .setDescription(`للأسف لم تعرف الحل في الوقت المحدد.\nالكلمة كانت: **${original}**`)
          .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('sort_again').setLabel('حاول مرة أخرى 🔤').setStyle(ButtonStyle.Primary).setDisabled(true)
        );

        await interaction.editReply({ embeds: [failEmbed], components: [row] });

        setTimeout(() => {
          row.components[0].setDisabled(false);
          interaction.editReply({ components: [row] }).catch(() => {});
        }, 3000);
      }
    });
  }
};
