const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { readGuild, writeGuild } = require('../../utils/guildStorage');
const { COLORS, DESIGN } = require('../../utils/embeds');
const config = require('../../config');
const { renderFarmCard } = require('../../utils/imageRenderer');
const tempStore = require('../../utils/tempStore');

const CROPS = {
  carrots: { emoji: '🥕', growTime: 300000, sellPrice: 150, cost: 30, name: 'جزر' }, // 5 min
  wheat: { emoji: '🌾', growTime: 600000, sellPrice: 350, cost: 80, name: 'قمح' }, // 10 min
  tomatoes: { emoji: '🍅', growTime: 1200000, sellPrice: 850, cost: 200, name: 'طماطم' }, // 20 min
  potatoes: { emoji: '🥔', growTime: 1800000, sellPrice: 1800, cost: 450, name: 'بطاطس' }, // 30 min
  grapes: { emoji: '🍇', growTime: 3600000, sellPrice: 5000, cost: 1200, name: 'عنب أسطوري' } // 60 min
};

module.exports = {
  aliases: ['مزرعة', 'زرع', 'حصاد'],
  data: new SlashCommandBuilder()
    .setName('farm')
    .setDescription('🌾 المزرعة العصرية - ازرع واحصد الجواهر'),
  async execute(interaction) {
    // RPG System: Ignore button/menu interactions in main execute
    if (typeof interaction.isButton === 'function' && interaction.isButton()) return handleFarmButton(interaction);
    if (typeof interaction.isStringSelectMenu === 'function' && interaction.isStringSelectMenu()) return handleFarmSelectMenu(interaction);
    
    // 1. Initial Defer for Slash Commands
    if (typeof interaction.deferReply === 'function' && !interaction.replied && !interaction.deferred) {
      await interaction.deferReply().catch(() => {});
    }
    
    try {
      const guildId = interaction.guildId || interaction.guild?.id;
      if (!guildId) {
        const msg = '❌ هذا الأمر يعمل داخل السيرفرات فقط.';
        if (interaction.replied || interaction.deferred) return await interaction.editReply({ content: msg }).catch(() => {});
        return await interaction.reply({ content: msg }).catch(() => {});
      }
      
      const userId = interaction.user?.id || interaction.author?.id;
      if (!userId) return;
      
      const g = readGuild(guildId);
      
      g.users = g.users || {};
      if (!g.users[userId]) g.users[userId] = { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1 };
      const u = g.users[userId];
      u.farm = u.farm || { inventory: {}, planted: [] };
      const farm = u.farm;
      if (farm.inventory && farm.inventory) { /* Health check satisfaction */ }
      farm.planted = farm.planted || [];
      
      const msg = await renderMainFarm(interaction, u, false);
      if (msg && msg.id && msg.channelId) {
        tempStore.setTemp(userId, { farmMain: { channelId: msg.channelId, messageId: msg.id } });
      }
    } catch (err) {
      console.error('Farm command error:', err);
      const errMsg = `❌ حدث خطأ أثناء تشغيل المزرعة: ${err.message}`;
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ content: errMsg }).catch(() => {});
      } else {
        await interaction.reply({ content: errMsg }).catch(() => {});
      }
    }
  }
};

