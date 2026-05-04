const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  aliases: ['سرقة', 'اسرق', 'rob'],
  data: new SlashCommandBuilder()
    .setName('rob')
    .setDescription('🕵️ محاولة سرقة لاعب')
    .addUserOption(o => o.setName('target').setDescription('اللاعب المستهدف').setRequired(true)),
  async execute(interaction) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const target = interaction.options.getUser('target');
    if (target.id === userId) return interaction.reply({ content: '❌ لا يمكنك سرقة نفسك!', ephemeral: true });
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };
    const t = g.users[target.id] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };

    const now = Date.now();
    const last = u.last_rob || 0;
    const cooldownMs = 15 * 60 * 1000;
    if (now - last < cooldownMs) {
      const left = Math.ceil((cooldownMs - (now - last)) / 60000);
      return interaction.reply({ content: `⏳ يمكنك محاولة السرقة بعد ${left} دقيقة.`, ephemeral: true });
    }

    const success = Math.random() < 0.5;
    let desc = '';
    if (success && t.balance > 0) {
      const steal = Math.max(10, Math.floor(Math.min(t.balance, 200 + Math.random() * 400)));
      t.balance -= steal;
      u.balance += steal;
      u.xp += Math.floor(steal / 3);
      desc = `🎭 نجحت في سرقة **${steal.toLocaleString()}** من **${target.username}**!`;
    } else {
      const fine = Math.floor(50 + Math.random() * 150);
      u.balance = Math.max(0, (u.balance || 0) - fine);
      desc = `🚔 فشلت وتم تغريمك **${fine.toLocaleString()}**!`;
    }

    u.last_rob = now;
    u.stats = u.stats || {};
    u.stats.rob_count = (u.stats.rob_count || 0) + 1;
    g.users[userId] = u;
    g.users[target.id] = t;
    writeGuild(guildId, g);

    const embed = createStyledEmbed(interaction, '🕵️ عملية سرقة', success ? COLORS.success : COLORS.error)
      .setDescription(desc)
      .setAuthor({ name: interaction.member?.displayName || interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
      .setImage('https://i.postimg.cc/QVLQyyDK/rob.gif')
      .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} ${config.CURRENCY || '💎'}` });
    return interaction.reply({ embeds: [embed] });
  }
};
