const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

const CHOICES = {
  rock: { emoji: '🪨', label: 'حجرة', beats: 'scissors' },
  paper: { emoji: '📄', label: 'ورقة', beats: 'rock' },
  scissors: { emoji: '✂️', label: 'مقص', beats: 'paper' }
};

module.exports = {
  aliases: ['حجرة', 'مقص', 'ورقة', 'rps'],
  data: new SlashCommandBuilder()
    .setName('rps')
    .setDescription('🪨 تحدي حجرة-ورقة-مقص مع شخص آخر')
    .addUserOption(o => o.setName('opponent').setDescription('الشخص الذي تريد تحديه (اتركه للعب مع البوت)').setRequired(false))
    .addIntegerOption(o => o.setName('bet').setDescription('مبلغ الرهان').setMinValue(50)),

  async execute(interaction) {
    const opponent = interaction.options.getUser('opponent');
    const bet = interaction.options.getInteger('bet') || 0;
    const userId = interaction.user.id;
    const guildId = interaction.guild.id;

    // Solo Play with Bot
    if (!opponent || opponent.id === interaction.client.user.id) {
      return this.executeSolo(interaction, userId, guildId, bet);
    }

    if (opponent.id === userId) return interaction.reply({ content: '❌ لا يمكنك تحدي نفسك!', ephemeral: true });
    if (opponent.bot) return interaction.reply({ content: '❌ لا يمكنك تحدي البوتات!', ephemeral: true });

    // Check Balance for both
    const g = readGuild(guildId);
    const u1 = g.users[userId] || { balance: 0 };
    const u2 = g.users[opponent.id] || { balance: 0 };

    if (u1.balance < bet) return interaction.reply({ content: `❌ ليس لديك رصيد كافٍ للرهان (${bet}).`, ephemeral: true });
    if (u2.balance < bet) return interaction.reply({ content: `❌ الخصم ليس لديه رصيد كافٍ للرهان (${bet}).`, ephemeral: true });

    const embed = createStyledEmbed(interaction, '⚔️ تحدي حجرة-ورقة-مقص', COLORS.info)
      .setDescription(`${interaction.member.displayName} يتحدى ${opponent}!\n\n**الرهان:** ${bet.toLocaleString()} ${config.CURRENCY || '💎'}\n\nاضغط على الزر أدناه للقبول!`)
      ;

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('rps_accept').setLabel('قبلت التحدي! ✅').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('rps_decline').setLabel('رفض ❌').setStyle(ButtonStyle.Danger)
    );

    const msg = await interaction.reply({ content: `${opponent}`, embeds: [embed], components: [row], fetchReply: true });

    const collector = msg.createMessageComponentCollector({ 
      filter: i => i.user.id === opponent.id, 
      time: 60000, 
      max: 1 
    });

    collector.on('collect', async i => {
      if (i.customId === 'rps_decline') {
        return i.update({ content: '❌ تم رفض التحدي.', embeds: [], components: [] });
      }

      const gameEmbed = createStyledEmbed(interaction, '🎮 بدأت اللعبة!', COLORS.primary)
        .setDescription(`اللاعبين: ${interaction.member.displayName} vs ${opponent}\nالرهان: ${bet}\n\n**اختر سلاحك بالضغط على الأزرار أدناه!**\n(الاختيارات مخفية)`)
        .setFooter({ text: 'لديكما 30 ثانية للاختيار' });

      const gameRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('p_rock').setLabel('🪨').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('p_paper').setLabel('📄').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('p_scissors').setLabel('✂️').setStyle(ButtonStyle.Secondary)
      );

      await i.update({ content: null, embeds: [gameEmbed], components: [gameRow] });

      const gameCollector = msg.createMessageComponentCollector({
        filter: click => [userId, opponent.id].includes(click.user.id),
        time: 30000
      });

      const moves = {};

      gameCollector.on('collect', async click => {
        if (moves[click.user.id]) return click.reply({ content: '❌ لقد اخترت بالفعل!', ephemeral: true });
        
        moves[click.user.id] = click.customId.replace('p_', '');
        await click.reply({ content: `✅ اخترت ${CHOICES[moves[click.user.id]].emoji}`, ephemeral: true });

        if (Object.keys(moves).length === 2) {
          gameCollector.stop('done');
        }
      });

      gameCollector.on('end', async (collected, reason) => {
        if (reason !== 'done') {
          return interaction.editReply({ content: '⏰ انتهى الوقت ولم يكمل اللاعبون اختياراتهم.', embeds: [], components: [] });
        }

        const p1Move = moves[userId];
        const p2Move = moves[opponent.id];
        let resultText = '';
        let winnerId = null;

        if (p1Move === p2Move) {
          resultText = `🤝 تعادل! كلاهما اختار ${CHOICES[p1Move].emoji}`;
        } else if (CHOICES[p1Move].beats === p2Move) {
          resultText = `🎉 الفائز هو ${interaction.member.displayName}!\n${CHOICES[p1Move].emoji} تهزم ${CHOICES[p2Move].emoji}`;
          winnerId = userId;
        } else {
          resultText = `🎉 الفائز هو ${opponent}!\n${CHOICES[p2Move].emoji} تهزم ${CHOICES[p1Move].emoji}`;
          winnerId = opponent.id;
        }

        const finalG = readGuild(guildId);
        if (winnerId) {
          const loserId = winnerId === userId ? opponent.id : userId;
          finalG.users[winnerId].balance += bet;
          finalG.users[loserId].balance -= bet;
          writeGuild(guildId, finalG);
          resultText += `\n💰 ربح الفائز: **${bet.toLocaleString()}** جواهر!`;
        }

        const finalEmbed = createStyledEmbed(interaction, '🏁 نتيجة التحدي', (winnerId ? COLORS.success : COLORS.warning))
          .setDescription(resultText)
          ;

        await interaction.editReply({ embeds: [finalEmbed], components: [] });
      });
    });
  },

  async executeSolo(interaction, userId, guildId, bet) {
    const choices = Object.keys(CHOICES);
    const botMove = choices[Math.floor(Math.random() * choices.length)];
    
    const embed = createStyledEmbed(interaction, '🪨 تحدي البوت', COLORS.info)
      .setDescription('اختر سلاحك الآن!')
      .setImage('https://i.postimg.cc/K8QBCQmS/download-1.gif');

    const row = new ActionRowBuilder().addComponents(
      choices.map(c => new ButtonBuilder().setCustomId(`solo_${c}`).setLabel(CHOICES[c].emoji + ' ' + CHOICES[c].label).setStyle(ButtonStyle.Secondary))
    );

    const msg = await (interaction.isButton() ? interaction.update({ embeds: [embed], components: [row], fetchReply: true }) : interaction.reply({ embeds: [embed], components: [row], fetchReply: true }));

    const collector = msg.createMessageComponentCollector({ filter: i => i.user.id === userId, time: 15000, max: 1 });

    collector.on('collect', async i => {
      const playerMove = i.customId.replace('solo_', '');
      let resultText = `أنت: ${CHOICES[playerMove].emoji} | البوت: ${CHOICES[botMove].emoji}\n\n`;
      let win = false;

      const g = readGuild(guildId);
      const u = g.users[userId];

      if (playerMove === botMove) {
        resultText += '🤝 تعادل!';
      } else if (CHOICES[playerMove].beats === botMove) {
        resultText += '🎉 فوز!';
        u.balance += 100;
        win = true;
      } else {
        resultText += '😢 خسارة!';
        u.balance = Math.max(0, u.balance - 50);
      }

      writeGuild(guildId, g);

      const resEmbed = createStyledEmbed(interaction, '🏁 النتيجة', (win ? COLORS.success : COLORS.error))
        .setDescription(resultText)
        .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()}` });

      const againRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('rps_again').setLabel('جولة أخرى 🔄').setStyle(ButtonStyle.Primary).setDisabled(true)
      );

      await i.update({ embeds: [resEmbed], components: [againRow] });

      setTimeout(() => {
        againRow.components[0].setDisabled(false);
        i.editReply({ components: [againRow] }).catch(() => {});
      }, 3000);
    });
  }
};