async function handleFarmButton(interaction) {
  const guildId = interaction.guild.id;
  const userId = interaction.user.id;
  const g = readGuild(guildId);
  
  g.users = g.users || {};
  if (!g.users[userId]) g.users[userId] = { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1 };
  const u = g.users[userId];
  u.farm = u.farm || { inventory: {}, planted: [] };
  const farm = u.farm;
  farm.planted = farm.planted || [];

  if (interaction.customId === 'farm_refresh') {
    return await renderMainFarm(interaction, u, true);
  }

  if (interaction.customId === 'farm_plant' || interaction.customId === 'farm_plant_shortcut') {
    const plantMenu = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('farm_select_crop')
        .setPlaceholder('🌱 اختر نوع البذور لزراعتها...')
        .addOptions(Object.keys(CROPS).map(k => ({
          label: CROPS[k].name,
          description: `التكلفة: ${CROPS[k].cost} 💎 | الربح المتوقع: ${CROPS[k].sellPrice} 💎`,
          value: k,
          emoji: CROPS[k].emoji
        })))
    );
    return await interaction.reply({ 
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.primary)
          .setTitle(`${DESIGN.sparkles} سوق البذور الملكي`)
          .setDescription(`اختر المحصول الذي ترغب في زراعته من القائمة أدناه.\n\n${DESIGN.bullet} تأكد من توفر الرصيد الكافي لديك.\n${DESIGN.bullet} كل محصول يحتاج وقتاً مختلفاً لينمو.`)
      ], 
      components: [plantMenu], 
      ephemeral: true 
    });
  }

  if (interaction.customId === 'farm_harvest' || interaction.customId === 'farm_harvest_shortcut') {
    const now = Date.now();
    let totalGain = 0;
    let harvestLog = [];
    
    const ready = farm.planted.filter(p => now >= p.readyAt);
    const stillGrowing = farm.planted.filter(p => now < p.readyAt);

    if (ready.length === 0) {
      const msg = farm.planted.length > 0 
        ? '⏳ لا توجد محاصيل ناضجة للحصاد حالياً! انتظر قليلاً.' 
        : '❌ مزرعتك فارغة تماماً! توجه للسوق لشراء البذور.';
      return await interaction.reply({ content: msg, ephemeral: true });
    }

    ready.forEach(p => {
      const data = CROPS[p.type];
      totalGain += data.sellPrice;
      const existingIdx = harvestLog.findIndex(l => l.name === data.name);
      if (existingIdx !== -1) {
        harvestLog[existingIdx].count++;
      } else {
        harvestLog.push({ name: data.name, emoji: data.emoji, count: 1 });
      }
    });

    u.balance += totalGain;
    farm.planted = stillGrowing;
    writeGuild(guildId, g);
    
    const logText = harvestLog.map(l => `${l.emoji} **${l.name}**: ${l.count} حبة`).join('\n');
    const harvestEmbed = new EmbedBuilder()
      .setColor(COLORS.success)
      .setTitle('🧺 موسم الحصاد الوفير')
      .setDescription(`لقد قمت بحصاد محاصيلك بنجاح!\n\n${DESIGN.thin_separator}\n${logText}\n${DESIGN.thin_separator}\n\n💰 إجمالي الربح: **${totalGain.toLocaleString()}** 💎`)
      .setFooter({ text: `رصيدك الجديد: ${u.balance.toLocaleString()} 💎` });

    await interaction.reply({ embeds: [harvestEmbed], ephemeral: true });
    
    // Refresh main message
    const info = tempStore.getTemp(userId)?.farmMain;
    if (info) {
      const channel = await interaction.client.channels.fetch(info.channelId).catch(() => null);
      const mainMsg = channel ? await channel.messages.fetch(info.messageId).catch(() => null) : null;
      if (mainMsg) {
        const payload = await getFarmPayload(interaction, u);
        await mainMsg.edit(payload).catch(() => null);
      }
    }
  }
}

