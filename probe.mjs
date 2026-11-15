import { performance } from 'node:perf_hooks';

const url = process.argv.at(2);
const RUNS = 10;
const TIMEOUT_MS = 60_000;

if (!url) {
  console.log('Usage: node probe.mjs <URL>');
  process.exit(1);
}

try {
  let totalBytes = 0;
  let totalMs = 0;

  console.log(`Testing: ${url}\n`);

  for (let i = 1; i <= RUNS; i++) {
    const start = performance.now();
    const res = await fetch(url, {
      cache: 'no-store',
      headers: { 'Accept-Encoding': 'identity' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`HTTP error: ${res.status}`);
    }

    let bytes = 0;
    if (res.body) {
      for await (const chunk of res.body) {
        bytes += chunk.byteLength;
      }
    }

    const durationMs = performance.now() - start;

    totalBytes += bytes;
    totalMs += durationMs;

    console.log(`#${i}: ${(bytes / 1024 / 1024).toFixed(2)} MiB — ${(durationMs / 1000).toFixed(2)} s`);
  }

  const totalSec = totalMs / 1000;
  const avgSec = totalSec / RUNS;
  const totalMiB = totalBytes / 1024 / 1024;
  const speedMbps = (totalBytes * 8) / 1_000_000 / totalSec;

  console.log('\n--- Summary ---');
  console.log(`Total downloaded: ${totalMiB.toFixed(2)} MiB`);
  console.log(`Average time:     ${avgSec.toFixed(2)} s`);
  console.log(`Download speed:   ${speedMbps.toFixed(2)} Mbps`);
} catch (err) {
  console.error('Request failed:', err.message);
  process.exit(1);
}
