#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function analyzeBundleSize() {
  console.log('🎯 ELITE BUNDLE ANALYSIS (Next.js 15 Optimized)');
  console.log('=' .repeat(60));

  const nextDir = path.join(process.cwd(), '.next');
  if (!fs.existsSync(nextDir)) {
    console.log('❌ Build directory not found. Please run npm run build first.');
    return;
  }

  // Check static chunks
  const chunksDir = path.join(nextDir, 'static', 'chunks');
  if (!fs.existsSync(chunksDir)) {
    console.log('❌ Chunks directory not found.');
    return;
  }

  console.log('\n📊 CHUNK ANALYSIS:');
  
  function collectChunks(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return collectChunks(entryPath);
      }
      if (entry.isFile() && entry.name.endsWith('.js')) {
        const stats = fs.statSync(entryPath);
        return [{
          name: path.relative(chunksDir, entryPath),
          sizeKB: Math.round(stats.size / 1024),
        }];
      }
      return [];
    });
  }

  const allChunks = collectChunks(chunksDir)
    .sort((a, b) => b.sizeKB - a.sizeKB);

  console.log('   Top 10 Chunks:');
  allChunks.slice(0, 10).forEach((chunk, i) => {
    const status = chunk.sizeKB > 100 ? '⚠️' : chunk.sizeKB > 50 ? '🟡' : '✅';
    console.log(`   ${i + 1}. ${status} ${chunk.name}: ${chunk.sizeKB}KB`);
  });

  // Calculate totals
  const totalSize = allChunks.reduce((sum, chunk) => sum + chunk.sizeKB, 0);
  const largeChunks = allChunks.filter(chunk => chunk.sizeKB > 100).length;
  
  console.log('\n📈 OPTIMIZATION RESULTS:');
  console.log(`   Total Chunks: ${allChunks.length}`);
  console.log(`   Total Size: ${totalSize}KB`);
  console.log(`   Large Chunks (>100KB): ${largeChunks}`);
  console.log(`   Average Chunk Size: ${Math.round(totalSize / allChunks.length)}KB`);

  // Performance assessment
  console.log('\n🏆 PERFORMANCE ASSESSMENT:');
  if (totalSize < 800 && largeChunks < 3) {
    console.log('   🎉 ELITE: Exceptional bundle optimization!');
  } else if (totalSize < 1200 && largeChunks < 5) {
    console.log('   ✅ EXCELLENT: Great bundle optimization!');
  } else if (totalSize < 2000) {
    console.log('   👍 GOOD: Solid bundle optimization');
  } else {
    console.log('   📈 NEEDS WORK: Bundle could be optimized further');
  }

  console.log('\n🚀 NEXT STEPS:');
  console.log('   1. Run "npm run build:analyze" for visual analysis');
  console.log('   2. Monitor bundle sizes in CI/CD pipeline');
  console.log('   3. Consider dynamic imports for heavy features');
}

if (require.main === module) {
  analyzeBundleSize();
}

module.exports = { analyzeBundleSize };