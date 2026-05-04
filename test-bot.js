require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once('ready', async () => {
  console.log(`Bot is online as ${client.user.tag}`);
  console.log(`Bot ID: ${client.user.id}`);
  console.log(`Bot is ready to receive commands!`);
  
  // Check if this matches the CLIENT_ID from .env
  const expectedId = '1470925891944058912';
  if (client.user.id === expectedId) {
    console.log('✅ Bot ID matches expected CLIENT_ID');
  } else {
    console.log(`❌ Bot ID mismatch! Expected: ${expectedId}, Got: ${client.user.id}`);
  }
  
  // Check registered commands
  try {
    const commands = await client.application.commands.fetch();
    console.log(`📋 Registered commands: ${commands.size}`);
    commands.forEach(cmd => {
      console.log(`  - ${cmd.name} (${cmd.id})`);
    });
  } catch (err) {
    console.error('❌ Failed to fetch commands:', err);
  }
});

client.on('interactionCreate', async (interaction) => {
  console.log(`=== INTERACTION DEBUG ===`);
  console.log(`Type: ${interaction.type} (${interaction.constructor.name})`);
  console.log(`Is ChatInputCommand: ${interaction.isChatInputCommand()}`);
  console.log(`Is Button: ${interaction.isButton()}`);
  console.log(`Is SelectMenu: ${interaction.isStringSelectMenu()}`);
  console.log(`Is ModalSubmit: ${interaction.isModalSubmit()}`);
  console.log(`Command Name: ${interaction.commandName}`);
  console.log(`Custom ID: ${interaction.customId}`);
  console.log(`========================`);
  
  if (interaction.isChatInputCommand()) {
    console.log(`✅ Processing slash command: ${interaction.commandName}`);
    
    try {
      if (interaction.commandName === 'test') {
        await interaction.reply('✅ Test command works!');
      } else if (interaction.commandName === 'dungeon') {
        await interaction.reply('🏰 Dungeon command works!');
      } else if (interaction.commandName === 'farm') {
        await interaction.reply('🌾 Farm command works!');
      } else {
        await interaction.reply(`❌ Command not found! Received: ${interaction.commandName}`);
      }
    } catch (err) {
      console.error('Error replying to command:', err);
    }
  } else if (interaction.isButton()) {
    console.log(`🔘 Processing button: ${interaction.customId}`);
    try {
      await interaction.reply(`🔘 Button clicked: ${interaction.customId}`);
    } catch (err) {
      console.error('Error replying to button:', err);
    }
  } else {
    console.log(`❓ Unknown interaction type: ${interaction.type}`);
    try {
      await interaction.reply(`❓ Unknown interaction type: ${interaction.type}`);
    } catch (err) {
      console.error('Error replying to unknown interaction:', err);
    }
  }
});

const TOKEN = process.env.TOKEN;
if (!TOKEN) {
  console.error('❌ No TOKEN found in environment variables!');
  process.exit(1);
}

console.log('🚀 Starting bot...');
client.login(TOKEN).catch(err => {
  console.error('❌ Failed to login:', err);
  process.exit(1);
});
