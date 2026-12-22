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
test('法人数集計（公的確認済み）と出典表示がある', () => {
  assert.match(main, /corporations\.json/);
  assert.match(main, /公的確認済み/);
  const corp = JSON.parse(readFileSync(new URL('../public/data/corporations.json', import.meta.url), 'utf8'));
  assert.equal(corp.byPrefType.reduce((s, r) => s + r[2], 0), corp.activeTotal);
  const stats = JSON.parse(readFileSync(new URL('../public/data/statistics.json', import.meta.url), 'utf8'));
  assert.ok(stats.indicators.length >= 100);
});
test('地域比較・取引先チェック・補助金案内がある', () => {
  assert.match(main, /renderCompare/);
  assert.match(main, /renderCheck/);
  assert.match(main, /renderSupport/);
  assert.match(main, /jgrants-portal\.go\.jp/);
  assert.match(main, /信用評価を行いません/);
});
test('法人番号検査用数字の計算（国税庁の例）', () => {
  // 基礎番号700110005901 → 検査用数字8（国税庁資料の例）
  const base12 = '700110005901';
  let sum = 0;
  for (let n = 1; n <= 12; n++) { const d = base12.charCodeAt(12 - n) - 48; sum += n % 2 === 0 ? d * 2 : d; }
  assert.equal(9 - (sum % 9), 8);
  assert.match(main, /corporateNumberCheckDigit/);
});
test('統計拡充（129指標）とCSV・前回差・割合表示がある', () => {
  assert.match(main, /downloadCsv/);
  assert.match(main, /前回公表値との差/);
  assert.match(main, /表示範囲に占める割合/);
  const stats = JSON.parse(readFileSync(new URL('../public/data/statistics.json', import.meta.url), 'utf8'));
  assert.ok(stats.indicators.length >= 129);
  assert.equal(stats.retrievedAt, '2026-12-21');
  assert.ok(stats.indicators.some((i) => i.indicator === '商業年間商品販売額'));
  assert.ok(stats.indicators.some((i) => i.indicator === '製造品出荷額等'));
});
test('地域詳細・業種詳細・検索への公開データ統合がある', () => {
  assert.match(main, /renderRegionDetail/);
  assert.match(main, /renderIndustryDetail/);
  assert.match(main, /#\/region\//);
  assert.match(main, /#\/industry\//);
  assert.match(main, /loadFacilities/);
  assert.match(main, /外部公開データ（公的確認済みではありません）/);
  assert.match(main, /住所欄の行政区域名からこの都道府県と判定できるもののみ/);
  assert.match(main, /prefOfFacility/);
  assert.match(main, /全国順位（計算値）/);
});
test('企業詳細・検索絞り込み・トップ概要がある', () => {
  assert.match(main, /renderCompanyDetail/);
  assert.match(main, /#\/company\//);
  assert.match(main, /openstreetmap\.org/);
  assert.match(main, /近隣の企業・事業体/);
  assert.match(main, /公式サイトあり/);
  assert.match(main, /さらに100件表示/);
  assert.match(main, /掲載データの概要/);
});
