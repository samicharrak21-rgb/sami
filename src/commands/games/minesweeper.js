const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, DESIGN } = require('../../utils/embeds');
const config = require('../../config');

const WIDTH = 9;
const HEIGHT = 9;
const MINES = 10;

const EMOJIS = {
  mine: '💣',
  flag: '🚩',
  hidden: '⬛',
  0: '🟦',
  1: '1️⃣',
  2: '2️⃣',
  3: '3️⃣',
  4: '4️⃣',
  5: '5️⃣',
  6: '6️⃣',
  7: '7️⃣',
  8: '8️⃣'
};

const games = new Map();

module.exports = {
  aliases: ['الغام', 'كنس', 'minesweeper', 'ms'],
  data: new SlashCommandBuilder()
    .setName('minesweeper')
    .setDescription('💣 لعبة كنس الألغام الاحترافية')
    .addStringOption(opt => 
      opt.setName('difficulty')
        .setDescription('مستوى الصعوبة')
        .addChoices(
          { name: 'سهل (Easy)', value: 'easy' },
          { name: 'متوسط (Normal)', value: 'normal' },
          { name: 'صعب (Hard)', value: 'hard' }
        )),

  async execute(interaction) {
    const userId = interaction.user.id;
    const guildId = interaction.guild.id;
    const difficulty = interaction.options.getString('difficulty') || 'easy';

    if (games.has(userId)) {
      return interaction.reply({ 
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.error)
            .setDescription('❌ لديك مهمة تطهير جارية بالفعل!')
        ], 
        ephemeral: true 
      });
    }

    const settings = {
      easy: { w: 7, h: 7, mines: 6, multiplier: 1 },
      normal: { w: 9, h: 9, mines: 12, multiplier: 2 },
      hard: { w: 10, h: 10, mines: 20, multiplier: 4 }
    };

    const s = settings[difficulty];
    const game = {
      width: s.w,
      height: s.h,
      mineCount: s.mines,
      board: [],
      revealed: [],
      flags: [],
      gameOver: false,
      win: false,
      multiplier: s.multiplier,
      startTime: Date.now()
    };

    // Initialize board
    for (let y = 0; y < game.height; y++) {
      game.board[y] = Array(game.width).fill(0);
      game.revealed[y] = Array(game.width).fill(false);
      game.flags[y] = Array(game.width).fill(false);
    }

    // Place mines
    let placed = 0;
    while (placed < game.mineCount) {
      const x = Math.floor(Math.random() * game.width);
      const y = Math.floor(Math.random() * game.height);
      if (game.board[y][x] !== -1) {
        game.board[y][x] = -1;
        placed++;
      }
    }

    // Calculate numbers
    for (let y = 0; y < game.height; y++) {
      for (let x = 0; x < game.width; x++) {
        if (game.board[y][x] === -1) continue;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy, nx = x + dx;
            if (ny >= 0 && ny < game.height && nx >= 0 && nx < game.width && game.board[ny][nx] === -1) {
              count++;
            }
          }
        }
        game.board[y][x] = count;
      }
    }

    games.set(userId, game);

    const embed = createGameEmbed(interaction, game);
    const rows = createControls();

    const msg = await interaction.reply({
      embeds: [embed],
      components: rows,
      fetchReply: true
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 600000
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) return i.reply({ content: '❌ هذه ليست منطقتك!', ephemeral: true });

      if (i.customId === 'ms_reveal_prompt') {
        return i.reply({ 
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.info)
              .setTitle('💡 كيف تلعب؟')
              .setDescription(`
              1. انقر على **إدخال حركة**.
              2. أدخل رقم العمود (X) والصف (Y).
              3. اكتب **كشف** لفتح المربع، أو **علم** لوضع علامة لغم.
              
              🏆 الهدف هو كشف جميع المربعات الآمنة دون تفجير لغم!
              `)
          ], 
          ephemeral: true 
        });
      }

      if (i.customId === 'ms_action') {
        const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
        const modal = new ModalBuilder()
          .setCustomId('ms_modal')
          .setTitle('تكتيكات التطهير');

        const xInput = new TextInputBuilder()
          .setCustomId('ms_x')
          .setLabel('العمود (X)')
          .setPlaceholder(`1 - ${game.width}`)
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const yInput = new TextInputBuilder()
          .setCustomId('ms_y')
          .setLabel('الصف (Y)')
          .setPlaceholder(`1 - ${game.height}`)
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const actionInput = new TextInputBuilder()
          .setCustomId('ms_act')
          .setLabel('الإجراء (كشف/علم)')
          .setPlaceholder('كشف أو علم')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        modal.addComponents(
          new ActionRowBuilder().addComponents(xInput),
          new ActionRowBuilder().addComponents(yInput),
          new ActionRowBuilder().addComponents(actionInput)
        );

        await i.showModal(modal);

        const submitted = await i.awaitModalSubmit({ time: 60000 }).catch(() => null);
        if (submitted) {
          const x = parseInt(submitted.fields.getTextInputValue('ms_x')) - 1;
          const y = parseInt(submitted.fields.getTextInputValue('ms_y')) - 1;
          const act = submitted.fields.getTextInputValue('ms_act');

          if (isNaN(x) || isNaN(y) || x < 0 || x >= game.width || y < 0 || y >= game.height) {
            return submitted.reply({ content: '❌ إحداثيات غير صحيحة خارج حدود الخريطة!', ephemeral: true });
          }

          if (act.includes('علم')) {
            game.flags[y][x] = !game.flags[y][x];
          } else {
            if (game.board[y][x] === -1) {
              game.gameOver = true;
            } else {
              reveal(game, x, y);
              checkWin(game);
            }
          }

          if (game.gameOver || game.win) {
            collector.stop();
            const reward = game.win ? Math.floor(game.mineCount * 50 * game.multiplier) : 0;
            const xp = game.win ? Math.floor(game.mineCount * 20 * game.multiplier) : 10;

            const finalG = readGuild(guildId);
            finalG.users = finalG.users || {};
            const u = finalG.users[userId] || { balance: 0, xp: 0, level: 1 };
            u.balance += reward;
            u.xp += xp;
            writeGuild(guildId, finalG);

            const endEmbed = new EmbedBuilder()
              .setColor(game.win ? COLORS.success : COLORS.error)
              .setTitle(game.win ? `${DESIGN.crown} انتصار ساحق!` : '💥 انفجار كارثي!')
              .setDescription(`
              ${DESIGN.separator}
              ${game.win ? 'لقد قمت بتطهير حقل الألغام بالكامل بنجاح!' : 'لسوء الحظ، لقد تعثرت في لغم مخفي!'}
              
              💰 الجائزة: **${reward.toLocaleString()}** 💎
              ✨ الخبرة: **+${xp}**
              ${DESIGN.separator}
              `)
              .setFooter({ text: `رصيدك النهائي: ${u.balance.toLocaleString()} 💎` });

            await submitted.update({ embeds: [endEmbed], components: [] });
            games.delete(userId);
          } else {
            const updatedEmbed = createGameEmbed(interaction, game);
            await submitted.update({ embeds: [updatedEmbed] });
          }
        }
      }
    });
  }
};

