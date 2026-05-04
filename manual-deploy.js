require('dotenv').config();
const fs = require('fs');
const path = require('path');
const config = require('./src/config');

const commands = [];
const commandsPath = path.join(__dirname, 'src', 'commands');

function loadCommands(dir) {
  if (!fs.existsSync(dir)) return;
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      loadCommands(fullPath);
    } else if (item.name.endsWith('.js')) {
      try {
        const command = require(fullPath);
        if (command.data && command.data.name) {
          commands.push(command.data.toJSON());
        }
      } catch (err) {}
    }
  }
}

loadCommands(commandsPath);

const token = config.TOKEN || process.env.TOKEN;
const clientId = '1470925891944058912';
const guildId = '1470839856996421737';

async function deploy() {
  console.log(`🚀 Sending ${commands.length} commands to Discord via Manual Fetch...`);
  const url = `https://discord.com/api/v10/applications/${clientId}/guilds/${guildId}/commands`;
  
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Authorization': `Bot ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commands)
  });

  if (response.ok) {
    const data = await response.json();
    console.log(`✅ SUCCESS! Registered ${data.length} commands.`);
  } else {
    console.error(`❌ FAILED: ${response.status} ${response.statusText}`);
    const errData = await response.json();
    console.error(JSON.stringify(errData, null, 2));
    
    if (response.status === 429) {
      console.log(`⚠️ Rate Limited! Retry after: ${errData.retry_after} seconds.`);
    }
  }
}

deploy();
