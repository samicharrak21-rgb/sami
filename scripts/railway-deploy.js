#!/usr/bin/env node

// Railway Deployment Script
// This script helps prepare the bot for Railway deployment

const fs = require('fs');
const path = require('path');

console.log('🚀 Preparing Sami Bot for Railway deployment...\n');

// Check if .env exists
if (!fs.existsSync('.env')) {
  console.log('⚠️  .env file not found!');
  console.log('Please copy .env.example to .env and add your bot credentials.');
  process.exit(1);
}

// Check required environment variables
const envContent = fs.readFileSync('.env', 'utf8');
const requiredVars = ['TOKEN', 'CLIENT_ID', 'OWNER_ID'];

let missingVars = [];
requiredVars.forEach(varName => {
  if (!envContent.includes(`${varName}=`) || envContent.includes(`${varName}=your_`)) {
    missingVars.push(varName);
  }
});

if (missingVars.length > 0) {
  console.log('❌ Missing required environment variables:');
  missingVars.forEach(varName => console.log(`   - ${varName}`));
  console.log('\nPlease update your .env file with the correct values.');
  process.exit(1);
}

// Check if package.json is valid
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!packageJson.scripts?.start) {
    console.log('⚠️  No start script found in package.json');
  }
} catch (err) {
  console.log('❌ Invalid package.json file');
  process.exit(1);
}

// Check Railway files
const railwayFiles = [
  'railway.json',
  'nixpacks.toml', 
  'Procfile'
];

console.log('📁 Checking Railway configuration files...');
railwayFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} - missing!`);
  }
});

console.log('\n🎯 Ready for Railway deployment!');
console.log('\n📋 Next steps:');
console.log('1. Push your code to GitHub');
console.log('2. Create a new project on Railway');
console.log('3. Connect your GitHub repository');
console.log('4. Add environment variables in Railway dashboard');
console.log('5. Deploy! 🚀');

console.log('\n📖 For detailed instructions, see RAILWAY.md');
