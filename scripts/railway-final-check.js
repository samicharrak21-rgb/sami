#!/usr/bin/env node

// Final Railway deployment preparation check
const fs = require('fs');
const path = require('path');

console.log('🚀 Final Railway deployment preparation...\n');

const checks = [];

// Check 1: All required files for Railway
function checkRailwayFiles() {
  console.log('📁 Checking Railway deployment files...');
  
  const railwayFiles = [
    'railway.json',
    'nixpacks.toml', 
    'Procfile',
    'Dockerfile',
    '.dockerignore',
    '.railway-ignore'
  ];
  
  let allFilesExist = true;
  
  railwayFiles.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`   ✅ ${file}`);
    } else {
      console.log(`   ❌ ${file} - MISSING!`);
      allFilesExist = false;
    }
  });
  
  checks.push({ name: 'Railway Files', status: allFilesExist ? 'PASS' : 'FAIL' });
  return allFilesExist;
}

// Check 2: Package.json is production ready
function checkPackageJson() {
  console.log('\n📦 Checking package.json for production...');
  
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    const issues = [];
    
    // Check if canvas is in devDependencies
    if (packageJson.dependencies && packageJson.dependencies.canvas) {
      issues.push('canvas should be in devDependencies for Railway');
    }
    
    if (packageJson.devDependencies && packageJson.devDependencies.canvas) {
      console.log(`   ✅ canvas correctly in devDependencies`);
    }
    
    // Check engines
    if (!packageJson.engines || !packageJson.engines.node) {
      issues.push('Missing Node.js engine specification');
    } else {
      console.log(`   ✅ Node.js engine: ${packageJson.engines.node}`);
    }
    
    // Check scripts
    const requiredScripts = ['start', 'deploy'];
    requiredScripts.forEach(script => {
      if (!packageJson.scripts[script]) {
        issues.push(`Missing script: ${script}`);
      } else {
        console.log(`   ✅ Script ${script}: ${packageJson.scripts[script]}`);
      }
    });
    
    if (issues.length === 0) {
      console.log('   ✅ package.json is production ready');
    } else {
      issues.forEach(issue => console.log(`   ⚠️ ${issue}`));
    }
    
    checks.push({ name: 'Package.json', status: issues.length === 0 ? 'PASS' : 'WARN' });
    return issues.length === 0;
  } catch (err) {
    console.log(`   ❌ Failed to read package.json: ${err.message}`);
    checks.push({ name: 'Package.json', status: 'FAIL' });
    return false;
  }
}

// Check 3: Environment variables template
function checkEnvTemplate() {
  console.log('\n🔧 Checking environment variables...');
  
  try {
    const envExample = fs.readFileSync('.env.example', 'utf8');
    
    const requiredVars = ['TOKEN', 'CLIENT_ID', 'OWNER_ID'];
    const optionalVars = ['CLIENT_SECRET', 'PREFIX', 'EMPRESS_ENABLED'];
    
    let allRequiredVars = true;
    
    console.log('   Required variables:');
    requiredVars.forEach(varName => {
      if (envExample.includes(varName)) {
        console.log(`     ✅ ${varName}`);
      } else {
        console.log(`     ❌ ${varName} - MISSING!`);
        allRequiredVars = false;
      }
    });
    
    console.log('   Optional variables:');
    optionalVars.forEach(varName => {
      if (envExample.includes(varName)) {
        console.log(`     ✅ ${varName}`);
      } else {
        console.log(`     ⚠️ ${varName} - missing (optional)`);
      }
    });
    
    checks.push({ name: 'Environment Variables', status: allRequiredVars ? 'PASS' : 'FAIL' });
    return allRequiredVars;
  } catch (err) {
    console.log(`   ❌ Failed to read .env.example: ${err.message}`);
    checks.push({ name: 'Environment Variables', status: 'FAIL' });
    return false;
  }
}

// Check 4: Health check system
function checkHealthSystem() {
  console.log('\n💓 Checking health check system...');
  
  try {
    const healthContent = fs.readFileSync('src/health.js', 'utf8');
    
    const requiredElements = [
      { name: 'HTTP server', pattern: /http\.createServer/ },
      { name: 'Port binding (0.0.0.0)', pattern: /0\.0\.0\.0/ },
      { name: 'startHealthCheck function', pattern: /function startHealthCheck/ },
      { name: 'setBotReady function', pattern: /function setBotReady/ },
      { name: 'Graceful shutdown', pattern: /SIGTERM|SIGINT/ },
      { name: 'JSON response', pattern: /Content-Type.*application\/json/ }
    ];
    
    let allElementsOk = true;
    
    requiredElements.forEach(element => {
      if (healthContent.match(element.pattern)) {
        console.log(`   ✅ ${element.name}`);
      } else {
        console.log(`   ❌ ${element.name} - MISSING!`);
        allElementsOk = false;
      }
    });
    
    checks.push({ name: 'Health System', status: allElementsOk ? 'PASS' : 'FAIL' });
    return allElementsOk;
  } catch (err) {
    console.log(`   ❌ Failed to read health.js: ${err.message}`);
    checks.push({ name: 'Health System', status: 'FAIL' });
    return false;
  }
}

