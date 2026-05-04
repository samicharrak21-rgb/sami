const { readGuild } = require('./guildStorage');
const logger = require('../utils/logger');

/**
 * يهدف هذا الملف لتحديث لقب المستخدم بشكل عصري يدمج المستوى وحالة AFK.
 * التنسيق المقترح: Name | Lvl 5 (عادي) أو Name [AFK] (عند AFK بدون مستوى)
 */

function decorateAfkName(name) {
  return `꧁ ${name} ꧂`;
}

async function updateMemberNickname(member, level = null, isAfk = null) {
  if (!member || !member.guild || !member.manageable) return;

  const guildId = member.guild.id;
  const userId = member.id;
  const g = readGuild(guildId);

  // جلب المستوى إذا لم يتم تمريره
  if (level === null) {
    const userData = g.users?.[userId] || g.xpData?.[userId];
    level = userData ? (userData.level || 1) : 1;
  }

  // جلب حالة AFK إذا لم يتم تمريرها
  if (isAfk === null) {
    isAfk = !!(g.afkUsers && g.afkUsers[userId]);
  }

  // تنظيف الاسم الأصلي (إزالة الزوائد السابقة إن وجدت)
  let baseName = member.displayName;
  
  // إذا كان المستخدم في وضع AFK، نستخدم الاسم الأصلي المحفوظ لتجنب تكرار الإضافات
  if (g.afkUsers && g.afkUsers[userId] && g.afkUsers[userId].originalNick) {
    baseName = g.afkUsers[userId].originalNick;
  } else {
    // إزالة أي أنماط سابقة مثل | Lvl X أو [AFK] أو ⭐X أو 💤
    baseName = baseName
      .replace(/^\[AFK\]\s*/i, '')
      .replace(/\s*\[AFK\]\s*/gi, ' ')
      .replace(/(^|\s)『\s*AFK\s*』\s*/i, ' ')
      .replace(/\s*»\s*\d+\s*/g, ' ')
      .replace(/\s*\|\s*Lvl\s*\d+\s*/gi, ' ')
      .replace(/ ⭐\d+/g, ' ')
      .replace(/💤\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let newNick;
  const sep = ' » ';
  if (isAfk) {
    // If AFK, append the AFK tag and restore original name if available
    const afkTag = '『 AFK 』';
    // Use the saved originalNick if available, otherwise current baseName
    const currentBaseName = g.afkUsers && g.afkUsers[userId] && g.afkUsers[userId].originalNick
                          ? g.afkUsers[userId].originalNick
                          : baseName;
    newNick = `${afkTag} ${currentBaseName}`;
  } else {
    // Not AFK, append level if applicable
    if (level > 0) { // Only add level if it's not 0 or negative
      newNick = `${baseName}${sep}Lvl ${level}`;
    } else {
      newNick = baseName;
    }
  }

  if (newNick === member.nickname) return; // No change needed

  // Ensure nickname doesn't exceed 32 characters (Discord limit)
  if (newNick.length > 32) {
    newNick = newNick.substring(0, 29) + '...'; // Truncate and add ellipsis
  }

  try {
    await member.setNickname(newNick, 'Auto-update nickname');
    logger.info({ guild: guildId, user: userId, oldNick: member.nickname, newNick }, 'Successfully updated member nickname');
  } catch (err) {
    logger.error({ guild: guildId, user: userId, oldNick: member.nickname, newNick, err: err.message }, 'Failed to update member nickname');
    // Consider adding specific handling for Discord.js errors like Missing Permissions
  }
}

module.exports = { updateMemberNickname };
