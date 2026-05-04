const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, DESIGN } = require('../../utils/embeds');
const config = require('../../config');

const EMOJIS = ['🦁', '🐯', '🦒', '🦊', '🐻', '🐨', '🐼', '🐹', '🐰', '🐭', '🐸', '🐧', '🦆', '🦉', '🦇', '🐺'];

module.exports = {
  aliases: ['ذاكرة', 'memory'],
  data: new SlashCommandBuilder()
    .setName('memory')
    .setDescription('🧠 اختبار الذاكرة: اعثر على جميع الأزواج المتطابقة!'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const guildId = interaction.guild.id;

    // Select 8 random emojis and double them to make 16 (4x4 grid)
    const selectedEmojis = EMOJIS.sort(() => 0.5 - Math.random()).slice(0, 8);
    const board = [...selectedEmojis, ...selectedEmojis].sort(() => 0.5 - Math.random());
    
    const game = {
      board,
      revealed: Array(16).fill(false),
      matched: Array(16).fill(false),
      selection: [],
      moves: 0,
      pairsFound: 0,
      startTime: Date.now()
    };

    const embed = createGameEmbed(interaction, game);
    const rows = createRows(game);

    const msg = await interaction.reply({
      embeds: [embed],
      components: rows,
      fetchReply: true
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 300000 // 5 minutes
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) return i.reply({ content: '❌ هذه ليست لعبتك!', ephemeral: true });

      const index = parseInt(i.customId.split('_')[1]);
      
      if (game.matched[index] || game.selection.includes(index)) {
        return i.reply({ content: '❌ هذه البطاقة مكشوفة بالفعل!', ephemeral: true });
      }

      game.selection.push(index);
      game.revealed[index] = true;

      if (game.selection.length === 2) {
        game.moves++;
        const [first, second] = game.selection;
        
        if (game.board[first] === game.board[second]) {
          game.matched[first] = true;
          game.matched[second] = true;
          game.pairsFound++;
          game.selection = [];
          
          if (game.pairsFound === 8) {
            collector.stop('win');
            return;
          }
        } else {
          // Temporarily show the second card, then hide both
          await i.update({
            components: createRows(game)
          });

          return setTimeout(async () => {
            game.revealed[first] = false;
            game.revealed[second] = false;
            game.selection = [];
            
            await interaction.editReply({
              embeds: [createGameEmbed(interaction, game)],
              components: createRows(game)
            }).catch(() => {});
          }, 1500);
        }
      }

      await i.update({
        embeds: [createGameEmbed(interaction, game)],
        components: createRows(game)
      });
    });

    collector.on('end', async (collected, reason) => {
      if (reason === 'win') {
        const timeTaken = Math.floor((Date.now() - game.startTime) / 1000);
        const reward = Math.max(100, 1000 - (game.moves * 10) - (timeTaken * 2));
        const xp = Math.max(50, 300 - game.moves * 5);

        const g = readGuild(guildId);
        g.users = g.users || {};
        const u = g.users[userId] || { balance: 0, xp: 0, level: 1 };
        u.balance += reward;
        u.xp += xp;
        writeGuild(guildId, g);

        const winEmbed = new EmbedBuilder()
          .setColor(COLORS.success)
          .setTitle('🎉 عبقري! لقد فزت')
          .setThumbnail(interaction.user.displayAvatarURL())
          .setDescription(`
          ${DESIGN.separator}
          لقد عثرت على جميع الأزواج بنجاح!
          
          📊 الحركات: **${game.moves}**
          ⏱️ الوقت: **${timeTaken} ثانية**
          
          💰 الجائزة: **${reward.toLocaleString()}** 💎
          ✨ الخبرة: **+${xp}**
          ${DESIGN.separator}
          `)
          .setFooter({ text: `رصيدك: ${u.balance.toLocaleString()} 💎` });

        await interaction.editReply({ embeds: [winEmbed], components: [] }).catch(() => {});
      } else if (reason === 'time') {
        interaction.editReply({ 
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.dark)
              .setDescription('⌛ انتهى وقت اللعبة.')
          ], 
          components: [] 
        }).catch(() => {});
      }
    });
  }
};

function createGameEmbed(interaction, game) {
  return new EmbedBuilder()
    .setColor(COLORS.royal)
    .setAuthor({ name: 'نظام الألعاب الملكي', iconURL: interaction.user.displayAvatarURL() })
    .setTitle('🧠 تحدي الذاكرة Pro')
    .setDescription(`
    ${DESIGN.thin_separator}
    اعثر على الأزواج المتطابقة من خلال النقر على البطاقات.
    
    📊 الحركات: **${game.moves}**
    🧩 الأزواج: **${game.pairsFound}/8**
    ${DESIGN.thin_separator}
    `)
    .setFooter({ text: 'ركز جيداً واحفظ أماكن الرموز لتربح المزيد!' });
}

function createRows(game) {
  const rows = [];
  for (let i = 0; i < 4; i++) {
    const row = new ActionRowBuilder();
    for (let j = 0; j < 4; j++) {
      const index = i * 4 + j;
      const btn = new ButtonBuilder()
        .setCustomId(`mem_${index}`)
        .setStyle(game.matched[index] ? ButtonStyle.Success : (game.revealed[index] ? ButtonStyle.Primary : ButtonStyle.Secondary))
        .setLabel(game.revealed[index] || game.matched[index] ? game.board[index] : '❓')
        .setDisabled(game.matched[index] || game.revealed[index]);
      row.addComponents(btn);
    }
    rows.push(row);
  }
  return rows;
}
