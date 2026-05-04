#!/usr/bin/env node

// Railway deployment debug script
const fs = require('fs');

console.log('🔍 Railway Deployment Debug Tool\n');

// Check 1: Environment variables template
console.log('📋 Checking .env.example...');
try {
  const envExample = fs.readFileSync('.env.example', 'utf8');
  console.log('✅ .env.example found');
  console.log('Content:');
  console.log(envExample);
} catch (err) {
  console.log('❌ .env.example not found');
}

// Check 2: Railway configuration
console.log('\n🚂 Checking railway.json...');
try {
  const railwayConfig = JSON.parse(fs.readFileSync('railway.json', 'utf8'));
  console.log('✅ railway.json found');
  console.log('Configuration:');
  console.log(JSON.stringify(railwayConfig, null, 2));
} catch (err) {
  console.log('❌ railway.json not found or invalid');
}

// Check 3: Nixpacks configuration
console.log('\n📦 Checking nixpacks.toml...');
try {
  const nixpacks = fs.readFileSync('nixpacks.toml', 'utf8');
  console.log('✅ nixpacks.toml found');
  console.log('Content:');
  console.log(nixpacks);
} catch (err) {
  console.log('❌ nixpacks.toml not found');
}

// Check 4: Procfile
console.log('\n📄 Checking Procfile...');
try {
  const procfile = fs.readFileSync('Procfile', 'utf8');
  console.log('✅ Procfile found');
  console.log('Content:');
  console.log(procfile);
} catch (err) {
  console.log('❌ Procfile not found');
}

// Check 5: Package.json
console.log('\n📦 Checking package.json...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  console.log('✅ package.json found');
  console.log('Dependencies:', Object.keys(packageJson.dependencies || {}));
  console.log('Dev Dependencies:', Object.keys(packageJson.devDependencies || {}));
  console.log('Scripts:', packageJson.scripts);
} catch (err) {
  console.log('❌ package.json not found or invalid');
}

// Check 6: Health check
console.log('\n💓 Checking health check system...');
try {
  const health = fs.readFileSync('src/health.js', 'utf8');
  console.log('✅ health.js found');
  if (health.includes('0.0.0.0')) {
    console.log('✅ Port binding to 0.0.0.0');
  } else {
    console.log('❌ Port binding issue');
  }
} catch (err) {
  console.log('❌ health.js not found');
}

// Check 7: Config file
console.log('\n⚙️ Checking config.js...');
try {
  const config = fs.readFileSync('src/config.js', 'utf8');
  console.log('✅ config.js found');
  if (config.includes('TOKEN')) {
    console.log('✅ TOKEN variable found');
  }
  if (config.includes('prefix')) {
    console.log('✅ prefix variable found');
  }
} catch (err) {
  console.log('❌ config.js not found');
}

console.log('\n🎯 Common Railway Issues & Solutions:');
console.log('');
console.log('1. "service unavailable" → Check Discord token validity');
console.log('2. "build failed" → Check canvas dependency (should be in devDependencies)');
console.log('3. "health check failed" → Check port binding (should be 0.0.0.0)');
console.log('4. "token invalid" → Regenerate bot token in Discord Developer Portal');
console.log('5. "missing intents" → Enable Message Content Intent in Discord Developer Portal');
console.log('');
console.log('📋 Required Environment Variables for Railway:');
console.log('- TOKEN: Discord bot token');
console.log('- CLIENT_ID: Bot application ID');
console.log('- OWNER_ID: Your Discord user ID');
console.log('- PREFIX: Command prefix (usually !)');
console.log('- EMPRESS_ENABLED: true');
console.log('');
console.log('🔧 Discord Developer Portal Setup:');
console.log('1. Go to https://discord.com/developers/applications');
console.log('2. Select your application');
console.log('3. Go to "Bot" section');
console.log('4. Enable Message Content Intent');
console.log('5. Copy token and regenerate if needed');
console.log('6. Copy Application ID (CLIENT_ID)');
console.log('');
console.log('🚀 After fixing issues:');
console.log('1. Commit and push changes to GitHub');
console.log('2. Railway will automatically redeploy');
console.log('3. Check Railway logs for detailed error messages');
