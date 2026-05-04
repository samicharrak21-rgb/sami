const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { getRandomGif, COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '7️⃣', '💎'];

module.exports = {
  aliases: ['سلوتس', 'حظ_سلوتس', 'slots'],
  data: new SlashCommandBuilder()
    .setName('slots')
    .setDescription('🎰 لعبة السلوتس - جرب حظك واربح الجوائز')
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان').setRequired(true).setMinValue(10)),
  async execute(interaction) {
    let bet = interaction.options?.getInteger('bet');
    
    // Handle button interaction for replay
    if (!bet && interaction.customId && interaction.customId.startsWith('slots_again_')) {
      bet = parseInt(interaction.customId.split('_')[2], 10);
    }

    if (!bet || bet < 10) bet = 100; // Default or minimum

    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000 };
    
    if (u.balance < bet) {
      return interaction.reply({
        content: `❌ رصيدك غير كافٍ! رصيدك الحالي هو **${u.balance.toLocaleString()}** 💎`,
        ephemeral: true
      });
    }

    // Anti-loophole: Lock balance
    u.balance -= bet;
    g.users[userId] = u;
    writeGuild(guildId, g);

    // World-class weighted probabilities with specialized multipliers
    const WEIGHTS = [
      { s: '💎', w: 2, m: 50, name: 'الجائزة الكبرى (JACKPOT)' },
      { s: '7️⃣', w: 5, m: 15, name: 'السداسي المحظوظ' },
      { s: '🍇', w: 10, m: 7, name: 'عنقود العنب' },
      { s: '🍊', w: 15, m: 4, name: 'البرتقال المنعش' },
      { s: '🍋', w: 23, m: 3, name: 'الليمون الحامض' },
      { s: '🍒', w: 45, m: 2, name: 'الكرز البسيط' }
    ];

    function getRandomSymbol() {
      const totalWeight = WEIGHTS.reduce((a, b) => a + b.w, 0);
      let random = Math.random() * totalWeight;
      for (const item of WEIGHTS) {
        if (random < item.w) return item.s;
        random -= item.w;
      }
      return '🍒';
    }

    const slots = [getRandomSymbol(), getRandomSymbol(), getRandomSymbol()];

    const allSame = slots[0] === slots[1] && slots[1] === slots[2];
    const twoSame = slots[0] === slots[1] || slots[1] === slots[2] || slots[0] === slots[2];

    let multiplier = 0;
    let winType = 'حظاً أوفر';
    if (allSame) {
      const symbolInfo = WEIGHTS.find(w => w.s === slots[0]);
      multiplier = symbolInfo.m;
      winType = symbolInfo.name;
    } else if (twoSame) {
      multiplier = 1.5;
      winType = 'ثنائية متطابقة';
    }

    const win = Math.floor(bet * multiplier);
    u.balance += win;
    u.stats = u.stats || {};
    u.stats.slots_count = (u.stats.slots_count || 0) + 1;
    
    g.users[userId] = u;
    writeGuild(guildId, g);

    const spinEmbed = createStyledEmbed(interaction, '🎰 ماكينة الحظ', COLORS.primary)
      .setDescription('\n\t**[ 🔄 | 🔄 | 🔄 ]**\n')
      .setFooter({ text: 'جاري تدوير الماكينة...' });

    if (interaction.isButton()) {
      await interaction.update({ embeds: [spinEmbed], components: [] });
    } else {
      await interaction.reply({ embeds: [spinEmbed], components: [] });
    }

    // Interactive spin sequence
    setTimeout(async () => {
      spinEmbed.setDescription(`\n\t**[ ${slots[0]} | 🔄 | 🔄 ]**\n`);
      await interaction.editReply({ embeds: [spinEmbed] }).catch(() => {});
    }, 700);

    setTimeout(async () => {
      spinEmbed.setDescription(`\n\t**[ ${slots[0]} | ${slots[1]} | 🔄 ]**\n`);
      await interaction.editReply({ embeds: [spinEmbed] }).catch(() => {});
    }, 1400);

    setTimeout(async () => {
      const today = new Date().toISOString().split('T')[0];
      const dailyUsage = (u.game_usage && u.game_usage[today]) || 0;

      const embed = createStyledEmbed(interaction, (multiplier >= 10 ? '🎊 فوز أسطوري! 🎊' : '🎰 نتيجة السلوتس'), (multiplier > 0 ? COLORS.success : COLORS.error))
        .setAuthor({ name: interaction.member?.displayName, iconURL: interaction.user.displayAvatarURL() })
        .setDescription(`\n\t**[ ${slots.join(' | ')} ]**\n`)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/1055/1055823.png')
        .addFields(
          { name: '💰 الرهان', value: `\`${bet.toLocaleString()}\` 💎`, inline: true },
          { name: '✨ النتيجة', value: multiplier > 0 ? `🎉 **${winType}**\nربحت \`${win.toLocaleString()}\`!` : '😢 لم يحالفك الحظ!', inline: true }
        )
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} 💎 | محاولاتك: ${dailyUsage}/15` })
        .setTimestamp();

      if (multiplier >= 7) embed.setImage('https://i.postimg.cc/J44F9YWS/gun.gif');

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`slots_again_${bet}`).setLabel('جولة أخرى 🎰').setStyle(ButtonStyle.Primary)
      );

      await interaction.editReply({ embeds: [embed], components: [row] }).catch(() => {});
    }, 2100);
  }
};
