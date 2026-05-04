const path = require('path');
const fs = require('fs');
const arabicReshaper = require('arabic-reshaper');
const bidiFactory = require('bidi-js');
const bidi = bidiFactory();

let Canvas = null;
let loadImage = null;
let registerFont = null;

// Font path for Cairo
const fontPath = path.resolve(__dirname, '../../assets/fonts/cairo.ttf');
let fontLoaded = false;

try {
  const c = require('canvas');
  Canvas = c.createCanvas;
  loadImage = c.loadImage;
  registerFont = c.registerFont;
  
  if (fs.existsSync(fontPath)) {
    // Register font with a very simple name
    registerFont(fontPath, { family: 'Cairo' });
    console.log(`✅ [ImageRenderer] Registered local font: ${fontPath}`);
    fontLoaded = true;
  }
} catch (e) {
  console.error('❌ [ImageRenderer] Canvas/Font initialization failed:', e.message);
}

/**
 * Strips non-ASCII and cleans text for rendering, while preserving Arabic.
 * The most robust version to prevent square boxes.
 */
function cleanText(text) {
  if (!text) return '';
  let str = String(text).trim();
  // Keep: Basic ASCII (32-126) + Arabic range (0600-06FF)
  // This removes emojis and weird symbols that usually cause squares
  return str.replace(/[^\x20-\x7E\u0600-\u06FF]/g, "") || "Player";
}

/**
 * Handles Arabic text shaping and BiDi reordering for Canvas.
 */
function prepareText(text) {
  if (!text) return '';
  // Check if text contains Arabic characters
  if (!/[\u0600-\u06FF]/.test(text)) return text;

  try {
    const reshaped = arabicReshaper.reshape(text);
    return bidi.getReorderedProposed(reshaped);
  } catch (e) {
    return text;
  }
}

/**
 * Font stack strategy:
 * 1. Local 'Cairo' (if loaded)
 * 2. System 'Noto Sans Arabic' (Railway/Linux)
 * 3. System 'DejaVu Sans' (Common Linux)
 * 4. 'Arial' (Windows)
 * 5. 'sans-serif' (Universal)
 */
const FONT_STACK = 'Cairo, "Noto Sans Arabic", "DejaVu Sans", Arial, sans-serif';

function renderFarmCard(data) {
  if (!Canvas) return null;
  const { username, balance, planted, crops } = data;
  const width = 900;
  const height = 480;
  const canvas = Canvas(width, height);
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#0b3d2e';
  ctx.fillRect(0, 0, width, height);
  
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `28px ${FONT_STACK}`;
  ctx.fillText(prepareText(`Farm: ${cleanText(username)}`), 30, 30);
  
  ctx.font = `20px ${FONT_STACK}`;
  ctx.fillText(prepareText(`Balance: ${balance.toLocaleString()} Jewels`), 30, 70);
  
  const now = Date.now();
  const keys = Object.keys(crops || {});
  const boxW = 420;
  const boxH = 160;
  const gap = 20;
  let x = 30;
  let y = 120;
  
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const crop = crops[k];
    const readyCount = (planted || []).filter(p => p.type === k && now >= p.readyAt).length;
    const growingCount = (planted || []).filter(p => p.type === k && now < p.readyAt).length;

    ctx.fillStyle = '#123f5a';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `22px ${FONT_STACK}`;
    ctx.fillText(prepareText(cleanText(crop.name)), x + 20, y + 20);
    ctx.font = `18px ${FONT_STACK}`;
    ctx.fillText(prepareText(`Ready: ${readyCount} | Growing: ${growingCount}`), x + 20, y + 60);
    ctx.fillText(prepareText(`Sell: ${crop.sellPrice} | Cost: ${crop.cost}`), x + 20, y + 100);
    
    x += boxW + gap;
    if (x + boxW > width) {
      x = 30;
      y += boxH + gap;
    }
  }
  return { buffer: canvas.toBuffer('image/png'), name: 'farm.png' };
}

