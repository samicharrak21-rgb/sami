const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { COLORS, DESIGN, getRandomGif } = require('../../utils/embeds');
const { truth, dare } = require('../../data/tod');

module.exports = {
  aliases: ['tod', 'صراحة', 'حقيقة', 'جرأة', 'فعالية'],
  data: new SlashCommandBuilder()
    .setName('tod')
    .setDescription('🎲 لعبة حقيقة أم جرأة (Truth or Dare)')
    .addUserOption(option => 
      option.setName('target')
        .setDescription('تحدي شخص معين')
        .setRequired(false)),
  
  async execute(interaction) {
    const target = interaction.options.getUser('target');
    const player = target || interaction.user;
    
    const embed = new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle('🎲 لعبة: حقيقة أم جرأة؟')
      .setThumbnail(getRandomGif('games'))
      .setDescription(`${DESIGN.thin_separator}\nالدور الآن على: **${player.username}**\n${DESIGN.thin_separator}\n\nاختر طريقك يا بطل، فهل ستكشف الحقيقة أم ستواجه الجرأة؟\n\n${DESIGN.bullet} **حقيقة (Truth)**: سؤال قد يكون محرجاً أو عميقاً.\n${DESIGN.bullet} **جرأة (Dare)**: تحدٍ قد يكون مضحكاً أو غريباً.`)
      .setFooter({ text: 'لديك 30 ثانية للاختيار!', iconURL: player.displayAvatarURL() });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('tod_truth')
        .setLabel('حقيقة 🗣️')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('tod_dare')
        .setLabel('جرأة 🔥')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('tod_random')
        .setLabel('عشوائي ❓')
        .setStyle(ButtonStyle.Secondary)
    );

    const msg = await interaction.reply({ 
      content: target ? `🔔 <@${target.id}>، لقد تم تحديك!` : null,
      embeds: [embed], 
      components: [row],
      fetchReply: true
    });

    const collector = msg.createMessageComponentCollector({ 
      componentType: ComponentType.Button, 
      time: 30000 
    });

    collector.on('collect', async i => {
      if (i.user.id !== player.id) {
        return i.reply({ content: `❌ هذا الدور مخصص لـ **${player.username}** فقط!`, ephemeral: true });
      }

      if (i.customId === 'tod_back') {
        return i.update({ embeds: [embed], components: [row] });
      }

      let type = i.customId;
      if (type === 'tod_random') {
        type = Math.random() > 0.5 ? 'tod_truth' : 'tod_dare';
      }

      const isTruth = type === 'tod_truth';
      const list = isTruth ? truth : dare;
      const question = list[Math.floor(Math.random() * list.length)];

      const resultEmbed = new EmbedBuilder()
        .setColor(isTruth ? COLORS.info : COLORS.error)
        .setTitle(isTruth ? '🗣️ الحقيقة كُشفت!' : '🔥 تحدي الجرأة!')
        .setThumbnail(getRandomGif(isTruth ? 'thinking' : 'action'))
        .setDescription(`${DESIGN.thin_separator}\n**المطلوب من ${player.username}:**\n\n${DESIGN.arrow} ${question}\n\n${DESIGN.thin_separator}`)
        .setFooter({ text: `تم الاختيار بواسطة: ${player.username}`, iconURL: player.displayAvatarURL() });

      const backRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('tod_back')
          .setLabel('رجوع 🔙')
          .setStyle(ButtonStyle.Secondary)
      );

      await i.update({ embeds: [resultEmbed], components: [backRow] });
    });

    collector.on('end', (collected, reason) => {
      if (reason === 'time' && collected.size === 0) {
        interaction.editReply({ 
          content: `⏰ انتهى الوقت! يبدو أن **${player.username}** خائف جداً للاختيار...`, 
          components: [] 
        }).catch(() => {});
      }
    });
  }
};
