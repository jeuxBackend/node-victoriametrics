const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const startVictoriaMetrics = () => {
  const binDir = path.join(__dirname, '..', 'bin');
  const dataDir = path.join(__dirname, '..', 'data');
  const binaryName = process.platform === 'win32' ? 'victoria-metrics.exe' : 'victoria-metrics';
  const binaryPath = path.join(binDir, binaryName);
  
  if (!fs.existsSync(binaryPath)) {
    console.error('VictoriaMetrics binary not found. Run: npm run download:vm');
    process.exit(1);
  }
  
  const args = [
    `-storageDataPath=${dataDir}`,
    '-httpListenAddr=:8428',
    '-retentionPeriod=1y',
    '-search.maxQueryDuration=30s'
  ];
  
  console.log('Starting VictoriaMetrics...');
  console.log(`Binary: ${binaryPath}`);
  console.log(`Data directory: ${dataDir}`);
  console.log(`Args: ${args.join(' ')}`);
  
  const vm = spawn(binaryPath, args, {
    stdio: 'inherit',
    detached: false
  });
  
  vm.on('error', (error) => {
    console.error('Failed to start VictoriaMetrics:', error.message);
    process.exit(1);
  });
  
  vm.on('close', (code) => {
    console.log(`VictoriaMetrics exited with code ${code}`);
  });
  
  process.on('SIGINT', () => {
    console.log('\nShutting down VictoriaMetrics...');
    vm.kill('SIGTERM');
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    vm.kill('SIGTERM');
    process.exit(0);
  });
  
  console.log('VictoriaMetrics started on http://localhost:8428');
  console.log('Press Ctrl+C to stop');
};

startVictoriaMetrics();