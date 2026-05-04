const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');

const commands = new Collection();
const aliasesMap = new Map(); // Map of normalized alias -> command name

// Normalization function for Arabic text (consistent with messageCreate.js)
const normalizeArabic = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652]/g, ''); // Remove Tashkeel
};

function loadCommands(dir = path.join(__dirname, '..', 'commands')) {
  console.log(`Loading commands from: ${dir}`);
  if (!fs.existsSync(dir)) {
    console.log(`Directory does not exist: ${dir}`);
    return;
  }
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      loadCommands(fullPath);
    } else if (item.name.endsWith('.js')) {
      try {
        if (require.cache[require.resolve(fullPath)]) {
          delete require.cache[require.resolve(fullPath)];
        }
        const cmd = require(fullPath);
        if (cmd && cmd.data && cmd.execute) {
          const commandName = cmd.data.name || (typeof cmd.data.toJSON === 'function' ? cmd.data.toJSON().name : null);
          if (!commandName) continue;
          
          commands.set(commandName, cmd);
          
          // Load aliases from command file
          if (cmd.aliases && Array.isArray(cmd.aliases)) {
            for (const alias of cmd.aliases) {
              const lowerAlias = alias.toLowerCase();
              const normalizedAlias = normalizeArabic(alias);
              
              // Direct alias
              if (!commands.has(lowerAlias)) {
                commands.set(lowerAlias, cmd);
              }
              
              // Normalized alias mapping
              aliasesMap.set(normalizedAlias, commandName);
              if (lowerAlias !== normalizedAlias) {
                aliasesMap.set(lowerAlias, commandName);
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed loading command', item.name, err);
      }
    }
  }
}

function getCommand(name) {
  if (!name) return null;
  const lowerName = name.toLowerCase();
  const normalizedName = normalizeArabic(name);
  
  // 1. Try exact match (including aliases already set in Collection)
  let cmd = commands.get(lowerName);
  
  // 2. Try normalized alias map
  if (!cmd) {
    const targetName = aliasesMap.get(normalizedName);
    if (targetName) {
      cmd = commands.get(targetName);
    }
  }
  
  // 3. Search through aliases property if still not found
  if (!cmd) {
    cmd = commands.find(c => (c.aliases && c.aliases.some(a => normalizeArabic(a) === normalizedName || a.toLowerCase() === lowerName)));
  }
  
  return cmd;
}

module.exports = { loadCommands, getCommand, commands, aliasesMap, normalizeArabic };
