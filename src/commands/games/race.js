const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS } = require('../../utils/embeds');
const config = require('../../config');

const ANIMALS = [
  { name: 'الحصان العربي', emoji: '🐎', speed: 1.2, color: '#8B4513' },
  { name: 'الفهد الصياد', emoji: '🐆', speed: 1.5, color: '#FFD700' },
  { name: 'الأرنب السريع', emoji: '🐇', speed: 1.1, color: '#FFFFFF' },
  { name: 'الكلب السلوقي', emoji: '🐕', speed: 1.3, color: '#A9A9A9' },
  { name: 'الكنغر الواثب', emoji: '🦘', speed: 1.25, color: '#D2691E' }
];

module.exports = {
  aliases: ['سباق', 'حيوانات', 'race'],
  data: new SlashCommandBuilder()
    .setName('race')
    .setDescription('🏇 سباق الحيوانات المثير: رهان وتحدي ضد البوت أو صديق')
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان').setRequired(true).setMinValue(50))
    .addUserOption(o => o.setName('opponent').setDescription('تحدي صديق (اختياري - اترك فارغاً للعب ضد البوت)')),

  async execute(interaction) {
    let bet = interaction.options?.getInteger('bet');
    let opponent = interaction.options?.getUser('opponent');

    // Handle text-based input for shortcuts (like: race 100)
    if (!bet && (typeof interaction.isChatInputCommand === 'function' ? interaction.isChatInputCommand() : true)) {
      const rawBet = interaction.options?.getInteger('bet') || interaction.options?.getString('bet');
      bet = parseInt(rawBet);
    }

    const userId = interaction.user.id;
    const guildId = interaction.guild.id;

    if (!bet) bet = 100; // Fallback
    if (opponent && opponent.id === userId) return interaction.reply({ content: '❌ لا يمكنك مسابقة نفسك!', ephemeral: true });

    const g = readGuild(guildId);
    g.users = g.users || {};
    const u1 = g.users[userId] || { balance: 0, xp: 0, level: 1 };
    
    if (u1.balance < bet) return interaction.reply({ content: `❌ ليس لديك رصيد كافٍ للرهان (${bet.toLocaleString()}).`, ephemeral: true });

    if (opponent) {
      // PvP Mode
      const u2 = g.users[opponent.id] || { balance: 0 };
      if (u2.balance < bet) return interaction.reply({ content: `❌ الخصم ليس لديه رصيد كافٍ للرهان (${bet.toLocaleString()}).`, ephemeral: true });

      const inviteEmbed = new EmbedBuilder()
        .setColor(COLORS.gold)
        .setTitle('🏇 تحدي سباق الحيوانات')
        .setDescription(`<@${userId}> يتحدى <@${opponent.id}> في سباق حيوانات مثير!\n\n💰 **الرهان:** ${bet.toLocaleString()} 💎\n\nهل تقبل التحدي؟`)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/3408/3408545.png');

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('race_accept').setLabel('قبول التحدي 🏇').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('race_decline').setLabel('رفض ❌').setStyle(ButtonStyle.Danger)
      );

      const msg = await interaction.reply({ content: `<@${opponent.id}>`, embeds: [inviteEmbed], components: [row], fetchReply: true });

      const collector = msg.createMessageComponentCollector({ 
        filter: i => i.user.id === opponent.id, 
        time: 60000, 
        max: 1 
      });

      collector.on('collect', async i => {
        if (i.customId === 'race_decline') {
          return i.update({ content: '❌ تم رفض السباق.', embeds: [], components: [] });
        }
        await startRace(interaction, i, userId, opponent.id, bet, g, true);
      });
    } else {
      // PvE Mode (Against Bot)
      await startRace(interaction, null, userId, 'BOT', bet, g, false);
    }
  }
};

