const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Web Calculator...');

// Function to run a command and return a promise
function runCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    console.log(`Running: ${command} ${args.join(' ')} in ${cwd}`);
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: true
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });

    child.on('error', (error) => {
      reject(error);
    });
  });
}

async function setup() {
  try {
    // Check if we need to install server dependencies
    const serverNodeModules = path.join(__dirname, 'server', 'node_modules');
    if (!fs.existsSync(serverNodeModules)) {
      console.log('📦 Installing server dependencies...');
      await runCommand('npm', ['install'], path.join(__dirname, 'server'));
      console.log('✅ Server dependencies installed');
    } else {
      console.log('✅ Server dependencies already installed');
    }

    // Check if we need to install client dependencies
    const clientNodeModules = path.join(__dirname, 'client', 'node_modules');
    if (!fs.existsSync(clientNodeModules)) {
      console.log('📦 Installing client dependencies...');
      await runCommand('npm', ['install'], path.join(__dirname, 'client'));
      console.log('✅ Client dependencies installed');
    } else {
      console.log('✅ Client dependencies already installed');
    }

    // Start the server
    console.log('🌟 Starting the server...');
    const server = spawn('node', ['index.js'], {
      cwd: path.join(__dirname, 'server'),
      stdio: 'inherit'
    });

    // Give the server time to start
    setTimeout(() => {
      console.log('🎨 Starting the client...');
      const client = spawn('npm', ['start'], {
        cwd: path.join(__dirname, 'client'),
        stdio: 'inherit',
        shell: true
      });

      // Handle process termination
      process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down...');
        server.kill();
        client.kill();
        process.exit();
      });
    }, 3000);

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

// Run if this is the main module
if (require.main === module) {
  setup();
}

module.exports = { setup };