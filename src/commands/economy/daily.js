const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createLevelUpEmbed, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');
const { calculateLevel } = require('../../systems/levels');

module.exports = {
  aliases: ['يومي', 'راتب', 'هدية', 'daily'],
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('🎁 الحصول على الهدية اليومية'),
  async execute(interaction) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };
    
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;
    const lastDaily = u.last_daily || 0;
    
    if (now - lastDaily < cooldown) {
      const timeLeft = cooldown - (now - lastDaily);
      const hours = Math.floor(timeLeft / (1000 * 60 * 60));
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      
      return interaction.reply({ 
        content: `⏳ لقد حصلت على هديتك بالفعل! عد بعد **${hours} ساعة و ${minutes} دقيقة**.`, 
        ephemeral: true 
      });
    }

    const goldReward = config.DAILY_REWARD || 500;
    const xpGain = 50; // Reduced XP for slower leveling
    
    u.balance = (u.balance || 0) + goldReward;
    u.xp = (u.xp || 0) + xpGain;
    u.last_daily = now;
    u.stats = u.stats || {};
    u.stats.daily_count = (u.stats.daily_count || 0) + 1;
    
    const oldLevel = u.level || 1;
    const newLevel = calculateLevel(u.xp);
    const leveledUp = newLevel > oldLevel;
    if (leveledUp) u.level = newLevel;
    
    g.users[userId] = u;
    writeGuild(guildId, g);

    const embed = createStyledEmbed(interaction, '🎁 الهدية اليومية', COLORS.gold)
      .addFields(
        { name: '💰 العملات', value: `\`+${goldReward.toLocaleString()}\``, inline: true },
        { name: '⭐ الخبرة', value: `\`+${xpGain}\``, inline: true }
      )
      .setFooter({ text: `الرصيد: ${u.balance.toLocaleString()}` });

    await interaction.reply({ embeds: [embed] });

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
          const { renderLevelUpCard } = require('../../utils/imageRenderer');
          const { AttachmentBuilder } = require('discord.js');
          
          try {
            const card = await renderLevelUpCard({
              username: interaction.member.displayName,
              level: u.level,
              avatarURL: interaction.user.displayAvatarURL({ extension: 'png', size: 256 })
            });

            if (card && card.buffer) {
              const attachment = new AttachmentBuilder(card.buffer, { name: 'levelup.png' });
              await targetChannel.send({ content: messageContent, files: [attachment] });
            } else {
              const embed = createStyledEmbed(interaction, '🎉 مستوى جديد!', 0x5865F2)
                .setDescription(messageContent)
                .setImage('https://cdn.discordapp.com/attachments/1470839860594999593/1472755483982041149/metal-gear-big-boss.gif');
              await targetChannel.send({ embeds: [embed] });
            }
          } catch (err) {
            const embed = createStyledEmbed(interaction, '🎉 مستوى جديد!', 0x5865F2)
              .setDescription(messageContent)
              .setImage('https://cdn.discordapp.com/attachments/1470839860594999593/1472755483982041149/metal-gear-big-boss.gif');
            await targetChannel.send({ embeds: [embed] });
          }
        }
      } catch (e) {
        console.error('Failed to send level up message in daily:', e);
      }
    }
  }
};