async function startRace(interaction, i, p1Id, p2Id, bet, g, isPvP) {
  const p1Animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const p2Animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  
  const p1Name = interaction.member.displayName;
  const p2Name = isPvP ? interaction.guild.members.cache.get(p2Id)?.displayName || 'الخصم' : '🤖 بوت سامي';

  const initialEmbed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle('🏇 انطلاق سباق الحيوانات!')
    .setDescription(`🚦 **الاستعداد... الانطلاق!**\n\n🟦 **${p1Name}** يمتطي **${p1Animal.name}** ${p1Animal.emoji}\n🟥 **${p2Name}** يمتطي **${p2Animal.name}** ${p2Animal.emoji}\n\n💰 **الرهان:** ${bet.toLocaleString()} 💎`)
    .setImage('https://i.postimg.cc/mD8RzG1L/loading.gif');

  if (i) {
    if (i.deferred || i.replied) {
      await i.editReply({ embeds: [initialEmbed], components: [] });
    } else {
      await i.update({ embeds: [initialEmbed], components: [] });
    }
  } else {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ embeds: [initialEmbed], components: [] });
    } else {
      await interaction.reply({ embeds: [initialEmbed], components: [] });
    }
  }

  let p1Pos = 0;
  let p2Pos = 0;
  const trackLength = 15;
  
  const renderTrack = (pos, animal) => {
    const track = Array(trackLength).fill('─');
    const index = Math.min(Math.floor(pos), trackLength - 1);
    track[index] = animal.emoji;
    return `\`|${track.join('')}|\` ${Math.min(100, Math.floor((pos / trackLength) * 100))}%`;
  };

  const raceInterval = setInterval(async () => {
    p1Pos += Math.random() * p1Animal.speed * 2;
    p2Pos += Math.random() * p2Animal.speed * 2;

    const progressEmbed = new EmbedBuilder()
      .setColor(COLORS.primary)
      .setTitle('🏇 سباق الحيوانات مستعر!')
      .setDescription(
        `🏁 **خط البداية**\n\n` +
        `👤 **${p1Name}**\n${renderTrack(p1Pos, p1Animal)}\n\n` +
        `🤖 **${p2Name}**\n${renderTrack(p2Pos, p2Animal)}\n\n` +
        `🏁 **خط النهاية**`
      );

    const target = i || interaction;
    await target.editReply({ embeds: [progressEmbed] }).catch(() => {});

    if (p1Pos >= trackLength || p2Pos >= trackLength) {
      clearInterval(raceInterval);
      
      const p1Wins = p1Pos >= p2Pos;
      const winnerId = p1Wins ? p1Id : p2Id;
      const loserId = p1Wins ? p2Id : p1Id;
      
      const finalG = readGuild(interaction.guild.id);
      
      if (p1Wins) {
        finalG.users[p1Id].balance += bet;
        if (isPvP) finalG.users[p2Id].balance -= bet;
      } else {
        finalG.users[p1Id].balance -= bet;
        if (isPvP) finalG.users[p2Id].balance += bet;
      }
      
      finalG.users[p1Id].xp += 50;
      writeGuild(interaction.guild.id, finalG);

      const winnerName = p1Wins ? p1Name : p2Name;
      const resultEmbed = new EmbedBuilder()
        .setColor(p1Wins ? COLORS.success : COLORS.error)
        .setTitle('🏆 انتهاء السباق!')
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/3408/3408545.png')
        .setDescription(`الفائز هو: **${winnerName}**!\n\n` +
          `${p1Wins ? `🎉 مبروك! ربحت **${bet.toLocaleString()}** جواهر.` : `😢 هارد لك! خسرت **${bet.toLocaleString()}** جواهر.`}\n\n` +
          `💰 رصيدك الجديد: **${finalG.users[p1Id].balance.toLocaleString()}** 💎`)
        .setImage(p1Wins ? 'https://i.postimg.cc/J44F9YWS/gun.gif' : 'https://i.postimg.cc/mD8RzG1L/defeat.gif');

      await target.editReply({ embeds: [resultEmbed] }).catch(() => {});
    }
  }, 3000);
}
