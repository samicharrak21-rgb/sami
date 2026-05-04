const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  aliases: ['روليت', 'رصاص', 'roulette', 'طلقات'],
  data: new SlashCommandBuilder()
    .setName('roulette')
    .setDescription('🔫 الروليت الروسي: جرب حظك مع الرصاص (نظام جولات)')
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان').setRequired(true).setMinValue(10)),
  async execute(interaction) {
    let bet = interaction.options?.getInteger('bet');
    
    // Handle text-based input
    if (!bet) {
      const rawBet = interaction.options?.getInteger('bet') || interaction.options?.getString('bet');
      bet = parseInt(rawBet);
    }
    if (!bet || bet < 10) bet = 100;

    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    g.users = g.users || {};
    const u = g.users[userId] || { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1, stats: {} };

    if (u.balance < bet) {
      return interaction.reply({ content: `❌ رصيدك غير كافٍ للرهان بمبلغ **${bet.toLocaleString()}** جواهر.`, ephemeral: true });
    }

    // Deduct initial bet
    u.balance -= bet;
    writeGuild(guildId, g);

    let currentRound = 1;
    let currentMultiplier = 1.5;
    let isGameOver = false;

    const playRound = async (roundNum) => {
      const chambers = [0, 0, 0, 0, 0, 0];
      // Bullets increase with rounds: round 1 = 1 bullet, round 2 = 2 bullets, etc.
      const bulletCount = Math.min(roundNum, 5); 
      for (let i = 0; i < bulletCount; i++) {
        let pos;
        do { pos = Math.floor(Math.random() * 6); } while (chambers[pos] === 1);
        chambers[pos] = 1;
      }

      const spinEmbed = createStyledEmbed(interaction, `🔫 روليت #${roundNum}`, COLORS.primary)
        .setDescription(`⛓️ *يتم وضع ${bulletCount} رصاصات...*`)
        .setImage('https://i.postimg.cc/J44F9YWS/gun.gif');

      if (roundNum === 1) {
        await interaction.reply({ embeds: [spinEmbed] });
      } else {
        await interaction.editReply({ embeds: [spinEmbed], components: [] });
      }

      await new Promise(resolve => setTimeout(resolve, 2000));

      const playerChamber = Math.floor(Math.random() * 6);
      const isHit = chambers[playerChamber] === 1;

      if (isHit) {
        isGameOver = true;
        const loseEmbed = createStyledEmbed(interaction, '💥 طاخ! لقد خسرت', COLORS.error)
          .setDescription(`لسوء حظك، الرصاصة كانت من نصيبك في الجولة **${roundNum}**.\nخسرت رهانك البالغ **${bet.toLocaleString()}** 💎`)
          .setImage('https://kotaku.com/app/uploads/2025/11/weepstone-4.jpg')
          .setFooter({ text: 'حظاً أوفر في المرة القادمة!' });
        
        const g_final = readGuild(guildId);
        g_final.users[userId].stats = g_final.users[userId].stats || {};
        g_final.users[userId].stats.roulette_count = (g_final.users[userId].stats.roulette_count || 0) + 1;
        writeGuild(guildId, g_final);

        await interaction.editReply({ embeds: [loseEmbed], components: [] });
      } else {
        const potentialWin = Math.floor(bet * currentMultiplier);
        const nextMultiplier = currentMultiplier + 0.5 + (roundNum * 0.2);
        
        const winEmbed = createStyledEmbed(interaction, `🔫 تيك.. نجوت من الجولة ${roundNum}!`, COLORS.success)
          .setDescription(`يا لك من شجاع! لقد نجوت من الموت.\n\n💰 الأرباح الحالية: **${potentialWin.toLocaleString()}** 💎\n🔥 الجولة القادمة: **${roundNum + 1}** (${bulletCount + (roundNum < 5 ? 1 : 0)} رصاصات)\n💎 أرباح الجولة القادمة: **${Math.floor(bet * nextMultiplier).toLocaleString()}** 💎`)
          .setImage('https://cdn.discordapp.com/attachments/1470839860594999593/1472748838665060362/standard.gif?ex=69aeba7d&is=69ad68fd&hm=28bb9b76388fff5df30b9cd82cb25cb8191f5a4262df476de073f82666b51062&');

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('roulette_continue')
            .setLabel(`استمرار (جولة ${roundNum + 1}) 🔫`)
            .setStyle(ButtonStyle.Danger),
          new ButtonBuilder()
            .setCustomId('roulette_withdraw')
            .setLabel(`انسحاب (${potentialWin.toLocaleString()} 💎)`)
            .setStyle(ButtonStyle.Success)
        );

        const response = await interaction.editReply({ embeds: [winEmbed], components: [row] });

        const filter = i => i.user.id === userId;
        try {
          const confirmation = await response.awaitMessageComponent({ filter, time: 30000 });

          if (confirmation.customId === 'roulette_continue') {
            await confirmation.deferUpdate();
            currentMultiplier = nextMultiplier;
            if (roundNum < 7) {
              await playRound(roundNum + 1);
            } else {
              // Max rounds reached
              const g_final = readGuild(guildId);
              g_final.users[userId].balance += potentialWin;
              g_final.users[userId].xp += 500;
              writeGuild(guildId, g_final);
              
              const maxEmbed = createStyledEmbed(interaction, '🏆 أسطورة الروليت!', COLORS.gold)
                .setDescription(`لقد نجوت من **7 جولات** متتالية! أنت محظوظ بشكل لا يصدق.\nتم إيداع **${potentialWin.toLocaleString()}** 💎 في رصيدك.`)
                .setImage('https://i.postimg.cc/mD8RzG1L/loading.gif');
              await interaction.editReply({ embeds: [maxEmbed], components: [] });
            }
          } else {
            // Withdraw
            const g_final = readGuild(guildId);
            g_final.users[userId].balance += potentialWin;
            g_final.users[userId].xp += roundNum * 50;
            writeGuild(guildId, g_final);

            const withdrawEmbed = createStyledEmbed(interaction, '💰 انسحاب ذكي', COLORS.success)
              .setDescription(`قررت الانسحاب بذكاء في الجولة **${roundNum}**.\nتم إضافة **${potentialWin.toLocaleString()}** 💎 إلى رصيدك.`)
              .setFooter({ text: `رصيدك الجديد: ${g_final.users[userId].balance.toLocaleString()} 💎` });
            
            await confirmation.update({ embeds: [withdrawEmbed], components: [] });
          }
        } catch (e) {
          // Timeout - auto withdraw
          const g_final = readGuild(guildId);
          g_final.users[userId].balance += potentialWin;
          writeGuild(guildId, g_final);
          
          const timeoutEmbed = createStyledEmbed(interaction, '⏰ انتهى الوقت', COLORS.warning)
            .setDescription(`انتهى وقت الاختيار. تم سحب أرباحك تلقائياً: **${potentialWin.toLocaleString()}** 💎`);
          await interaction.editReply({ embeds: [timeoutEmbed], components: [] });
        }
      }
    };

    await playRound(1);
  }
};
