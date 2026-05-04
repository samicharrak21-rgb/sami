const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

const CARDS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const VALUES = { A: 11, J: 10, Q: 10, K: 10 };

function getValue(card) {
  return VALUES[card] || parseInt(card) || 0;
}

function handValue(hand) {
  let total = hand.reduce((s, c) => s + getValue(c), 0);
  let aces = hand.filter(c => c === 'A').length;
  while (total > 21 && aces) {
    total -= 10;
    aces--;
  }
  return total;
}

function draw() {
  return CARDS[Math.floor(Math.random() * CARDS.length)];
}

module.exports = {
  aliases: ['بلاك', 'بلاك_جاك', 'bj', 'blackjack'],
  data: new SlashCommandBuilder()
    .setName('blackjack')
    .setDescription('🃏 لعبة البلاك جاك - تحدى الموزع واربح الجوائز')
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان').setRequired(true).setMinValue(10)),
  async execute(interaction) {
    let bet = interaction.options?.getInteger('bet');
    
    // Handle text-based input from messageCreate shortcut logic
    if (!bet && (typeof interaction.isChatInputCommand === 'function' ? interaction.isChatInputCommand() : true)) {
      const rawBet = interaction.options?.getInteger('bet') || interaction.options?.getString('bet');
      bet = parseInt(rawBet);
    }
    // Button handling for "Play Again"
    if (interaction.isButton && interaction.isButton() && interaction.customId.startsWith('bj_again_')) {
      bet = parseInt(interaction.customId.split('_')[2], 10);
    }

    if (!bet || bet < 10) bet = 100;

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

    const playerHand = [draw(), draw()];
    const dealerHand = [draw(), draw()];
    const pVal = handValue(playerHand);

    const embed = createStyledEmbed(interaction, '🃏 طاولة البلاك جاك', COLORS.primary)
      .addFields(
        { name: '👤 يدك', value: `\`${playerHand.join(' ')}\` (المجموع: **${pVal}**)`, inline: true },
        { name: '🕵️ يد الموزع', value: `\`${dealerHand[0]} ?\``, inline: true }
      )
      .setFooter({ text: `الرهان: ${bet.toLocaleString()} 💎` });

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder().setCustomId('bj_hit').setLabel('سحب ➕').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('bj_stand').setLabel('إيقاف 🛑').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('bj_double').setLabel('مضاعفة ✖️2').setStyle(ButtonStyle.Primary).setDisabled(u.balance < bet),
        new ButtonBuilder().setCustomId('bj_insurance').setLabel('تأمين 🛡️').setStyle(ButtonStyle.Secondary).setDisabled(dealerHand[0] !== 'A' || u.balance < Math.floor(bet / 2))
      );

    // Initial check for natural Blackjack (21)
    if (pVal === 21) {
      // Natural Blackjack pays 3:2
      const win = Math.floor(bet * 2.5); // bet back + 1.5x profit
      u.balance += win;
      writeGuild(guildId, g);

      embed.setColor(COLORS.success)
        .setTitle('🃏 بلاك جاك طبيعي! 🎉')
        .setDescription(`لقد حصلت على 21 من أول كرتين! ربحت **${(win - bet).toLocaleString()}** جواهر إضافية.`)
        .setFields(
          { name: '👤 يدك', value: `\`${playerHand.join(' ')}\` (المجموع: **21**)`, inline: false },
          { name: '🕵️ يد الموزع', value: `\`${dealerHand.join(' ')}\``, inline: false }
        );
      
      const againRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`bj_again_${bet}`).setLabel('جولة أخرى 🃏').setStyle(ButtonStyle.Primary)
      );

      if (interaction.isButton()) {
        return await interaction.update({ embeds: [embed], components: [againRow] });
      } else {
        return await interaction.reply({ embeds: [embed], components: [againRow] });
      }
    }

    let msg = interaction.isButton() 
      ? await interaction.update({ embeds: [embed], components: [row], fetchReply: true })
      : await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

    const collector = msg.createMessageComponentCollector({ time: 60000 });
    let gameOver = false;
    let currentHand = [...playerHand];

    collector.on('collect', async i => {
      if (i.user.id !== userId) return i.reply({ content: '❌ هذه ليست لعبتك!', ephemeral: true });
      if (gameOver) return;

      if (i.customId === 'bj_insurance') {
        const insuranceCost = Math.floor(bet / 2);
        u.balance -= insuranceCost;
        g.users[userId] = u;
        writeGuild(guildId, g);
        
        i.reply({ content: `🛡️ تم دفع **${insuranceCost}** للتأمين ضد البلاك جاك المحتمل للموزع.`, ephemeral: true });
        row.components[3].setDisabled(true);
        await i.update({ components: [row] }).catch(() => {});
        return;
      }

      if (i.customId === 'bj_double') {
        // Double down: double bet, draw one card, stand
        u.balance -= bet;
        bet *= 2;
        currentHand.push(draw());
        gameOver = true;
        collector.stop('double');
        return finishGame(i, currentHand, dealerHand, bet, u, g, guildId, userId);
      }

      if (i.customId === 'bj_hit') {
        currentHand.push(draw());
        const val = handValue(currentHand);
        if (val > 21) {
          gameOver = true;
          collector.stop('bust');
          return finishGame(i, currentHand, dealerHand, bet, u, g, guildId, userId, true);
        } else {
          embed.setFields(
            { name: '👤 يدك', value: `\`${currentHand.join(' ')}\` (المجموع: **${val}**)`, inline: false },
            { name: '🕵️ يد الموزع', value: `\`${dealerHand[0]} ?\``, inline: false }
          );
          // Disable double after first hit
          row.components[2].setDisabled(true);
          await i.update({ embeds: [embed], components: [row] });
        }
      } else if (i.customId === 'bj_stand') {
        gameOver = true;
        collector.stop('stand');
        return finishGame(i, currentHand, dealerHand, bet, u, g, guildId, userId);
      }
    });
  }
};