async function renderBattleCard(data) {
  if (!Canvas) return null;
  const { enemyName, enemyHp, enemyMaxHp, playerHp, playerMaxHp, enemyImage } = data;
  const width = 800;
  const height = 400;
  const canvas = Canvas(width, height);
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#1e272e';
  ctx.fillRect(0, 0, width, height);

  if (enemyImage && loadImage) {
    try {
      const img = await loadImage(enemyImage);
      ctx.drawImage(img, width - 300, 50, 250, 250);
    } catch (e) {}
  }

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `32px ${FONT_STACK}`;
  ctx.fillText(prepareText(cleanText(enemyName)), 50, 40);

  const drawBar = (label, current, max, y, color) => {
    const ratio = Math.max(0, Math.min(1, (current || 0) / (max || 1)));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(50, y, 400, 30);
    ctx.fillStyle = color;
    ctx.fillRect(50, y, 400 * ratio, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = `16px ${FONT_STACK}`;
    ctx.fillText(prepareText(`${label}: ${current}/${max}`), 60, y + 5);
  };

  drawBar('Enemy HP', enemyHp, enemyMaxHp, 150, '#ff3f34');
  drawBar('Your HP', playerHp, playerMaxHp, 250, '#05c46b');

  return { buffer: canvas.toBuffer('image/png'), name: 'battle.png' };
}

async function renderLevelUpCard(data) {
  if (!Canvas || !loadImage) return null;
  const { username, level, avatarURL } = data;
  const width = 600;
  const height = 200;
  const canvas = Canvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2f3542';
  ctx.fillRect(0, 0, width, height);

  if (avatarURL) {
    try {
      const avatar = await loadImage(avatarURL);
      ctx.drawImage(avatar, 30, 30, 140, 140);
    } catch (e) {}
  }

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `36px ${FONT_STACK}`;
  ctx.fillText(prepareText('LEVEL UP!'), 200, 40);
  ctx.font = `24px ${FONT_STACK}`;
  ctx.fillText(prepareText(cleanText(username)), 200, 90);
  ctx.fillStyle = '#f1c40f';
  ctx.font = `32px ${FONT_STACK}`;
  ctx.fillText(prepareText(`Level ${level}`), 200, 130);

  return { buffer: canvas.toBuffer('image/png'), name: 'levelup.png' };
}

async function renderProfileCard(data) {
  if (!Canvas || !loadImage) return null;
  const { username, level, xp, nextXP, balance, avatarURL, stats, rpgClass } = data;
  const width = 800;
  const height = 500;
  const canvas = Canvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a1c20';
  ctx.fillRect(0, 0, width, height);

  try {
    const avatar = await loadImage(avatarURL);
    ctx.drawImage(avatar, 40, 40, 160, 160);
  } catch (e) {}

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `40px ${FONT_STACK}`;
  ctx.fillText(prepareText(cleanText(username).substring(0, 15)), 230, 50);

  ctx.font = `22px ${FONT_STACK}`;
  ctx.fillStyle = '#b9bbbe';
  ctx.fillText(prepareText(`LEVEL ${level}`), 230, 105);
  ctx.fillText(prepareText(`XP: ${xp} / ${nextXP}`), 230, 135);

  ctx.font = `28px ${FONT_STACK}`;
  ctx.fillStyle = '#f1c40f';
  ctx.fillText(prepareText(`Jewels: ${balance}`), 40, 240);

  ctx.font = `24px ${FONT_STACK}`;
  ctx.fillStyle = '#9b59b6';
  ctx.fillText(prepareText(`Class: ${cleanText(rpgClass)}`), 40, 280);

  const statsX = 40;
  const statsY = 340;
  ctx.font = `18px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  
  const drawStat = (label, val, x, y) => {
    ctx.fillText(prepareText(`${label}: ${val}`), x, y);
  };

  const s = stats || {};
  drawStat('Messages', s.messages_count || 0, statsX, statsY);
  drawStat('Work', s.work_count || 0, statsX, statsY + 30);
  drawStat('Slots', s.slots_count || 0, statsX, statsY + 60);
  
  drawStat('Dungeon', s.dungeon_count || 0, statsX + 250, statsY);
  drawStat('Plant', s.farm_plant_count || 0, statsX + 250, statsY + 30);
  drawStat('Harvest', s.farm_harvest_count || 0, statsX + 250, statsY + 60);

  const progress = Math.min(1, (xp || 0) / (nextXP || 1));
  ctx.fillStyle = '#2f3136';
  ctx.fillRect(230, 170, 530, 20);
  ctx.fillStyle = '#5865f2';
  ctx.fillRect(230, 170, 530 * progress, 20);

  return { buffer: canvas.toBuffer('image/png'), name: 'profile.png' };
}

module.exports = {
  renderFarmCard,
  renderBattleCard,
  renderLevelUpCard,
  renderProfileCard,
  cleanText
};

module.exports = {
  renderFarmCard,
  renderBattleCard,
  renderLevelUpCard,
  renderProfileCard,
  cleanText
};
