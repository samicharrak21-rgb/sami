const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { connectMongo } = require('../src/db/mongo');
const Guild = require('../src/models/Guild');
const User = require('../src/models/User');
const { DATA_DIR } = require('../src/config');
async function run() {
  if (!process.env.MONGODB_URI) {
    console.log('❌ MONGODB_URI missing');
    process.exit(1);
  }
  console.log('⏳ Connecting to MongoDB...');
  await connectMongo(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  // Migrate Guilds
  if (fs.existsSync(DATA_DIR)) {
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
    console.log(`📂 Found ${files.length} guild files...`);
    for (const file of files) {
      try {
        const guildId = path.basename(file, '.json');
        if (!/^\d{17,20}$/.test(guildId)) continue;
        const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
        const data = JSON.parse(raw || '{}');
        await Guild.updateOne({ guildId }, { guildId, data }, { upsert: true });
        console.log(`✅ Migrated guild: ${guildId}`);
      } catch (e) {
        console.error(`❌ Error migrating guild file ${file}:`, e.message);
      }
    }
  }

  // Migrate Users
  const usersDir = path.join(DATA_DIR, 'users');
  if (fs.existsSync(usersDir)) {
    const userFiles = fs.readdirSync(usersDir).filter(f => f.endsWith('.json'));
    console.log(`📂 Found ${userFiles.length} user files...`);
    for (const file of userFiles) {
      try {
        const userId = path.basename(file, '.json');
        if (!/^\d{17,20}$/.test(userId)) continue;
        const raw = fs.readFileSync(path.join(usersDir, file), 'utf8');
        const data = JSON.parse(raw || '{}');
        await User.updateOne({ userId }, { userId, data }, { upsert: true });
        console.log(`✅ Migrated user: ${userId}`);
      } catch (e) {
        console.error(`❌ Error migrating user file ${file}:`, e.message);
      }
    }
  }
  console.log('🏁 Migration completed successfully');
  process.exit(0);
}
run();