async function finishGame(i, pHand, dHand, bet, u, g, guildId, userId, bust = false) {
  let finalDHand = [...dHand];
  if (!bust) {
    while (handValue(finalDHand) < 17) finalDHand.push(draw());
  }
  
  const pVal = handValue(pHand);
  const dVal = handValue(finalDHand);
  let result = '';
  let color = COLORS.primary;
  let winAmount = 0;

  if (bust) {
    result = '💥 انفجار! لقد تجاوزت الـ 21 وخسرت.';
    color = COLORS.error;
    winAmount = 0;
  } else if (dVal > 21) {
    result = '🎉 فوز! الموزع تجاوز الـ 21.';
    color = COLORS.success;
    winAmount = bet * 2;
  } else if (pVal > dVal) {
    result = '🎉 فوز ساحق! لقد هزمت الموزع.';
    color = COLORS.success;
    winAmount = bet * 2;
  } else if (dVal > pVal) {
    result = '😢 خسارة! الموزع فاز هذه المرة.';
    color = COLORS.error;
    winAmount = 0;
  } else {
    result = '🤝 تعادل! استعدت رهانك.';
    color = COLORS.warning;
    winAmount = bet;
  }

  u.balance += winAmount;
  u.stats = u.stats || {};
  u.stats.blackjack_count = (u.stats.blackjack_count || 0) + 1;
  g.users[userId] = u;
  writeGuild(guildId, g);

  const endEmbed = new EmbedBuilder()
    .setColor(color)
    .setTitle('🏁 نتيجة المباراة')
    .addFields(
      { name: '👤 يدك النهائية', value: `\`${pHand.join(' ')}\` (المجموع: **${pVal}**)`, inline: false },
      { name: '🕵️ يد الموزع النهائية', value: `\`${finalDHand.join(' ')}\` (المجموع: **${dVal}**)`, inline: false }
    )
    .setDescription(`${result}\n${winAmount > bet ? `💰 ربحت **${(winAmount - bet).toLocaleString()}** جواهر!` : winAmount === 0 ? `💸 خسرت **${bet.toLocaleString()}** جواهر.` : ''}`)
    .setFooter({ text: `رصيدك الحالي: ${u.balance.toLocaleString()} 💎` })
    .setTimestamp();

  try {
    const { getRandomGif } = require('../../utils/embeds');
    if (winAmount > bet) endEmbed.setImage(getRandomGif('casino'));
  } catch (e) {}

  const againRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`bj_again_${bet}`).setLabel('جولة أخرى 🃏').setStyle(ButtonStyle.Primary)
  );

  await i.update({ embeds: [endEmbed], components: [againRow] });
}
