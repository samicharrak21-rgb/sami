const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createLevelUpEmbed, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');
const { calculateLevel } = require('../../systems/levels');

const JOBS = [
  { name: 'مغامر', emoji: '⚔️', min: 60, max: 180, desc: 'استكشفت دهاليز السيرفر ووجدت كنوزاً!' },
  { name: 'صائغ', emoji: '💎', min: 80, max: 220, desc: 'قمت بصقل بعض الجواهر النادرة.' },
  { name: 'تاجر', emoji: '🏪', min: 50, max: 160, desc: 'بعت بعض المواد في متجر السيرفر.' },
  { name: 'صياد', emoji: '🏹', min: 70, max: 200, desc: 'عدت من رحلة صيد ناجحة في الغابة.' },
  { name: 'مزارع', emoji: '🌾', min: 55, max: 175, desc: 'حصدت بعض المحاصيل من مزرعتك.' }
];

module.exports = {
  aliases: ['عمل', 'اشتغل', 'شغل', 'work'],
  data: new SlashCommandBuilder()
    .setName('work')
    .setDescription('💼 العمل لكسب بعض الجواهر والخبرة'),
  async execute(interaction) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };
    
    const now = Date.now();
    const cooldown = 60 * 60 * 1000; // 1 hour
    const lastWork = u.last_work || 0;
    
    if (now - lastWork < cooldown) {
      const timeLeft = cooldown - (now - lastWork);
      const minutes = Math.ceil(timeLeft / (1000 * 60));
      return interaction.reply({ 
        content: `⏳ أنت متعب جداً! ارتح قليلاً ثم عد للعمل بعد **${minutes} دقيقة**.`, 
        ephemeral: true 
      });
    }

    const job = JOBS[Math.floor(Math.random() * JOBS.length)];
    const earned = Math.floor(Math.random() * (job.max - job.min + 1) + job.min);
    const xpGain = 20; // Reduced XP for slower leveling
    
    u.balance = (u.balance || 0) + earned;
    u.stats = u.stats || {};
    u.stats.work_count = (u.stats.work_count || 0) + 1;
    u.last_work = now;

    // Cumulative XP logic
    const oldLevel = u.level || 1;
    u.xp = (u.xp || 0) + xpGain;
    const newLevel = calculateLevel(u.xp);
    const leveledUp = newLevel > oldLevel;
    if (leveledUp) u.level = newLevel;
    
    g.users[userId] = u;
    writeGuild(guildId, g);

    const embed = createStyledEmbed(interaction, `${job.emoji} عملت كـ ${job.name}`, COLORS.success)
      .setAuthor({ name: interaction.member.displayName, iconURL: interaction.user.displayAvatarURL() })
      .addFields(
        { name: '💰 العملات', value: `\`+${earned.toLocaleString()}\``, inline: true },
        { name: '⭐ الخبرة', value: `\`+${xpGain}\``, inline: true }
      )
      .setImage('https://i.postimg.cc/cLky0W3d/mor.gif')
      .setFooter({ text: `الرصيد: ${u.balance.toLocaleString()}` });

    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('work_again').setLabel('عمل مرة أخرى 💼').setStyle(ButtonStyle.Primary).setDisabled(true)
    );

    if (interaction.isButton && interaction.isButton()) {
      await interaction.update({ embeds: [embed], components: [row] });
    } else {
      await interaction.reply({ embeds: [embed], components: [row] });
    }

    setTimeout(() => {
      row.components[0].setDisabled(false);
      interaction.editReply({ components: [row] }).catch(() => {});
    }, 3000);
    
    if (leveledUp) {
      try {
        const { replaceVars } = require('../../utils/embeds');
        const { EmbedBuilder } = require('discord.js');
        const template = g.levels?.messageTemplate || "{user} صعد للمستوى {level}!";
        const messageContent = replaceVars(template, {
          user: interaction.user.toString(),
          mention: interaction.user.toString(),
          username: interaction.member.displayName,
          level: u.level
        });
        const lvlChanId = g.channels?.levels;
        const targetChannel = (lvlChanId ? interaction.guild.channels.cache.get(lvlChanId) : null) || interaction.channel;
        
        if (targetChannel) {
          const embed = createStyledEmbed(interaction, '🎉 مستوى جديد!', 0x5865F2)
            .setDescription(messageContent)
            .setImage('https://cdn.discordapp.com/attachments/1470839860594999593/1472755483982041149/metal-gear-big-boss.gif?ex=69aec0ad&is=69ad6f2d&hm=4d81bfe520880472dcfdea2b8dbea0194dbe86895471fd2a4aed281fbd826985&');

          await targetChannel.send({ embeds: [embed] });
        }
      } catch (e) {
        console.error('Failed to send level up message in work:', e);
      }
    }
  }
};
