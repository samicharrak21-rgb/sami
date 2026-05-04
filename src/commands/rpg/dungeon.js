const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, ThreadAutoArchiveDuration, StringSelectMenuBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, DESIGN, getRandomGif, createStyledEmbed, createProgressBar } = require('../../utils/embeds');
const { ENEMIES, BOSSES, STAGES, RPG_CLASSES, RPG_RACES, SHOP_ITEMS } = require('../../data/rpg');
const config = require('../../config');

module.exports = {
  aliases: ['دانجون', 'مغامرة', 'دالجن', 'dg', 'dungeon'],
  data: new SlashCommandBuilder()
    .setName('dungeon')
    .setDescription('🏰 نظام الدانجون المتقدم - مغامرات في فروع خاصة وقوائم انتظار')
    .addSubcommand(sub =>
      sub.setName('start')
        .setDescription('⚔️ بدء مغامرة (فردية أو جماعية)')
        .addIntegerOption(opt => opt.setName('level').setDescription('مستوى الدانجون (1-100)').setMinValue(1).setMaxValue(100)))
    .addSubcommand(sub =>
      sub.setName('top')
        .setDescription('🏆 قائمة متصدري الدانجون')),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const sub = interaction.options?.getSubcommand(false) || 'start';
    
    const g = readGuild(guildId);
    g.users = g.users || {};
    if (!g.users[userId]) g.users[userId] = { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1 };
    const u = g.users[userId];

    if (sub === 'top') {
      const topPlayers = Object.entries(g.users)
        .sort(([, a], [, b]) => (b.dungeon_wins || 0) - (a.dungeon_wins || 0))
        .slice(0, 10);

      const embed = new EmbedBuilder()
        .setColor(COLORS.gold)
        .setTitle(`${DESIGN.crown} أبطال الدانجون الأساطير`)
        .setDescription(topPlayers.length > 0 
          ? topPlayers.map(([id, data], i) => {
              const rankEmoji = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${DESIGN.bullet}`;
              return `${rankEmoji} <@${id}> — **${data.dungeon_wins || 0}** انتصار`;
            }).join('\n' + DESIGN.thin_separator + '\n')
          : 'لا يوجد أبطال في القائمة حالياً!');

      return interaction.reply({ embeds: [embed] });
    }

    const dungeonLevel = interaction.options?.getInteger('level') || u.last_dungeon_level || 1;
    const stage = STAGES.find(s => s.id === Math.ceil(dungeonLevel / 2)) || STAGES[0];
    const difficultyName = dungeonLevel < 20 ? 'سهل' : dungeonLevel < 50 ? 'متوسط' : dungeonLevel < 80 ? 'صعب' : 'أسطوري';

    if (u.level < (dungeonLevel * 0.8)) {
      return interaction.reply({ 
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.error)
            .setTitle(`${DESIGN.locked} دخول ممنوع`)
            .setDescription(`عذراً، مستواك الحالي (**${u.level}**) ضعيف جداً لدخول مستوى دانجون **${dungeonLevel}**.\n\n${DESIGN.arrow} المستوى المطلوب التقريبي: **${Math.ceil(dungeonLevel * 0.8)}**`)
        ], 
        ephemeral: true 
      });
    }

    // Unified Entry Choice
    const entryEmbed = createStyledEmbed(interaction, `🏰 الدانجون: ${dungeonLevel}`, COLORS.info)
      .setThumbnail(getRandomGif('dungeon_intro'))
      .setDescription(`${DESIGN.thin_separator}\nالصعوبة: **${difficultyName}**\nالمرحلة: **${stage.name}**\n${DESIGN.thin_separator}`)
      .setImage(stage.image);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('dg_solo').setLabel('مغامرة فردية 👤').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('dg_party').setLabel('مغامرة جماعية 👥').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('dg_cancel').setLabel('إلغاء ❌').setStyle(ButtonStyle.Secondary)
    );

    const msg = await interaction.reply({ embeds: [entryEmbed], components: [row], fetchReply: true });
    const collector = msg.createMessageComponentCollector({ time: 60000 });

    collector.on('collect', async i => {
      if (i.user.id !== userId) return i.reply({ content: '❌ هذه ليست مغامرتك!', ephemeral: true });
      
      if (i.customId === 'dg_cancel') {
        await i.update({ content: '❌ تم إلغاء الدخول.', embeds: [], components: [] });
        return collector.stop();
      }

      if (i.customId === 'dg_solo') {
        collector.stop();
        return this.runLobby(i, userId, guildId, stage, dungeonLevel);
      }

      if (i.customId === 'dg_party') {
        collector.stop();
        return this.runPartyLobby(i, userId, guildId, stage, dungeonLevel);
      }
    });
  },

  async runLobby(interaction, userId, guildId, stage, dungeonLevel) {
    // Confirmation for Solo
    const lobbyEmbed = createStyledEmbed(interaction, `👤 استعداد للمغامرة: مستوى ${dungeonLevel}`, COLORS.info)
      .setDescription(`${DESIGN.thin_separator}\nسيتم فتح فرع خاص لك الآن.\n\n**المرحلة:** ${stage.name}\n**الحالة:** في انتظار التأكيد...\n${DESIGN.thin_separator}`);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('dg_enter').setLabel('دخول 🚪').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('dg_cancel').setLabel('تراجع ❌').setStyle(ButtonStyle.Secondary)
    );

    await interaction.update({ embeds: [lobbyEmbed], components: [row] });
    const msg = await interaction.fetchReply();
    const collector = msg.createMessageComponentCollector({ time: 30000 });

    collector.on('collect', async i => {
      if (i.user.id !== userId) return;
      if (i.customId === 'dg_cancel') return i.update({ content: '❌ تم الإلغاء.', embeds: [], components: [] });

      if (i.customId === 'dg_enter') {
        await i.update({ content: '⚙️ يتم فتح الدهليز...', embeds: [], components: [] });
        collector.stop();
        // ...
        const thread = await interaction.channel.threads.create({
          name: `🏰-مستوى-${dungeonLevel}-${interaction.user.username}`,
          autoArchiveDuration: ThreadAutoArchiveDuration.OneHour,
          reason: 'Solo Dungeon',
        }).catch(() => null);

        if (!thread) return interaction.followUp({ content: '❌ فشل في فتح فرع!', ephemeral: true });
        await thread.members.add(userId);
        return this.runSoloDungeon(thread, userId, guildId, stage, interaction.user, dungeonLevel);
      }
    });
  },

  async runSoloDungeon(thread, userId, guildId, stage, userObj, dungeonLevel) {
    const g = readGuild(guildId);
    const u = g.users[userId];
    const playerClass = RPG_CLASSES[u.class || 'warrior'] || RPG_CLASSES.warrior;
    
    // Integrate Shop Gear
    const weaponBonus = u.equipment?.weapons?.atk || 0;
    const armorBonus = u.equipment?.armor?.hp || 0;
    const purchasedSkills = u.inventory?.skills || []; // Array of skill IDs

    const playerRace = RPG_RACES[u.race || 'human'] || RPG_RACES.human;
    const raceSkills = playerRace.skills || [];

    let player = {
      name: userObj.username,
      hp: 100 + (u.level * 25) + (u.hp_bonus || 0) + armorBonus,
      maxHp: 100 + (u.level * 25) + (u.hp_bonus || 0) + armorBonus,
      atk: 15 + (u.level * 6) + (u.atk_bonus || 0) + weaponBonus,
      potions: 3,
      tempBuff: 1,
      nextReduction: 0,
      skills: [
        ...raceSkills,
        ...purchasedSkills.map(id => SHOP_ITEMS.skills.find(s => s.id === id)).filter(s => s)
      ]
    };

    if (playerClass.bonus) {
      player.maxHp = Math.floor(player.maxHp * (playerClass.bonus.hp || 1));
      player.hp = player.maxHp;
      player.atk = Math.floor(player.atk * (playerClass.bonus.atk || 1));
    }

    const stageEnemies = ENEMIES.filter(e => e.stage === stage.id);
    let currentWave = 1;
    // Power scaling: levels 1-100
    const dungeonScale = 1 + (dungeonLevel - 1) * 0.15; // 15% increase per level
    
    let enemy = {...stageEnemies[Math.floor(Math.random() * stageEnemies.length)]};
    enemy.maxHp = Math.floor(enemy.hp * dungeonScale);
    enemy.hp = enemy.maxHp;
    enemy.atk = Math.floor(enemy.atk * dungeonScale);
    
    let combatLog = [`${DESIGN.sparkles} دخلت المستوى **${dungeonLevel}**! (الموجة ${currentWave})`];
    let isCamping = false;

    const updateEmbed = async (enemy, isBoss = false) => {
      const enemyHpBar = createProgressBar(Math.max(0, enemy.hp), enemy.maxHp || enemy.hp);
      
      const embed = createStyledEmbed(thread, ' ', isBoss ? COLORS.error : (isCamping ? COLORS.success : COLORS.primary))
        .setTitle(isBoss ? `👑 زعيم المستوى ${dungeonLevel}: ${enemy.name}` : (isCamping ? '⛺ استراحة' : `⚔️ موجة ${currentWave} (مستوى ${dungeonLevel}): ${enemy.name}`))
        .setThumbnail(userObj.displayAvatarURL({ dynamic: true }))
        .setImage(isCamping ? getRandomGif('dungeon_wait') : (enemy.image || getRandomGif(isBoss ? 'boss' : 'monster')))
        .setDescription(`${DESIGN.thin_separator}\n${combatLog.slice(-5).join('\n')}\n${DESIGN.thin_separator}`)
        .addFields(
          { name: `👤 ${player.name}`, value: `❤️ \`[${player.hp}/${player.maxHp}]\` | ⚔️ \`${player.atk}\` | 🧪 \`${player.potions}\``, inline: false },
          { name: isCamping ? '📋 الحالة' : `${enemy.emoji} ${enemy.name}`, value: isCamping ? 'استعادة طاقة...' : `❤️ \`${enemyHpBar}\` \`[${Math.max(0, enemy.hp)}]\` | ⚔️ \`${enemy.atk}\``, inline: false }
        )
        .setFooter({ text: `مستوى الدانجون: ${dungeonLevel} • كلما تعمقت زادت المكافآت!` });

      const row = new ActionRowBuilder();
      if (isCamping) {
        row.addComponents(
          new ButtonBuilder().setCustomId('dg_resume').setLabel('مواصلة ⚔️').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('dg_shop').setLabel('متجر 🛒').setStyle(ButtonStyle.Primary)
        );
      } else {
        row.addComponents(
          new ButtonBuilder().setCustomId('dg_atk').setLabel('هجوم ⚔️').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId('dg_skills').setLabel('مهارات ✨').setStyle(ButtonStyle.Primary),
          new ButtonBuilder().setCustomId('dg_heal').setLabel('شفاء 🧪').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('dg_withdraw').setLabel('انسحاب 🏳️').setStyle(ButtonStyle.Secondary)
        );
      }
      return { embeds: [embed], components: [row] };
    };

    const msg = await thread.send(await updateEmbed(enemy));
    const collector = msg.createMessageComponentCollector({ time: 1800000 });
    const activeInteractions = new Set();

    collector.on('collect', async i => {
      if (i.user.id !== userId) return;
      if (activeInteractions.has(userId)) return i.deferUpdate().catch(() => {});
      activeInteractions.add(userId);

      try {
        if (i.customId === 'dg_withdraw') return collector.stop('withdraw');
        
        if (i.customId === 'dg_shop') {
          const potion = SHOP_ITEMS.potions[0]; // Minor health potion
          if (u.balance < potion.price) {
            activeInteractions.delete(userId);
            return i.reply({ content: `❌ لا تملك ثمن الجرعة (${potion.price} 💎)!`, ephemeral: true });
          }
          
          u.balance -= potion.price;
          player.potions++;
          writeGuild(guildId, g);
          combatLog.push(`🛒 اشتريت **${potion.name}** من تاجر المخيم!`);
          return i.update(await updateEmbed(enemy, currentWave % 5 === 0));
        }

        if (i.customId === 'dg_resume') {
          isCamping = false;
          combatLog.push('⛺ طويت الخيمة وواصلت!');
          return i.update(await updateEmbed(enemy, currentWave % 5 === 0));
        }

        if (i.customId === 'dg_back_combat') {
          return i.update(await updateEmbed(enemy, currentWave % 5 === 0));
        }

        if (i.customId === 'dg_skills') {
          if (player.skills.length === 0) {
            activeInteractions.delete(userId);
            return i.reply({ content: '❌ لا تملك أي مهارات! يمكنك شراء مهارات من المتجر `!shop`.', ephemeral: true });
          }
          const skillMenu = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('use_skill')
              .setPlaceholder('✨ اختر مهارة لتنفيذها...')
              .addOptions(player.skills.map(s => ({ label: s.name, value: s.id, description: s.desc, emoji: s.emoji })))
          );
          const backRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('dg_back_combat').setLabel('رجوع 🔙').setStyle(ButtonStyle.Secondary)
          );
          return i.update({ components: [skillMenu, backRow] });
        }

        // Handle Skill Usage
        if (i.isStringSelectMenu() && i.customId === 'use_skill') {
          const skill = player.skills.find(s => s.id === i.values[0]);
          let logMsg = `${skill.emoji} استخدمت **${skill.name}**`;
          
          if (skill.type === 'buff') {
            player.tempBuff = (player.tempBuff || 1) * (skill.multiplier || 1.0);
            player.nextReduction = skill.reduction || 0;
            logMsg += ` وزاد ضررك القادم!`;
          } else if (skill.type === 'heal') {
            const heal = Math.floor(player.maxHp * (skill.percentage || 0.4));
            player.hp = Math.min(player.maxHp, player.hp + heal);
            logMsg += ` واستعدت **${heal}** صحة!`;
          } else if (skill.type === 'lifesteal') {
            const multiplier = (player.tempBuff || 1) * (skill.multiplier || 1.0);
            const dmg = Math.floor(player.atk * multiplier);
            const heal = Math.floor(dmg * (skill.heal || 0.2));
            enemy.hp -= dmg;
            player.hp = Math.min(player.maxHp, player.hp + heal);
            logMsg += ` وسببت **${dmg}** ضرر واستعدت **${heal}** صحة!`;
            player.tempBuff = 1;
          } else {
            const multiplier = (player.tempBuff || 1) * (skill.multiplier || 1.0);
            const dmg = Math.floor(player.atk * multiplier);
            enemy.hp -= dmg;
            logMsg += ` وسببت **${dmg}** ضرر!`;
            player.tempBuff = 1; // Reset buff after attack
            
            if (skill.selfDamage) {
              const sDmg = Math.floor(player.maxHp * skill.selfDamage);
              player.hp -= sDmg;
              logMsg += ` (تلقيت **${sDmg}** ضرر ارتدادي)`;
            }
          }
          
          combatLog.push(logMsg);
          
          if (enemy.hp > 0) {
            let eDmg = Math.max(1, enemy.atk + Math.floor(Math.random() * 5));
            if (player.nextReduction) {
              const reduced = Math.floor(eDmg * player.nextReduction);
              eDmg -= reduced;
              player.nextReduction = 0;
              combatLog.push(`🛡️ تم تقليل الضرر بفضل مهارة الدفاع!`);
            }
            player.hp -= eDmg;
            combatLog.push(`👹 **${enemy.name}** هاجمك بـ **${eDmg}** ضرر!`);
          }
        }

        if (i.customId === 'dg_atk') {
          const dmg = player.atk + Math.floor(Math.random() * 10);
          enemy.hp -= dmg;
          combatLog.push(`⚔️ ضربت **${enemy.name}** بـ **${dmg}** ضرر!`);
        } else if (i.customId === 'dg_heal') {
          if (player.potions <= 0) {
            activeInteractions.delete(userId);
            return i.reply({ content: '❌ لا تملك جرعات!', ephemeral: true });
          }
          player.potions--;
          const heal = Math.floor(player.maxHp * 0.3);
          player.hp = Math.min(player.maxHp, player.hp + heal);
          combatLog.push(`🧪 استعدت **${heal}** صحة!`);
        }

        if (enemy.hp <= 0) {
          combatLog.push(`✅ سقط **${enemy.name}**!`);
          currentWave++;
          
          // Power scaling factor based on wave AND dungeon level
          const waveScale = 1 + (currentWave / 10);
          const finalScale = dungeonScale * waveScale;

          // Spawn new enemy
          if (currentWave % 5 === 0) {
            const boss = BOSSES.find(b => b.stage === stage.id) || BOSSES[0];
            enemy = {
              ...boss,
              hp: Math.floor(boss.hp * finalScale),
              maxHp: Math.floor(boss.hp * finalScale),
              atk: Math.floor((boss.atk || 50) * finalScale),
              image: boss.image
            };
            combatLog.push(`👑 **زعيم الموجة ${currentWave}** قد ظهر!`);
          } else {
            const nextEnemy = stageEnemies[Math.floor(Math.random() * stageEnemies.length)];
            enemy = {...nextEnemy, hp: Math.floor(nextEnemy.hp * finalScale), maxHp: Math.floor(nextEnemy.hp * finalScale), atk: Math.floor((nextEnemy.atk || 10) * finalScale)};
            combatLog.push(`⚔️ **الموجة ${currentWave}** تبدأ!`);
          }

          isCamping = true;
          const h = Math.floor(player.maxHp * 0.2);
          player.hp = Math.min(player.maxHp, player.hp + h);
          combatLog.push(`⛺ استراحة... استعدت **${h}** صحة.`);
        } else if (i.customId !== 'use_skill' && i.customId !== 'dg_back_combat') {
          let eDmg = Math.max(1, enemy.atk + Math.floor(Math.random() * (5 + dungeonLevel)));
          let moveLog = `👹 **${enemy.name}** ضربك بـ **${eDmg}** ضرر!`;

          if (enemy.moves && enemy.moves.length > 0 && Math.random() > 0.7) {
            const move = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
            eDmg = Math.floor(eDmg * (move.damage || 1.2));
            moveLog = move.log.replace('الناثر', enemy.name) + ` (تلقيت **${eDmg}** ضرر)`;
          }

          player.hp -= eDmg;
          combatLog.push(moveLog);
        }

        if (player.hp <= 0) return collector.stop('defeat');
        await i.update(await updateEmbed(enemy, currentWave % 5 === 0));
      } finally {
        activeInteractions.delete(userId);
      }
    });

    collector.on('end', async (col, reason) => {
      if (reason !== 'continue') {
        if (reason === 'victory' || reason === 'withdraw') {
          const wavesCleared = currentWave - 1;
          const levelBonus = 1 + (dungeonLevel * 0.2);
          const gold = Math.floor(150 * wavesCleared * stage.multiplier * levelBonus);
          const xp = Math.floor(50 * wavesCleared * stage.multiplier * levelBonus);
          
          const g2 = readGuild(guildId);
          g2.users[userId].balance += gold;
          g2.users[userId].xp += xp;
          g2.users[userId].dungeon_wins = (g2.users[userId].dungeon_wins || 0) + 1;
          g2.users[userId].last_dungeon_level = Math.max(g2.users[userId].last_dungeon_level || 1, dungeonLevel);
          writeGuild(guildId, g2);

          const victoryEmbed = new EmbedBuilder()
            .setColor(COLORS.success)
            .setTitle(reason === 'victory' ? `👑 انتصار في المستوى ${dungeonLevel}!` : '🏳️ انسحاب بمكافأة')
            .setDescription(`تم اجتياز **${wavesCleared}** موجة في مستوى دانجون **${dungeonLevel}**!\n\n💰 +${gold.toLocaleString()} 💎\n⭐ +${xp.toLocaleString()} XP`)
            .setImage(getRandomGif(reason === 'victory' ? 'casino' : 'defeat'));

          await thread.send({ embeds: [victoryEmbed] });
          setTimeout(() => thread.delete().catch(() => null), 2000);
        } else {
          const defeatEmbed = new EmbedBuilder()
            .setColor(COLORS.error)
            .setTitle('💀 هزيمة نكراء')
            .setDescription(`هزمت في المستوى **${dungeonLevel}** (الموجة ${currentWave}).\nحظاً أوفر في المرة القادمة!`)
            .setImage(getRandomGif('defeat'));

          await thread.send({ embeds: [defeatEmbed] });
          setTimeout(() => thread.delete().catch(() => null), 5000);
        }
      }
    });
  },

  async runPartyLobby(interaction, hostId, guildId, stage, dungeonLevel) {
    const party = [hostId];
    const maxParty = 4;

    const getPartyEmbed = () => new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle(`👥 فريق مستوى ${dungeonLevel}: ${stage.name}`)
      .setDescription(`${DESIGN.thin_separator}\n**الفريق الحالي (${party.length}/${maxParty}):**\n${party.map((id, i) => `${i + 1}. <@${id}> ${id === hostId ? '👑' : ''}`).join('\n')}\n${DESIGN.thin_separator}`);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('party_join').setLabel('انضمام 🤝').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('party_start').setLabel('بدء ⚔️').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('party_cancel').setLabel('إلغاء ❌').setStyle(ButtonStyle.Secondary)
    );

    await interaction.update({ embeds: [getPartyEmbed()], components: [row] });
    const msg = await interaction.fetchReply();
    const collector = msg.createMessageComponentCollector({ time: 120000 });

    collector.on('collect', async i => {
      if (i.customId === 'party_join') {
        if (party.includes(i.user.id)) return i.reply({ content: '❌ موجود بالفعل!', ephemeral: true });
        if (party.length >= maxParty) return i.reply({ content: '❌ مكتمل!', ephemeral: true });
        party.push(i.user.id);
        await i.update({ embeds: [getPartyEmbed()] });
      }
      if (i.customId === 'party_cancel' && i.user.id === hostId) {
        await i.update({ content: '❌ تم الإلغاء.', embeds: [], components: [] });
        return collector.stop();
      }
      if (i.customId === 'party_start' && i.user.id === hostId) {
        await i.update({ content: '⚙️ جاري الفتح...', embeds: [], components: [] });
        const thread = await interaction.channel.threads.create({ name: `🏰-فريق-مستوى-${dungeonLevel}`, autoArchiveDuration: ThreadAutoArchiveDuration.OneHour }).catch(() => null);
        if (!thread) {
          await i.followUp({ content: '⚠️ لا أملك صلاحية إنشاء فروع. سيتم تشغيل المغامرة في هذه القناة.', ephemeral: true }).catch(() => {});
          collector.stop();
          return this.runPartyDungeonGame(interaction.channel, party, guildId, stage, dungeonLevel);
        } else {
          for (const id of party) await thread.members.add(id).catch(() => null);
          collector.stop();
          return this.runPartyDungeonGame(thread, party, guildId, stage, dungeonLevel);
        }
      }
    });
  },

  async runPartyDungeonGame(thread, partyIds, guildId, stage, dungeonLevel) {
    const g = readGuild(guildId);
    const players = partyIds.map(id => {
      const u = g.users[id];
      const pClass = RPG_CLASSES[u.class || 'warrior'] || RPG_CLASSES.warrior;
      const wBonus = u.equipment?.weapons?.atk || 0;
      const aBonus = u.equipment?.armor?.hp || 0;
      const pRace = RPG_RACES[u.race || 'human'] || RPG_RACES.human;
      const raceSkills = pRace.skills || [];

      let p = {
        id,
        name: thread.guild.members.cache.get(id)?.displayName || 'مغامر',
        hp: 100 + (u.level * 25) + aBonus,
        maxHp: 100 + (u.level * 25) + aBonus,
        atk: 15 + (u.level * 6) + wBonus,
        potions: 3,
        tempBuff: 1,
        nextReduction: 0,
        skills: [
          ...raceSkills,
          ...(u.inventory?.skills || []).map(sid => SHOP_ITEMS.skills.find(s => s.id === sid)).filter(s => s)
        ]
      };
      if (pClass.bonus) {
        p.maxHp = Math.floor(p.maxHp * (pClass.bonus.hp || 1));
        p.hp = p.maxHp;
        p.atk = Math.floor(p.atk * (pClass.bonus.atk || 1));
      }
      return p;
    });

    const stageEnemies = ENEMIES.filter(e => e.stage === stage.id);
    let currentWave = 1;
    // Power scaling for party: base level factor + waves
    const dungeonScale = 1 + (dungeonLevel - 1) * 0.15;
    
    let enemy = {...stageEnemies[Math.floor(Math.random() * stageEnemies.length)]};
    enemy.maxHp = Math.floor(enemy.hp * dungeonScale);
    enemy.hp = enemy.maxHp;
    enemy.atk = Math.floor(enemy.atk * dungeonScale);

    let turnIdx = 0;
    let combatLog = [`${DESIGN.sparkles} بدأ قتال الفريق في المستوى **${dungeonLevel}**! (الموجة ${currentWave})`];
    let isCamping = false;

    const getEmbed = async () => {
      const enemyHpBar = createProgressBar(Math.max(0, enemy.hp), enemy.maxHp || enemy.hp);
      const currentPlayer = players[turnIdx];
      const currentPlayerUser = thread.guild.members.cache.get(currentPlayer.id)?.user;

      const embed = createStyledEmbed(thread, isCamping ? '⛺ استراحة الفريق' : `👥 فريق مستوى ${dungeonLevel}: ${enemy.name} (موجة ${currentWave})`, isCamping ? COLORS.success : COLORS.primary)
        .setThumbnail(currentPlayerUser ? currentPlayerUser.displayAvatarURL({ dynamic: true }) : null)
        .setImage(isCamping ? getRandomGif('dungeon_wait') : (enemy.image || getRandomGif('monster')))
        .setDescription(`${DESIGN.thin_separator}\n${combatLog.slice(-5).join('\n')}\n${DESIGN.thin_separator}`)
        .addFields(
          { name: isCamping ? '📋 الحالة' : '👹 العدو', value: isCamping ? 'الجميع يستريح...' : `❤️ \`${enemyHpBar}\` \`[${Math.max(0, enemy.hp)}]\` | ⚔️ \`${enemy.atk}\``, inline: false },
          ...players.map(p => ({ name: `${p.hp > 0 ? '👤' : '💀'} ${p.name}`, value: `❤️ \`[${p.hp}/${p.maxHp}]\` | 🧪 \`${p.potions}\``, inline: true }))
        )
        .setFooter({ text: isCamping ? 'بإمكان قائد الفريق مواصلة الرحلة' : `دور: ${currentPlayer.name} • مستوى الدانجون: ${dungeonLevel}` });

      const row = new ActionRowBuilder();
      if (isCamping) {
        row.addComponents(
          new ButtonBuilder().setCustomId('pd_resume').setLabel('مواصلة ⚔️').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('pd_shop').setLabel('شراء جرعات 🧪').setStyle(ButtonStyle.Primary),
          new ButtonBuilder().setCustomId('pd_withdraw').setLabel('انسحاب 🏳️').setStyle(ButtonStyle.Secondary)
        );
      } else {
        row.addComponents(
          new ButtonBuilder().setCustomId('pd_atk').setLabel('هجوم ⚔️').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId('pd_skills').setLabel('مهارات ✨').setStyle(ButtonStyle.Primary),
          new ButtonBuilder().setCustomId('pd_heal').setLabel('شفاء 🧪').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('pd_withdraw').setLabel('انسحاب 🏳️').setStyle(ButtonStyle.Secondary)
        );
      }
      return { embeds: [embed], components: [row] };
    };

    const msg = await thread.send(await getEmbed());
    const collector = msg.createMessageComponentCollector({ time: 3600000 });
    const activeInteractions = new Set();

    collector.on('collect', async i => {
      const currentPlayer = players[turnIdx];
      
      if (activeInteractions.has(i.user.id) && i.customId !== 'pd_shop') return i.deferUpdate().catch(() => {});
      activeInteractions.add(i.user.id);

      try {
        if (i.customId === 'pd_withdraw' && i.user.id === partyIds[0]) {
          return collector.stop('withdraw');
        }

        if (i.customId === 'pd_resume' && i.user.id === partyIds[0]) {
          isCamping = false;
          combatLog.push('⛺ الفريق طوى الخيام وواصل الرحلة!');
          return i.update(await getEmbed());
        }

        if (i.customId === 'pd_shop') {
          const potion = SHOP_ITEMS.potions[0];
          const g_update = readGuild(guildId);
          const u = g_update.users[i.user.id];
          if (!u || u.balance < potion.price) {
            activeInteractions.delete(i.user.id);
            return i.reply({ content: `❌ لا تملك ثمن الجرعة (${potion.price} 💎)!`, ephemeral: true });
          }
          
          u.balance -= potion.price;
          const player = players.find(p => p.id === i.user.id);
          if (player) player.potions++;
          writeGuild(guildId, g_update);
          combatLog.push(`🛒 **${i.member.displayName}** اشترى جرعة من التاجر!`);
          return i.update(await getEmbed());
        }

        if (i.user.id !== currentPlayer.id && !isCamping) {
          activeInteractions.delete(i.user.id);
          return i.reply({ content: `❌ دور <@${currentPlayer.id}>!`, ephemeral: true });
        }

        if (i.customId === 'pd_withdraw') return collector.stop('withdraw');
        
        if (i.customId === 'pd_back_combat') {
          return i.update(await getEmbed());
        }

        if (i.customId === 'pd_skills') {
          if (currentPlayer.skills.length === 0) {
            activeInteractions.delete(i.user.id);
            return i.reply({ content: '❌ لا تملك أي مهارات! يمكنك شراء مهارات من المتجر `!shop`.', ephemeral: true });
          }
          const skillMenu = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('pd_use_skill')
              .setPlaceholder('✨ اختر مهارة لتنفيذها...')
              .addOptions(currentPlayer.skills.map(s => ({ label: s.name, value: s.id, emoji: s.emoji })))
          );
          const backRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('pd_back_combat').setLabel('رجوع 🔙').setStyle(ButtonStyle.Secondary)
          );
          return i.update({ components: [skillMenu, backRow] });
        }
    
        if (i.isStringSelectMenu() && i.customId === 'pd_use_skill') {
          const skill = currentPlayer.skills.find(s => s.id === i.values[0]);
          let logMsg = `${skill.emoji} **${currentPlayer.name}** استخدم **${skill.name}**`;

          if (skill.type === 'buff') {
            currentPlayer.tempBuff = (currentPlayer.tempBuff || 1) * (skill.multiplier || 1.0);
            currentPlayer.nextReduction = skill.reduction || 0;
            logMsg += ` وزاد ضرره القادم!`;
          } else if (skill.type === 'heal') {
            const heal = Math.floor(currentPlayer.maxHp * (skill.percentage || 0.4));
            currentPlayer.hp = Math.min(currentPlayer.maxHp, currentPlayer.hp + heal);
            logMsg += ` واستعاد **${heal}** صحة!`;
          } else if (skill.type === 'lifesteal') {
            const multiplier = (currentPlayer.tempBuff || 1) * (skill.multiplier || 1.0);
            const dmg = Math.floor(currentPlayer.atk * multiplier);
            const heal = Math.floor(dmg * (skill.heal || 0.2));
            enemy.hp -= dmg;
            currentPlayer.hp = Math.min(currentPlayer.maxHp, currentPlayer.hp + heal);
            logMsg += ` وسبب **${dmg}** ضرر واستعاد **${heal}** صحة!`;
            currentPlayer.tempBuff = 1;
          } else {
            const multiplier = (currentPlayer.tempBuff || 1) * (skill.multiplier || 1.0);
            const dmg = Math.floor(currentPlayer.atk * multiplier);
            enemy.hp -= dmg;
            logMsg += ` وسبب **${dmg}** ضرر!`;
            currentPlayer.tempBuff = 1; // Reset
            
            if (skill.selfDamage) {
              const sDmg = Math.floor(currentPlayer.maxHp * skill.selfDamage);
              currentPlayer.hp -= sDmg;
              logMsg += ` (تلقى **${sDmg}** ضرر ارتدادي)`;
            }
          }
          combatLog.push(logMsg);
        } else if (i.customId === 'pd_atk') {
          const dmg = currentPlayer.atk + Math.floor(Math.random() * 10);
          enemy.hp -= dmg;
          combatLog.push(`⚔️ **${currentPlayer.name}** ضرب العدو بـ **${dmg}** ضرر!`);
        } else if (i.customId === 'pd_heal') {
          if (currentPlayer.potions <= 0) {
            activeInteractions.delete(i.user.id);
            return i.reply({ content: '❌ لا تملك جرعات!', ephemeral: true });
          }
          currentPlayer.potions--;
          const h = Math.floor(currentPlayer.maxHp * 0.4);
          currentPlayer.hp = Math.min(currentPlayer.maxHp, currentPlayer.hp + h);
          combatLog.push(`🧪 **${currentPlayer.name}** استعاد **${h}** صحة.`);
        }

        if (enemy.hp <= 0) {
          combatLog.push(`✅ سقط **${enemy.name}**!`);
          currentWave++;
          
          // Power scaling factor for party
          const waveScale = 1 + (currentWave / 10);
          const finalScale = dungeonScale * waveScale;

          // Spawn new enemy
          if (currentWave % 5 === 0) {
            const bossData = BOSSES.find(b => b.stage === stage.id) || BOSSES[0];
            enemy = {...bossData, hp: Math.floor(bossData.hp * finalScale), maxHp: Math.floor(bossData.hp * finalScale), atk: Math.floor((bossData.atk || 50) * finalScale)};
            combatLog.push(`👑 **زعيم الموجة ${currentWave}** قد ظهر!`);
          } else {
            const nextEnemy = stageEnemies[Math.floor(Math.random() * stageEnemies.length)];
            enemy = {...nextEnemy, hp: Math.floor(nextEnemy.hp * finalScale), maxHp: Math.floor(nextEnemy.hp * finalScale), atk: Math.floor((nextEnemy.atk || 10) * finalScale)};
            combatLog.push(`⚔️ **الموجة ${currentWave}** تبدأ!`);
          }

          isCamping = true;
          players.forEach(p => {
            if (p.hp > 0) {
              const h = Math.floor(p.maxHp * 0.2);
              p.hp = Math.min(p.maxHp, p.hp + h);
            }
          });
          combatLog.push('⛺ استراحة... استعاد الفريق بعض الصحة.');
        } else if (i.customId !== 'pd_use_skill' && i.customId !== 'pd_back_combat') {
          const target = players.filter(p => p.hp > 0)[Math.floor(Math.random() * players.filter(p => p.hp > 0).length)];
          let eDmg = Math.max(1, enemy.atk + Math.floor(Math.random() * (5 + dungeonLevel)));
          let moveLog = `👹 **${enemy.name}** هاجم **${target.name}** بـ **${eDmg}** ضرر!`;

          if (enemy.moves && enemy.moves.length > 0 && Math.random() > 0.6) {
            const move = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
            eDmg = Math.floor(eDmg * (move.damage || 1.3));
            moveLog = move.log.replace('الناثر', enemy.name).replace('جسدك', `جسد **${target.name}**`).replace('تحتك', `تحت أقدام **${target.name}**`) + ` (تلقى **${eDmg}** ضرر)`;
          }
          
          if (target.nextReduction) {
            const reduced = Math.floor(eDmg * target.nextReduction);
            eDmg -= reduced;
            target.nextReduction = 0;
            combatLog.push(`🛡️ تم تقليل الضرر الموجه لـ **${target.name}**!`);
          }

          target.hp -= eDmg;
          combatLog.push(moveLog);
        }

        // Next turn
        let found = false;
        for (let j = 1; j <= players.length; j++) {
          const next = (turnIdx + j) % players.length;
          if (players[next].hp > 0) { turnIdx = next; found = true; break; }
        }
        if (!found) return collector.stop('defeat');
        await i.update(await getEmbed());
      } finally {
        activeInteractions.delete(i.user.id);
      }
    });

    collector.on('end', async (col, reason) => {
      if (reason !== 'continue') {
        if (reason === 'victory' || reason === 'withdraw') {
          const wavesCleared = currentWave - 1;
          const levelBonus = 1 + (dungeonLevel * 0.25);
          const gold = Math.floor(250 * wavesCleared * stage.multiplier * levelBonus);
          const xp = Math.floor(100 * wavesCleared * stage.multiplier * levelBonus);
          const g2 = readGuild(guildId);
          partyIds.forEach(id => { 
            g2.users[id].balance += gold; 
            g2.users[id].xp += xp;
            g2.users[id].dungeon_wins = (g2.users[id].dungeon_wins || 0) + 1;
            g2.users[id].last_dungeon_level = Math.max(g2.users[id].last_dungeon_level || 1, dungeonLevel);
          });
          writeGuild(guildId, g2);

          const victoryEmbed = new EmbedBuilder()
            .setColor(COLORS.success)
            .setTitle(reason === 'victory' ? `👑 انتصار جماعي في المستوى ${dungeonLevel}!` : '🏳️ انسحاب الفريق بمكافأة')
            .setDescription(`تم اجتياز **${wavesCleared}** موجة في مستوى **${dungeonLevel}**!\n\n💰 +${gold.toLocaleString()} 💎 لكل لاعب\n⭐ +${xp.toLocaleString()} XP لكل لاعب`)
            .setImage(getRandomGif(reason === 'victory' ? 'casino' : 'defeat'));

          await thread.send({ embeds: [victoryEmbed] });
          setTimeout(() => thread.delete().catch(() => null), 2000);
        } else {
          const defeatEmbed = new EmbedBuilder()
            .setColor(COLORS.error)
            .setTitle('💀 هزيمة الفريق')
            .setDescription(`هزم الفريق في المستوى **${dungeonLevel}** (الموجة ${currentWave}).\nحاولوا مرة أخرى بتنسيق أفضل!`)
            .setImage(getRandomGif('defeat'));

          await thread.send({ embeds: [defeatEmbed] });
          setTimeout(() => thread.delete().catch(() => null), 5000);
        }
      }
    });
  }
};
