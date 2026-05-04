const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, DESIGN, createStyledEmbed } = require('../../utils/embeds');
const config = require('../../config');

const WIDTH = 12;
const HEIGHT = 10;
const EMPTY = '⬛';
const SNAKE_BODY = '🟩';
const SNAKE_HEAD = '🐍';
const FOOD = '🍎';
const GOLDEN_FOOD = '🌟';
const OBSTACLE = '🧱';

const games = new Map();

module.exports = {
  aliases: ['دودة', 'ثعبان', 'snake'],
  data: new SlashCommandBuilder()
    .setName('snake')
    .setDescription('🐍 لعبة الدودة الملكية المتطورة')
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
    const difficulty = interaction.options.getString('difficulty') || 'normal';

    if (games.has(userId)) {
      return interaction.reply({ 
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.error)
            .setDescription('❌ لديك لعبة جارية بالفعل! أنهها أولاً.')
        ], 
        ephemeral: true 
      });
    }

    const game = {
      snake: [{ x: 5, y: 4 }, { x: 4, y: 4 }],
      food: { x: 0, y: 0 },
      goldenFood: null,
      obstacles: [],
      direction: { x: 1, y: 0 },
      score: 0,
      multiplier: difficulty === 'easy' ? 1 : (difficulty === 'normal' ? 1.5 : 2.5),
      gameOver: false,
      lastUpdate: Date.now(),
      difficulty
    };

    // Add random obstacles for normal and hard
    if (difficulty !== 'easy') {
      const obstacleCount = difficulty === 'normal' ? 3 : 7;
      for (let i = 0; i < obstacleCount; i++) {
        game.obstacles.push({
          x: Math.floor(Math.random() * WIDTH),
          y: Math.floor(Math.random() * HEIGHT)
        });
      }
    }

    spawnFood(game);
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
      time: 600000 // 10 minutes
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) {
        return i.reply({ content: '❌ هذه ليست لعبتك!', ephemeral: true });
      }

      const move = i.customId.split('_')[2];
      const newDir = { x: 0, y: 0 };

      if (move === 'w') newDir.y = -1;
      else if (move === 's') newDir.y = 1;
      else if (move === 'a') newDir.x = -1;
      else if (move === 'd') newDir.x = 1;

      // Prevent 180 degree turns
      if (game.snake.length > 1 && (newDir.x === -game.direction.x && newDir.y === -game.direction.y)) {
        // Do nothing, keep current direction
      } else {
        game.direction = newDir;
      }

      updateGame(game);

      if (game.gameOver) {
        collector.stop('game_over');
        const finalG = readGuild(guildId);
        finalG.users = finalG.users || {};
        const u = finalG.users[userId] || { balance: 0, xp: 0, level: 1 };
        
        const reward = Math.floor(game.score * 15 * game.multiplier);
        const xpReward = Math.floor(game.score * 8 * game.multiplier);
        u.balance += reward;
        u.xp += xpReward;
        
        writeGuild(guildId, finalG);
        games.delete(userId);

        const overEmbed = createStyledEmbed(interaction, '💀 كش ملك! انتهت اللعبة', COLORS.error)
          .setThumbnail(interaction.user.displayAvatarURL())
          .setDescription(`
          ${DESIGN.separator}
          🍎 التفاح المجموع: **${game.score}**
          🏆 الصعوبة: **${game.difficulty.toUpperCase()}**
          
          💰 الجائزة: **${reward.toLocaleString()}** 💎
          ✨ الخبرة: **+${xpReward}**
          ${DESIGN.separator}
          `)
          .setFooter({ text: `رصيدك الإجمالي: ${u.balance.toLocaleString()} 💎` });

        return i.update({ embeds: [overEmbed], components: [] });
      }

      const updatedEmbed = createGameEmbed(interaction, game);
      await i.update({ embeds: [updatedEmbed] }).catch(() => {});
    });

    collector.on('end', (collected, reason) => {
      games.delete(userId);
      if (reason === 'time') {
        interaction.editReply({ 
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.dark)
              .setDescription('⌛ انتهى وقت اللعبة التلقائي.')
          ], 
          components: [] 
        }).catch(() => {});
      }
    });
  }
};

