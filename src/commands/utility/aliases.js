const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COLORS, DESIGN, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('aliases')
    .setDescription('📚 عرض الاختصارات العربية للأوامر بدون سلاش'),
  async execute(interaction) {
    const embed = createStyledEmbed(interaction, '📚 الاختصارات العربية', COLORS.royal)
      .addFields(
        { 
          name: '🎮 ألعاب التحدي وRPG', 
          value: `> \`العاب | ألعاب | gamesinfo\`\n> \`مزرعة | زرع | حصاد\`\n> \`دانجون | مغامرة | dg\`\n> \`دودة | ثعبان | snake\`\n> \`ذاكرة | memory\`\n> \`الغام | كنس | ms\``, 
          inline: true 
        },
        { 
          name: '💰 نظام الاقتصاد', 
          value: `> \`رصيد | فلوس | جواهر\`\n> \`يومي | راتب | هدية\`\n> \`عمل | شغل | work\`\n> \`متجر | سوق | shop\`\n> \`تحويل | دفع | pay\``, 
          inline: true 
        },
        { 
          name: '🕌 الروحانيات والأدوات', 
          value: `> \`اذكار | ذكر | adhkar\`\n> \`مستوى | رتبة | level\`\n> \`توب | متصدرين | top\``, 
          inline: false 
        },
        { 
          name: '🛠️ أدوات الإدارة والمساعدة', 
          value: `> \`قوانين | ترحيب | اوتورول\`\n> \`مساعدة | اوامر | help\`\n> \`افك | AFK | بنق | معلومات\``, 
          inline: false 
        }
      )
      .setFooter({ text: `نظام الاختصارات يهدف لتسريع استخدام أوامر ${config.SERVER_NAME}!` });
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
