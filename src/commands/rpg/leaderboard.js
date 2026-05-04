const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getLeaderboard } = require('../../systems/levels');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');

module.exports = {
  aliases: ['توب', 'متصدرين', 'lb', 'top', 'leaderboard'],
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('🏆 عرض قائمة متصدري السيرفر')
    .addIntegerOption(o => o.setName('limit').setDescription('عدد اللاعبين (الافتراضي 10)').setMinValue(1).setMaxValue(25)),
  async execute(interaction) {
    const limit = interaction.options.getInteger('limit') || 10;
    const lb = await getLeaderboard(interaction.guild, limit);
    
    if (lb.length === 0) {
      return interaction.reply({ content: '❌ لا توجد بيانات كافية لعرض القائمة حالياً.', ephemeral: true });
    }

    const lines = lb.map((item, idx) => {
      const emoji = idx === 0 ? '👑' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '🔹'));
      return `**${idx + 1}.** ${emoji} <@${item.id}> • **Level ${item.level}** • \`${item.xp.toLocaleString()}\` XP`;
    });

    const embed = createStyledEmbed(interaction, '🏆 قائمة متصدري الخبرة (XP)', COLORS.gold)
      .setAuthor({ name: interaction.guild.name, iconURL: interaction.guild.iconURL() })
      .setDescription(lines.join('\n'))
      .setThumbnail('https://cdn-icons-png.flaticon.com/512/3112/3112946.png')
      .setFooter({ text: `تفاعل في السيرفر لتصعد في القائمة!` });

    return interaction.reply({ embeds: [embed] });
  }
};
