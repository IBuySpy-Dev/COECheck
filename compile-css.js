const { execSync } = require('child_process');
const path = require('path');

// Change to the app directory
process.chdir(path.join(__dirname, 'app'));

try {
  console.log('Compiling SCSS...');
  execSync('npx gulp sass', { stdio: 'inherit' });
  console.log('✅ SCSS compiled successfully!');
} catch (error) {
  console.error('❌ Error compiling SCSS:', error.message);
  process.exit(1);
}
