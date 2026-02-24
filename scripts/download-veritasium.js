#!/usr/bin/env node
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { downloadChannelData } = require('../server/youtube');

async function main() {
  const url = 'https://www.youtube.com/@veritasium';
  const maxVideos = 10;
  const publicDir = path.join(__dirname, '..', 'public');
  const outputPath = path.join(publicDir, 'veritasium_channel_data.json');

  console.log('Downloading 10 videos from Veritasium...');
  const data = await downloadChannelData(url, maxVideos, (p) => {
    process.stdout.write(`\rProgress: ${p.current}/${p.total}`);
  });
  console.log('\nDone.');

  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Saved to ${outputPath}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
