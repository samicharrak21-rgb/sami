const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild } = require('../../utils/guildStorage');
const { COLORS, getRandomGif, createModernEmbed, DESIGN } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  aliases: ['رصيد', 'bal', 'فلوس', 'فلوسي', 'جواهر'],
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('💰 عرض رصيدك من العملات والجواهر')
    .addUserOption(o => o.setName('user').setDescription('عرض رصيد عضو آخر').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const member = interaction.guild.members.cache.get(target.id);
    const displayName = member?.displayName || target.username;
    const guildId = interaction.guild.id;
    const g = readGuild(guildId);
    
    g.users = g.users || {};
    const u = g.users[target.id] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1 };
    
    const embed = createModernEmbed(interaction, `💰 المحفظة الرقمية: ${displayName}`, null, COLORS.gold)
      .setAuthor({ name: displayName, iconURL: target.displayAvatarURL({ dynamic: true }) })
      .setDescription(`🏛️ **البنك المركزي لـ ${config.SERVER_NAME}**\n${DESIGN.thin_separator}`)
      .addFields(
        { name: `${DESIGN.diamond} الرصيد الإجمالي`, value: `**${u.balance.toLocaleString()}** ${config.CURRENCY_NAME || 'جوهرة'}`, inline: true },
        { name: `${DESIGN.level} المستوى`, value: `**${u.level}**`, inline: true },
        { name: `${DESIGN.star} الترتيب`, value: `قريباً...`, inline: true }
      )
      .setThumbnail('https://cdn-icons-png.flaticon.com/512/2489/2489756.png')
      .setImage(getRandomGif('balance'))
      .setFooter({ text: '💡 نصيحة: استخدم /daily للحصول على مكافأتك اليومية المجانية!' });

    await interaction.reply({ embeds: [embed] });
  }
};
