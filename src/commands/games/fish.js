const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

const FISHES = [
  { name: 'سمكة صغيرة', emoji: '🐟', value: 30 },
  { name: 'سمكة نادرة', emoji: '🐠', value: 120 },
  { name: 'سلطعون شرس', emoji: '🦀', value: 80 },
  { name: 'أخطبوط ذكي', emoji: '🐙', value: 200 },
  { name: 'كنز بحري', emoji: '🪙', value: 350 }
];

module.exports = {
  aliases: ['صيد', 'سمك', 'صيد_سمك', 'fish'],
  data: new SlashCommandBuilder()
    .setName('fish')
    .setDescription('🎣 صيد الأسماك والحصول على جوائز'),
  async execute(interaction) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {}, inventory: {} };
    const now = Date.now();
    const last = u.last_fish || 0;
    const cooldownMs = 2 * 60 * 1000;
    if (now - last < cooldownMs) {
      const left = Math.ceil((cooldownMs - (now - last)) / 60000);
      return interaction.reply({ content: `⏳ انتظر ${left} دقيقة قبل الصيد مرة أخرى.`, ephemeral: true });
    }
    const f = FISHES[Math.floor(Math.random() * FISHES.length)];
    u.balance += f.value;
    u.xp += Math.floor(f.value / 2);
    u.last_fish = now;
    u.stats = u.stats || {};
    u.stats.fish_count = (u.stats.fish_count || 0) + 1;
    u.inventory = u.inventory || {};
    u.inventory.fishes = u.inventory.fishes || [];
    u.inventory.fishes.push({ name: f.name, value: f.value, at: now });
    g.users[userId] = u;
    writeGuild(guildId, g);

    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

    const embed = createStyledEmbed(interaction, '🎣 محاولة صيد', COLORS.cyan || COLORS.info)
      .setDescription(`هناك حركة تحت الماء... 🌊\n\nاكتب **صيد** الآن للإمساك بالسمكة!`)
      .setAuthor({ name: interaction.member?.displayName || interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
      .setImage('https://i.postimg.cc/NMbn2v26/68747470733a2f2f73332e616d617a6f6e6177732e636f6d2f776174747061642d6d656469612d736572766963652f53746f.gif')
      .setFooter({ text: 'لديك 10 ثوانٍ فقط!' });

    if (interaction.isButton && interaction.isButton()) {
      await interaction.update({ embeds: [embed], components: [] });
    } else {
      await interaction.reply({ embeds: [embed], components: [] });
    }

    const filter = m => m.author.id === userId && (m.content === 'صيد' || m.content.toLowerCase() === 'catch');
    const collector = interaction.channel.createMessageCollector({ filter, time: 10000, max: 1 });

    collector.on('collect', async m => {
      const winEmbed = createStyledEmbed(interaction, '🎉 صيد موفق!', COLORS.success)
        .setDescription(`${f.emoji} أمسكت: **${f.name}**\n🎁 القيمة: **${f.value.toLocaleString()}** ${config.CURRENCY_NAME || 'جواهر'}`)
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} ${config.CURRENCY || '💎'}` });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('fish_again').setLabel('اصطاد مرة أخرى 🎣').setStyle(ButtonStyle.Primary).setDisabled(true)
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
        const failEmbed = createStyledEmbed(interaction, '⏰ هربت السمكة!', COLORS.error)
          .setDescription(`لقد كانت السمكة سريعة جداً وهربت بعيداً... 🐟💨`)
          ;

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('fish_again').setLabel('حاول مرة أخرى 🎣').setStyle(ButtonStyle.Primary).setDisabled(true)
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