function reveal(game, x, y) {
  if (x < 0 || x >= game.width || y < 0 || y >= game.height || game.revealed[y][x] || game.flags[y][x]) return;
  game.revealed[y][x] = true;
  if (game.board[y][x] === 0) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        reveal(game, x + dx, y + dy);
      }
    }
  }
}

function checkWin(game) {
  let unrevealedSafe = 0;
  for (let y = 0; y < game.height; y++) {
    for (let x = 0; x < game.width; x++) {
      if (game.board[y][x] !== -1 && !game.revealed[y][x]) unrevealedSafe++;
    }
  }
  if (unrevealedSafe === 0) game.win = true;
}

function createGameEmbed(interaction, game) {
  let boardStr = '   ';
  for (let x = 1; x <= game.width; x++) boardStr += `${x} `;
  boardStr += '\n';

  for (let y = 0; y < game.height; y++) {
    boardStr += `${y + 1} `;
    if (y + 1 < 10) boardStr += ' ';
    for (let x = 0; x < game.width; x++) {
      if (game.revealed[y][x]) {
        boardStr += game.board[y][x] === -1 ? EMOJIS.mine : EMOJIS[game.board[y][x]];
      } else if (game.flags[y][x]) {
        boardStr += EMOJIS.flag;
      } else {
        boardStr += EMOJIS.hidden;
      }
    }
    boardStr += '\n';
  }

  return new EmbedBuilder()
    .setColor(COLORS.dark)
    .setAuthor({ name: 'نظام الألعاب الملكي', iconURL: interaction.user.displayAvatarURL() })
    .setTitle('💣 كنس الألغام Pro')
    .setDescription(`
    ${DESIGN.thin_separator}
    🚩 الألغام المتبقية: **${game.mineCount}** | 🏆 الصعوبة: **${game.multiplier}x**
    
    \`\`\`
    ${boardStr}
    \`\`\`
    ${DESIGN.thin_separator}
    `)
    .setFooter({ text: 'استخدم التكتيك العسكري لكشف المنطقة بحذر!' });
}

function createControls() {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ms_action').setLabel('تكتيك 🎮').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('ms_reveal_prompt').setLabel('مساعدة 💡').setStyle(ButtonStyle.Secondary)
  );
  return [row];
}
