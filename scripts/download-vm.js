const fs = require('fs');
const path = require('path');
const https = require('https');
const tar = require('tar');

const platform = process.platform;
const arch = process.arch;

const getBinaryName = () => {
  const archMap = {
    x64: 'amd64',
    arm64: 'arm64',
    arm: 'arm'
  };
  
  const platformMap = {
    linux: 'linux',
    darwin: 'darwin',
    win32: 'windows'
  };
  
  const mappedArch = archMap[arch] || 'amd64';
  const mappedPlatform = platformMap[platform] || 'linux';
  const extension = platform === 'win32' ? '.exe' : '';
  
  return {
    filename: `victoria-metrics-${mappedPlatform}-${mappedArch}${extension}`,
    url: `https://github.com/VictoriaMetrics/VictoriaMetrics/releases/latest/download/victoria-metrics-${mappedPlatform}-${mappedArch}.tar.gz`
  };
};

const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      
      if (response.statusCode !== 200) {
        reject(new Error(`Download failed with status: ${response.statusCode}`));
        return;
      }
      
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
};

const main = async () => {
  try {
    const binDir = path.join(__dirname, '..', 'bin');
    const dataDir = path.join(__dirname, '..', 'data');
    
    if (!fs.existsSync(binDir)) {
      fs.mkdirSync(binDir, { recursive: true });
    }
    
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    const { filename, url } = getBinaryName();
    const tarPath = path.join(binDir, 'vm.tar.gz');
    const binaryPath = path.join(binDir, platform === 'win32' ? 'victoria-metrics.exe' : 'victoria-metrics');
    
    if (fs.existsSync(binaryPath)) {
      console.log('VictoriaMetrics binary already exists');
      return;
    }
    
    console.log('Downloading VictoriaMetrics...');
    await downloadFile(url, tarPath);
    
    console.log('Extracting binary...');
    await tar.extract({
      file: tarPath,
      cwd: binDir
    });
    
    const extractedPath = path.join(binDir, filename);
    if (fs.existsSync(extractedPath)) {
      fs.renameSync(extractedPath, binaryPath);
    }
    
    if (platform !== 'win32') {
      fs.chmodSync(binaryPath, 0o755);
    }
    
    fs.unlinkSync(tarPath);
    console.log('VictoriaMetrics downloaded and ready!');
    
  } catch (error) {
    console.error('Failed to download VictoriaMetrics:', error.message);
    process.exit(1);
  }
};

main();