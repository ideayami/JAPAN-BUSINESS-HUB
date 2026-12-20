import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
test('検証ステータスと未掲載表示がある', () => {
  assert.match(main, /企業自己申告/);
  assert.match(main, /未掲載/);
});
test('公的情報源リンクがある', () => {
  assert.match(main, /houjin-bangou\.nta\.go\.jp/);
  assert.match(main, /info\.gbiz\.go\.jp/);
});
test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
});
