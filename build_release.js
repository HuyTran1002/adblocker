const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const SRC = path.resolve(__dirname);

const REQUIRED_FILES = [
  'manifest.json', 'background.js', 'inject.js', 'content.js',
  'popup.html', 'popup.css', 'popup.js', 'rules.json', 'icon128.png'
];

function buildPackage(platform) {
  const tmpDir = path.join(os.tmpdir(), `webshield_${platform}_tmp`);

  if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  for (const f of REQUIRED_FILES) {
    fs.copyFileSync(path.join(SRC, f), path.join(tmpDir, f));
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(tmpDir, 'manifest.json'), 'utf8'));

  if (platform === 'chrome') {
    delete manifest.browser_specific_settings;
    manifest.background = { service_worker: 'background.js' };
  } else if (platform === 'firefox') {
    manifest.background = { scripts: ['background.js'] };
    manifest.browser_specific_settings = {
      gecko: {
        id: 'anti-popunder@huytran1002',
        strict_min_version: '115.0'
      }
    };
    if (Array.isArray(manifest.web_accessible_resources)) {
      manifest.web_accessible_resources = manifest.web_accessible_resources.map(entry => {
        const cleaned = Object.assign({}, entry);
        delete cleaned.use_dynamic_url;
        return cleaned;
      });
    }
  }

  fs.writeFileSync(path.join(tmpDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const zipName = `webshield-v${manifest.version}-${platform}.zip`;
  const zipPath = path.join(SRC, zipName);

  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  const psCmd = `powershell -NoProfile -Command "Compress-Archive -Path '${tmpDir}\\*' -DestinationPath '${zipPath}' -Force"`;
  execSync(psCmd, { stdio: 'pipe' });

  fs.rmSync(tmpDir, { recursive: true, force: true });

  const zipStat = fs.statSync(zipPath);
  console.log(`[${platform.toUpperCase()}] Created: ${zipName} (${(zipStat.size / 1024).toFixed(0)} KB)`);
  return zipPath;
}

const rootManifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
console.log(`Building WebShield v${rootManifest.version} packages for Chrome and Firefox...\n`);
for (const file of fs.readdirSync(SRC)) {
  if (/^webshield-v[\d.]+-(chrome|firefox)\.zip$/i.test(file)) {
    try { fs.unlinkSync(path.join(SRC, file)); } catch (e) {}
  }
}
buildPackage('chrome');
buildPackage('firefox');
console.log('\nPackaging complete!');
