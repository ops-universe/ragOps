import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

const project = new URL('../', import.meta.url);

function runBenchmark() {
  const stdout = execFileSync(process.execPath, ['src/benchmark.mjs'], {
    cwd: project,
    encoding: 'utf8',
    timeout: 15_000,
  });
  return JSON.parse(stdout);
}

test('the benchmark CLI reproduces rankings across independent processes', () => {
  const reports = runBenchmark();
  const stableFields = ({ elapsedMs, ...report }) => report;
  assert.deepEqual(reports.map(stableFields), runBenchmark().map(stableFields));
  assert.deepEqual(
    reports.map(({ config }) => [config.size, config.strategy]),
    [
      [64, 'lexical'], [64, 'offline'], [64, 'hybrid'],
      [128, 'lexical'], [128, 'offline'], [128, 'hybrid'],
    ],
  );
  assert.match(reports[0].datasetHash, /^[a-f0-9]{64}$/);
  for (const report of reports) {
    assert.equal(report.datasetHash, reports[0].datasetHash);
    assert.equal(report.rows.length, 3);
    for (const row of report.rows) {
      assert.equal(row.retrieved[0], row.relevant[0], row.query);
      assert.ok(row.chunkIds.length > 0 && row.chunkIds.length <= report.config.k);
    }
  }
});