function spawnFood(game) {
  let newFood;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * WIDTH),
      y: Math.floor(Math.random() * HEIGHT)
    };
    const onSnake = game.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    const onObstacle = game.obstacles.some(o => o.x === newFood.x && o.y === newFood.y);
    if (!onSnake && !onObstacle) break;
  }
  game.food = newFood;

  // Chance for Golden Food
  if (Math.random() < 0.15) {
    while (true) {
      game.goldenFood = {
        x: Math.floor(Math.random() * WIDTH),
        y: Math.floor(Math.random() * HEIGHT)
      };
      const onSnake = game.snake.some(segment => segment.x === game.goldenFood.x && segment.y === game.goldenFood.y);
      const onFood = game.goldenFood.x === game.food.x && game.goldenFood.y === game.food.y;
      const onObstacle = game.obstacles.some(o => o.x === game.goldenFood.x && o.y === game.goldenFood.y);
      if (!onSnake && !onFood && !onObstacle) break;
    }
  } else {
    game.goldenFood = null;
  }
}

function updateGame(game) {
  const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };

  // Wall collision
  if (head.x < 0 || head.x >= WIDTH || head.y < 0 || head.y >= HEIGHT) {
    game.gameOver = true;
    return;
  }

  // Self collision
  if (game.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
    game.gameOver = true;
    return;
  }

  // Obstacle collision
  if (game.obstacles.some(o => o.x === head.x && o.y === head.y)) {
    game.gameOver = true;
    return;
  }

  game.snake.unshift(head);

  // Food collision
  if (head.x === game.food.x && head.y === game.food.y) {
    game.score++;
    spawnFood(game);
  } else if (game.goldenFood && head.x === game.goldenFood.x && head.y === game.goldenFood.y) {
    game.score += 5;
    game.goldenFood = null;
  } else {
    game.snake.pop();
  }
}

function createGameEmbed(interaction, game) {
  let board = '';
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const isHead = game.snake[0].x === x && game.snake[0].y === y;
      const isBody = game.snake.some(s => s.x === x && s.y === y);
      const isFood = game.food.x === x && game.food.y === y;
      const isGolden = game.goldenFood && game.goldenFood.x === x && game.goldenFood.y === y;
      const isObstacle = game.obstacles.some(o => o.x === x && o.y === y);

      if (isHead) board += SNAKE_HEAD;
      else if (isBody) board += SNAKE_BODY;
      else if (isFood) board += FOOD;
      else if (isGolden) board += GOLDEN_FOOD;
      else if (isObstacle) board += OBSTACLE;
      else board += EMPTY;
    }
    board += '\n';
  }

  const diffColor = game.difficulty === 'easy' ? COLORS.success : (game.difficulty === 'normal' ? COLORS.primary : COLORS.error);

  return createStyledEmbed(interaction, '🐍 الدودة الملكية Pro', diffColor)
    .setAuthor({ name: 'نظام الألعاب الملكي', iconURL: interaction.user.displayAvatarURL() })
    .setDescription(`
    ${DESIGN.thin_separator}
    🍎 النتيجة: **${game.score}** | 🏆 الصعوبة: **${game.difficulty.toUpperCase()}**
    🌟 الذهبية: **+5** | 🧱 الجدران: **قاتلة**
    ${DESIGN.thin_separator}
    
    ${board}
    `)
    .setFooter({ text: 'استخدم الأزرار للتنقل • الجدران تظهر في الصعوبات العالية!' });
}

function createControls() {
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('snake_move_empty1').setLabel('\u200b').setStyle(ButtonStyle.Secondary).setDisabled(true),
    new ButtonBuilder().setCustomId('snake_move_w').setLabel('🔼').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('snake_move_empty2').setLabel('\u200b').setStyle(ButtonStyle.Secondary).setDisabled(true)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('snake_move_a').setLabel('◀️').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('snake_move_s').setLabel('🔽').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('snake_move_d').setLabel('▶️').setStyle(ButtonStyle.Primary)
  );

  return [row1, row2];
}