// Check 5: Railway configuration
function checkRailwayConfig() {
  console.log('\n🚂 Checking Railway configuration...');
  
  try {
    const railwayConfig = JSON.parse(fs.readFileSync('railway.json', 'utf8'));
    
    const issues = [];
    
    // Check build configuration
    if (!railwayConfig.build) {
      issues.push('Missing build configuration');
    } else {
      if (!railwayConfig.build.builder) {
        issues.push('Missing build builder');
      } else {
        console.log(`   ✅ Builder: ${railwayConfig.build.builder}`);
      }
      
      if (railwayConfig.build.buildCommand) {
        console.log(`   ✅ Build command: ${railwayConfig.build.buildCommand}`);
      }
    }
    
    // Check deploy configuration
    if (!railwayConfig.deploy) {
      issues.push('Missing deploy configuration');
    } else {
      if (!railwayConfig.deploy.startCommand) {
        issues.push('Missing start command');
      } else {
        console.log(`   ✅ Start command: ${railwayConfig.deploy.startCommand}`);
      }
      
      if (railwayConfig.deploy.healthcheckPath) {
        console.log(`   ✅ Health check path: ${railwayConfig.deploy.healthcheckPath}`);
      }
      
      if (railwayConfig.deploy.restartPolicyType) {
        console.log(`   ✅ Restart policy: ${railwayConfig.deploy.restartPolicyType}`);
      }
    }
    
    if (issues.length === 0) {
      console.log('   ✅ Railway configuration is optimal');
    } else {
      issues.forEach(issue => console.log(`   ⚠️ ${issue}`));
    }
    
    checks.push({ name: 'Railway Config', status: issues.length === 0 ? 'PASS' : 'WARN' });
    return issues.length === 0;
  } catch (err) {
    console.log(`   ❌ Failed to read railway.json: ${err.message}`);
    checks.push({ name: 'Railway Config', status: 'FAIL' });
    return false;
  }
}

// Check 6: Core bot files
function checkCoreFiles() {
  console.log('\n🤖 Checking core bot files...');
  
  const coreFiles = [
    'src/index.js',
    'src/config.js',
    'src/health.js',
    'src/events/ready.js',
    'src/events/interactionCreate.js',
    'src/events/messageCreate.js',
    'src/commands/rpg/farm.js',
    'src/commands/rpg/dungeon.js',
    'src/commands/utility/afk.js',
    'src/systems/afk.js',
    'src/utils/nicknameManager.js'
  ];
  
  let allFilesExist = true;
  
  coreFiles.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`   ✅ ${file}`);
    } else {
      console.log(`   ❌ ${file} - MISSING!`);
      allFilesExist = false;
    }
  });
  
  checks.push({ name: 'Core Files', status: allFilesExist ? 'PASS' : 'FAIL' });
  return allFilesExist;
}

// Check 7: Error handling
function checkErrorHandling() {
  console.log('\n🛡️ Checking error handling...');
  
  try {
    const indexContent = fs.readFileSync('src/index.js', 'utf8');
    
    const errorHandlers = [
      { name: 'Uncaught exception', pattern: /uncaughtException/ },
      { name: 'Unhandled rejection', pattern: /unhandledRejection/ },
      { name: 'Discord error', pattern: /client\.on\('error'/ },
      { name: 'Login error handling', pattern: /\.catch\(/ }
    ];
    
    let allHandlersPresent = true;
    
    errorHandlers.forEach(handler => {
      if (indexContent.match(handler.pattern)) {
        console.log(`   ✅ ${handler.name}`);
      } else {
        console.log(`   ❌ ${handler.name} - MISSING!`);
        allHandlersPresent = false;
      }
    });
    
    checks.push({ name: 'Error Handling', status: allHandlersPresent ? 'PASS' : 'WARN' });
    return allHandlersPresent;
  } catch (err) {
    console.log(`   ❌ Failed to check error handling: ${err.message}`);
    checks.push({ name: 'Error Handling', status: 'FAIL' });
    return false;
  }
}

// Generate final report
function generateReport() {
  console.log('\n📋 FINAL RAILWAY DEPLOYMENT REPORT');
  console.log('='.repeat(60));
  
  checks.forEach(check => {
    const status = check.status === 'PASS' ? '✅' : check.status === 'WARN' ? '⚠️' : '❌';
    console.log(`${status} ${check.name}: ${check.status}`);
  });
  
  const passedChecks = checks.filter(c => c.status === 'PASS').length;
  const warnChecks = checks.filter(c => c.status === 'WARN').length;
  const failedChecks = checks.filter(c => c.status === 'FAIL').length;
  const totalChecks = checks.length;
  
  console.log('='.repeat(60));
  console.log(`📊 Summary: ${passedChecks} PASS, ${warnChecks} WARN, ${failedChecks} FAIL / ${totalChecks} total`);
  
  if (failedChecks === 0) {
    console.log('\n🎉 Bot is READY for Railway deployment!');
    console.log('\n🚀 DEPLOYMENT STEPS:');
    console.log('1. Commit and push to GitHub:');
    console.log('   git add .');
    console.log('   git commit -m "Ready for Railway deployment"');
    console.log('   git push origin main');
    console.log('\n2. Create Railway project:');
    console.log('   - Go to railway.app');
    console.log('   - Click "New Project"');
    console.log('   - Select "Deploy from GitHub repo"');
    console.log('   - Choose your repository');
    console.log('\n3. Add environment variables:');
    console.log('   - TOKEN: Your Discord bot token');
    console.log('   - CLIENT_ID: Your bot application ID');
    console.log('   - OWNER_ID: Your Discord user ID');
    console.log('\n4. Deploy and monitor!');
    console.log('   - Railway will build and deploy automatically');
    console.log('   - Check logs for any issues');
    console.log('   - Bot will be available 24/7! 🎊');
    
    return true;
  } else {
    console.log('\n⚠️ Bot has issues that must be fixed before deployment!');
    console.log('Please fix the FAILED checks above.');
    return false;
  }
}

// Run all checks
function runFinalCheck() {
  const results = [
    checkRailwayFiles(),
    checkPackageJson(),
    checkEnvTemplate(),
    checkHealthSystem(),
    checkRailwayConfig(),
    checkCoreFiles(),
    checkErrorHandling()
  ];
  
  return generateReport();
}

// Execute the final check
runFinalCheck();
