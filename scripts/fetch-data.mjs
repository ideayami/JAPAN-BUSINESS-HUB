/**
 * 総務省統計局「統計ダッシュボード」WebAPIから都道府県別・年次の企業関連指標を取得し、
 * public/data/statistics.json（指標一覧）と statistics-N.json（行データ、700件ずつ）に
 * 未収録の指標だけを追加する。利用条件: 公共データ利用規約（PDL1.0）。出典表示のうえ利用。
 * 実行: node scripts/fetch-data.mjs
 * 値がない年・地域、秘匿（X）表示は掲載しない（0で埋めない）。
 */
import { readFile, writeFile } from 'node:fs/promises';

const API = 'https://dashboard.e-stat.go.jp/api/1.0/Json';
const MIN_YEAR = 2007;
const PREFS = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
// 系列コードは getIndicatorInfo 検索で実在を確認したもの（2026-12-21確認）
// 単位はAPIの単位コード（120=百万円、090=人）を2026-12-21に確認して明記
const WANTED = [
  ['0601010000000010010', '商業年間商品販売額', '百万円'],
  ['0601010100000010010', '卸売業年間商品販売額', '百万円'],
  ['0601010200000010010', '小売業年間商品販売額', '百万円'],
  ['0502010000000010010', '製造品出荷額等', '百万円'],
  ['0701020001030010011', '従業者数（民営）（男）', '人'],
  ['0701020001030010021', '従業者数（民営）（女）', '人'],
];
const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const pick = (o, n) => {
  if (!o || typeof o !== 'object') return undefined;
  const t = n.toLowerCase();
  const k = Object.keys(o).find((k) => k.replace(/^@/, '').toLowerCase() === t);
  return k === undefined ? undefined : o[k];
};
const dir = new URL('../public/data/', import.meta.url);
const meta = JSON.parse(await readFile(new URL('statistics.json', dir), 'utf8'));
const existing = new Set(meta.indicators.map((i) => i.code));
const prefOf = new Map(PREFS.map((p, i) => [`${String(i + 1).padStart(2, '0')}000`, p]));
let added = 0; let addedRows = 0; const newRows = [];
for (const [code, name, unit] of WANTED) {
  if (existing.has(code)) { console.log('skip', code, name); continue; }
  const url = new URL(`${API}/getData`);
  for (const [k, v] of Object.entries({ Lang: 'JP', IndicatorCode: code, Cycle: '3', RegionalRank: '3', IsSeasonalAdjustment: '1', MetaGetFlg: 'Y' })) url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const json = await res.json();
  const root = json.GET_STATS;
  if (String(pick(root?.RESULT, 'status')) !== '0') throw new Error(`${name}: API status ${pick(root?.RESULT, 'status')}`);
  const sd = root.STATISTICAL_DATA;
  const rows = []; const years = new Set();
  for (const row of asArray(sd?.DATA_INF?.DATA_OBJ)) {
    const v = row.VALUE;
    const pref = prefOf.get(String(pick(v, 'regionCode')));
    const m = /^(\d{4})CY00$/.exec(String(pick(v, 'time')));
    if (!pref || !m || String(pick(v, 'indicator')) !== code) continue;
    const year = Number(m[1]); if (year < MIN_YEAR) continue;
    const text = String(v.$ ?? '').replaceAll(',', '').trim();
    const num = text === '' || text === 'X' ? NaN : Number(text);
    if (!Number.isFinite(num)) continue;
    rows.push([pref, name, year, num, unit]); years.add(year);
  }
  if (!rows.length) throw new Error(`${name}: データ0件`);
  const ys = [...years].sort((a, b) => a - b);
  meta.indicators.push({ indicator: name, code, unit, years: [ys[0], ys[ys.length - 1]] });
  newRows.push(...rows); added += 1; addedRows += rows.length;
  console.log('added', code, name, unit, ys[0], '-', ys[ys.length - 1], rows.length, '件');
}
if (added) {
  // 既存最終パートに追記し、700件ごとに新パートを作る
  let partNo = meta.parts.length;
  let last = JSON.parse(await readFile(new URL(meta.parts[partNo - 1], dir), 'utf8'));
  for (const row of newRows) {
    if (last.rows.length >= 700) {
      await writeFile(new URL(meta.parts[partNo - 1], dir), JSON.stringify(last));
      partNo += 1; meta.parts.push(`statistics-${partNo}.json`); last = { rows: [] };
    }
    last.rows.push(row);
  }
  await writeFile(new URL(meta.parts[partNo - 1], dir), JSON.stringify(last));
  meta.total += addedRows;
  meta.retrievedAt = '2026-12-21';
  await writeFile(new URL('statistics.json', dir), JSON.stringify(meta));
}
console.log(`追加 ${added}指標・${addedRows}件 / 合計 ${meta.indicators.length}指標・${meta.total}件・${meta.parts.length}パート`);