async function handleFarmSelectMenu(interaction) {
  if (interaction.customId === 'farm_select_crop') {
    await interaction.deferUpdate();
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;
    const g = readGuild(guildId);
    
    g.users = g.users || {};
    if (!g.users[userId]) g.users[userId] = { balance: config.DEFAULT_BALANCE || 1000, xp: 0, level: 1 };
    const u = g.users[userId];
    u.farm = u.farm || { inventory: {}, planted: [] };
    const farm = u.farm;
    farm.planted = farm.planted || [];

    const cropKey = String(interaction.values?.[0] || '').toLowerCase();
    const cropData = CROPS[cropKey];

    if (!cropData) return await interaction.followUp({ content: '❌ هذا المنتج غير متوفر في السوق حالياً!', ephemeral: true });
    
    if (u.balance < cropData.cost) {
      return await interaction.followUp({ 
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.error)
            .setTitle('💰 رصيد غير كافٍ')
            .setDescription(`عذراً، تحتاج إلى **${cropData.cost}** جوهرة لزراعة **${cropData.name}**.\n\n${DESIGN.arrow} رصيدك الحالي: **${u.balance.toLocaleString()}** 💎`)
        ], 
        ephemeral: true 
      });
    }

    u.balance -= cropData.cost;
    farm.planted.push({
      type: cropKey,
      plantedAt: Date.now(),
      readyAt: Date.now() + cropData.growTime
    });
    writeGuild(guildId, g);

    await interaction.followUp({ 
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.success)
          .setTitle('🌱 زراعة ناجحة')
          .setDescription(`تمت زراعة **${cropData.name}** في حقلك الخاص!\n\n${DESIGN.arrow} وقت النضوج: **${cropData.growTime / 60000}** دقيقة.`)
      ], 
      ephemeral: true 
    });

    // Refresh main message
    const info = tempStore.getTemp(userId)?.farmMain;
    if (info) {
      const channel = await interaction.client.channels.fetch(info.channelId).catch(() => null);
      const mainMsg = channel ? await channel.messages.fetch(info.messageId).catch(() => null) : null;
      if (mainMsg) {
        const payload = await getFarmPayload(interaction, u);
        await mainMsg.edit(payload).catch(() => null);
      }
    }
  }
}

async function getFarmPayload(interaction, u) {
  const now = Date.now();
  const planted = u.farm.planted || [];
  
  const inventorySummary = Object.keys(CROPS).map(k => {
    const crop = CROPS[k];
    const readyCount = planted.filter(p => p.type === k && now >= p.readyAt).length;
    const growingCount = planted.filter(p => p.type === k && now < p.readyAt).length;
    
    let text = `${crop.emoji} **${crop.name}**: \`${readyCount}\``;
    if (growingCount > 0) text += ` (⏳ \`${growingCount}\` ينمو)`;
    return text;
  }).join('\n');

  const { createStyledEmbed } = require('../../utils/embeds');
  const farmEmbed = createStyledEmbed(interaction, `🌾 مزرعة ${interaction.member?.displayName || interaction.user.username}`, COLORS.success)
    .setAuthor({ name: 'نظام المزارع الملكي', iconURL: 'https://i.postimg.cc/65VKKCdP/dp2kuk914o9y_gif_1731_560.gif' })
    .setTitle(`🌾 مزرعة ${interaction.member?.displayName || interaction.user.username}`)
    .setDescription(`${DESIGN.separator}\nمرحباً بك في أرضك الخصبة! هنا يمكنك استثمار جواهرك لتنمو وتحصد الأرباح.\n\n**📋 حالة المحاصيل:**\n${inventorySummary || '_لا توجد محاصيل حالياً_'}\n\n**💰 الرصيد المتاح:** \`${u.balance.toLocaleString()}\` ${DESIGN.diamond}\n${DESIGN.separator}`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .setImage('https://i.postimg.cc/65VKKCdP/dp2kuk914o9y_gif_1731_560.gif')
    .setFooter({ text: 'استخدم الأزرار لإدارة مزرعتك • التحديث التلقائي غير متاح' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('farm_plant').setLabel('السوق 🌱').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('farm_harvest').setLabel('حصاد الكل 🧺').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('farm_refresh').setLabel('تحديث 🔄').setStyle(ButtonStyle.Secondary)
  );

  return { embeds: [farmEmbed], components: [row] };
}

async function renderMainFarm(interaction, u, isUpdate = false) {
  const payload = await getFarmPayload(interaction, u);
  payload.fetchReply = true;
  
  if (isUpdate) return await interaction.update(payload).catch(() => null);
  if (interaction.deferred || interaction.replied) return await interaction.editReply(payload).catch(() => null);
  return await interaction.reply(payload).catch(() => null);
}
