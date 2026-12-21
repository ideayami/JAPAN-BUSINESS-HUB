import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const INDUSTRIES = ['農業・林業・漁業','建設業','製造業','情報通信業','運輸・物流業','卸売・小売業','金融・保険業','不動産業','宿泊・飲食業','医療・福祉','教育','サービス業','その他'];

const SOURCES = [
  { name: '国税庁 法人番号公表サイト', url: 'https://www.houjin-bangou.nta.go.jp/', note: '法人番号の指定を受けた法人等の基本3情報（商号又は名称、本店又は主たる事務所の所在地、法人番号）を検索できる公式サイト。ダウンロード機能やWeb-API機能によるデータ取得も提供されています。コンテンツは公共データ利用規約（第1.0版）（PDL1.0）に準拠した条件で利用でき、本サイトの実データページでは全件データを加工・集計した都道府県別・法人種別別の法人数（公的確認済み）を掲載しています。' },
  { name: 'gBizINFO（経済産業省）', url: 'https://info.gbiz.go.jp/', note: '法人番号または法人名で法人のプロフィールを参照できる経済産業省の公式サイト。法人種別や本社所在地等の条件でも検索できます。' },
  { name: 'e-Stat（政府統計の総合窓口）', url: 'https://www.e-stat.go.jp/', note: '各府省の統計データを検索・閲覧できる政府統計の総合窓口。本サイトの都道府県別事業所数は、総務省統計局「統計ダッシュボード」経由で取得した公式統計です。' },
  { name: '総務省 日本標準産業分類', url: 'https://www.soumu.go.jp/toukei_toukatsu/index/seido/sangyo/02toukatsu01_03000044.html', note: '業種分類の基準。本サイトの業種別カテゴリは日本標準産業分類の大分類（農業，林業／漁業／建設業／製造業／情報通信業／運輸業，郵便業／卸売業，小売業／金融業，保険業／不動産業，物品賃貸業／宿泊業，飲食サービス業／教育，学習支援業／医療，福祉 等）に対応しています。' },
];

interface Company { name: string; region: string; industry: string; description: string; website: string; status: string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN BUSINESS HUB</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/search">全国企業検索</a>
        <a href="#/industries">業種別</a>
        <a href="#/regions">地域別</a>
        <a href="#/register">企業登録</a>
        <a href="#/matching">マッチング</a>
        <a href="#/compare">地域比較</a>
        <a href="#/check">取引先チェック</a>
        <a href="#/support">補助金・支援</a>
        <a href="#/data">実データ</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN BUSINESS HUB — 全国企業・事業者情報統合プラットフォーム</p>
    <p>開発・運用は完全無料です。確認できない情報は未掲載とし、推測で補完しません。</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '企業情報は出典と最終確認日時を確認してください。公的確認済み・企業自己申告・未確認を区別して表示します。');
}

function downloadCsv(filename: string, rows: string[][]): void {
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const blob = new Blob(['\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  URL.revokeObjectURL(a.href);
}

function loadCompanies(): Company[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-business-hub:companies') ?? '[]') as Company[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

const INDUSTRY_INFO: Record<string, { overview: string; indicators: string[] }> = {
  '農業・林業・漁業': { overview: '日本標準産業分類の大分類「農業，林業」および「漁業」に相当。耕種・畜産農業、林業、水産養殖業など。', indicators: ['事業所数（農林漁業）'] },
  '建設業': { overview: '日本標準産業分類の大分類「建設業」。総合工事業、職別工事業、設備工事業など。', indicators: ['事業所数（建設業）'] },
  '製造業': { overview: '日本標準産業分類の大分類「製造業」。食料品・化学・金属・機械などの製造加工を行う事業所。', indicators: ['事業所数（製造業）'] },
  '情報通信業': { overview: '日本標準産業分類の大分類「情報通信業」。通信業、放送業、情報サービス業、インターネット附随サービス業など。', indicators: ['事業所数（情報通信業）'] },
  '運輸・物流業': { overview: '日本標準産業分類の大分類「運輸業，郵便業」。鉄道・道路旅客貨物運送、倉庫業、郵便業など。', indicators: ['事業所数（運輸業，郵便業）'] },
  '卸売・小売業': { overview: '日本標準産業分類の大分類「卸売業，小売業」。有体的商品を購入して販売する事業所。', indicators: ['卸売業事業所数', '小売業事業所数'] },
  '金融・保険業': { overview: '日本標準産業分類の大分類「金融業，保険業」。銀行業、証券業、保険業など。', indicators: ['事業所数（金融業，保険業）'] },
  '不動産業': { overview: '日本標準産業分類の大分類「不動産業，物品賃貸業」。不動産取引業、不動産賃貸業・管理業、物品賃貸業など。', indicators: ['事業所数（不動産業，物品賃貸業）'] },
  '宿泊・飲食業': { overview: '日本標準産業分類の大分類「宿泊業，飲食サービス業」。旅館・ホテル、飲食店、持ち帰り・配達飲食サービス業など。', indicators: ['事業所数（宿泊業，飲食サービス業）'] },
  '医療・福祉': { overview: '日本標準産業分類の大分類「医療，福祉」。医療業、保健衛生、社会保険・社会福祉・介護事業など。', indicators: ['事業所数（医療，福祉）'] },
  '教育': { overview: '日本標準産業分類の大分類「教育，学習支援業」。学校教育、その他の教育・学習支援業など。', indicators: ['事業所数（教育，学習支援業）'] },
  'サービス業': { overview: '日本標準産業分類の大分類「生活関連サービス業，娯楽業」および「サービス業（他に分類されないもの）」に相当。洗濯・理容・美容、娯楽業、廃棄物処理業、自動車整備業など。', indicators: ['事業所数（生活関連サービス業，娯楽業）', '事業所数（サービス業（他に分類されないもの））'] },
  'その他': { overview: '上記に当てはまらない業種。全国の事業所数（民営）の公式統計を表示します。', indicators: ['事業所数（民営）'] },
};

type StatRow = [string, string, number, number, string];
let statsCache: StatRow[] | null = null;
async function loadStats(): Promise<StatRow[]> {
  if (statsCache) return statsCache;
  const res = await fetch('data/statistics.json');
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as StatsFile;
  const rows: StatRow[] = data.rows ? [...data.rows] : [];
  for (const part of data.parts ?? []) {
    const pr = await fetch(`data/${part}`);
    const pj = (await pr.json()) as { rows: StatRow[] };
    rows.push(...pj.rows);
  }
  statsCache = rows;
  return rows;
}
function latestNational(rows: StatRow[], indicator: string): { year: number; total: number; unit: string } | null {
  const target = rows.filter((r) => r[1] === indicator);
  if (!target.length) return null;
  const year = Math.max(...target.map((r) => r[2]));
  const inYear = target.filter((r) => r[2] === year);
  return { year, total: inYear.reduce((sum, r) => sum + r[3], 0), unit: inYear[0]?.[4] ?? '' };
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '出典：上記公式ページ／確認日：2026-12-20／確認状態：公式情報で確認'), link);
    grid.append(card);
  }
  return grid;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '日本全国の企業・事業者情報'), notice());
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['全国企業検索', '企業名・地域・業種で検索', '#/search'],
    ['業種別企業データベース', '業種分類から企業を探す', '#/industries'],
    ['地域別ビジネス情報', '47都道府県の企業情報', '#/regions'],
    ['企業プロフィール登録', '自社情報を登録（このブラウザ内）', '#/register'],
    ['ビジネスマッチング', '取引・協業の募集を登録', '#/matching'],
    ['地域比較', '2都道府県の法人数・事業所数・従業者数を比較', '#/compare'],
    ['取引先チェック', '法人番号の形式確認と公的確認の手順', '#/check'],
    ['補助金・支援', '公式の補助金・支援制度への案内', '#/support'],
    ['実データ', '公式統計・法人数集計・公開データ企業', '#/data'],
    ['データソース', '公的情報源と利用条件', '#/sources'],
  ];
  for (const [title, text, href] of cards) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '開く');
    link.href = href;
    card.append(el('h3', '', title), el('p', '', text), link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderSearch(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国企業検索'), notice(),
    el('p', '', '実データページでは、公開データ（Wikidata、CC0）から取得した国内企業・事業体6,765件（外部公開データ）と、総務省統計局の公式統計による都道府県別事業所数・従業者数など、国税庁法人番号公表サイト全件データの集計による都道府県別・法人種別別の法人数（公的確認済み）を検索できます。法人番号・商号・所在地の公的確認は国税庁「法人番号公表サイト」、法人プロフィールは経済産業省「gBizINFO」で確認できます（いずれも2026-12-20に公式ページで確認）。このページでは、このブラウザに登録した企業を検索できます。'));
  const search = el('input', 'input');
  search.placeholder = '企業名・事業内容で検索';
  search.setAttribute('aria-label', '企業名・事業内容で検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    const q = search.value.trim();
    const found = loadCompanies().filter((c) => !q || c.name.includes(q) || c.description.includes(q) || c.industry.includes(q) || c.region.includes(q));
    for (const company of found) {
      const card = el('article', 'card');
      card.append(el('h3', '', company.name),
        el('p', '', `所在地：${company.region || '未掲載'}／業種：${company.industry}`),
        el('p', '', company.description || '事業内容：未掲載'),
        el('p', 'meta', `検証ステータス：${company.status}／出典：企業自己申告（このブラウザ内）`));
      if (company.website) {
        const link = el('a', 'button secondary', '公式サイト');
        link.href = company.website; link.target = '_blank'; link.rel = 'noopener noreferrer';
        card.append(link);
      }
      list.append(card);
    }
    if (!found.length) list.append(el('p', '', '該当する企業がありません。企業登録から登録できます。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

async function renderIndustries(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '業種別企業データベース'), notice(),
    el('p', '', '業種分類は総務省「日本標準産業分類」の大分類に対応しています。事業所数は総務省統計局「統計ダッシュボード」の公式統計（都道府県別値の合計）です。'));
  const grid = el('div', 'card-grid');
  const companies = loadCompanies();
  let rows: StatRow[] = [];
  try { rows = await loadStats(); } catch { rows = []; }
  for (const industry of INDUSTRIES) {
    const card = el('article', 'card');
    const count = companies.filter((c) => c.industry === industry).length;
    const info = INDUSTRY_INFO[industry] ?? { overview: '', indicators: [] };
    card.append(el('h3', '', industry), el('p', '', info.overview));
    for (const indicator of info.indicators) {
      const latest = latestNational(rows, indicator);
      if (latest) card.append(el('p', '', `${indicator}：全国 ${latest.total.toLocaleString('ja-JP')}${latest.unit}（${latest.year}年、47都道府県合計）`));
    }
    card.append(el('p', '', `登録企業：${count}件（このブラウザ内）`),
      el('p', 'meta', '出典：総務省 日本標準産業分類／総務省統計局 統計ダッシュボード（公共データ利用規約PDL1.0）／確認日：2026-12-20／確認状態：公式情報で確認'));
    const link = el('a', 'button secondary', '実データで都道府県別を見る');
    link.href = '#/data';
    card.append(link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

async function renderRegions(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '地域別ビジネス情報'), notice(),
    el('p', '', '事業所数は総務省統計局「統計ダッシュボード」の公式統計です。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const companies = loadCompanies();
  let rows: StatRow[] = [];
  try { rows = await loadStats(); } catch { rows = []; }
  const valueOf = (pref: string, indicator: string): string => {
    const target = rows.filter((r) => r[0] === pref && r[1] === indicator);
    if (!target.length) return '';
    const latest = target.reduce((a, b) => (b[2] > a[2] ? b : a));
    return `${indicator}：${latest[3].toLocaleString('ja-JP')}${latest[4]}（${latest[2]}年）`;
  };
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      const count = companies.filter((c) => c.region.includes(pref)).length;
      card.append(el('h3', '', pref),
        el('p', '', valueOf(pref, '事業所数（民営）')),
        el('p', '', valueOf(pref, '商業事業所数')),
        el('p', '', `登録企業：${count}件（このブラウザ内）`),
        el('p', 'meta', '出典：総務省統計局 統計ダッシュボード（公共データ利用規約PDL1.0）／確認日：2026-12-20／確認状態：公式情報で確認'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

function renderRegister(): void {
  const page = el('section', '');
  page.append(el('h1', '', '企業プロフィール登録'), notice(),
    el('p', '', '登録情報はこのブラウザ内に保存され、検証ステータスは「企業自己申告・未確認」となります。公開前に審査する仕組みは段階実装します。個人事業主の個人情報は必要以上に登録しないでください。'));
  const form = el('form', 'form');
  const name = el('input', 'input'); name.required = true; name.placeholder = '企業名';
  const region = el('input', 'input'); region.placeholder = '所在地（都道府県・市区町村）';
  const industry = el('select', 'input');
  for (const i of INDUSTRIES) { const opt = el('option', '', i); opt.value = i; industry.append(opt); }
  const description = el('input', 'input'); description.placeholder = '事業内容・商品・サービス';
  const website = el('input', 'input'); website.type = 'url'; website.placeholder = '公式サイトURL';
  const submit = el('button', 'button', '登録する'); submit.type = 'submit';
  const message = el('p', 'meta', '');
  form.append(name, region, industry, description, website, submit, message);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const companies = loadCompanies();
    companies.unshift({ name: name.value.trim(), region: region.value.trim(), industry: industry.value, description: description.value.trim(), website: website.value.trim(), status: '企業自己申告・未確認' });
    localStorage.setItem('japan-business-hub:companies', JSON.stringify(companies));
    message.textContent = '登録しました。全国企業検索で確認できます。';
    form.reset();
  });
  page.append(form);
  root.replaceChildren(page);
}

interface Offer { kind: string; title: string; region: string; condition: string }
function renderMatching(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'ビジネスマッチング'), notice(),
    el('p', '', '仕入先・販売先・製造委託・共同開発などの募集を登録できます。AIによる候補提示は補助機能とし、取引成立を保証しません。登録内容はこのブラウザ内に保存されます。'));
  const key = 'japan-business-hub:offers';
  let items: Offer[] = [];
  try { items = JSON.parse(localStorage.getItem(key) ?? '[]') as Offer[]; } catch { items = []; }
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    if (!items.length) card.append(el('p', '', '募集はまだありません。'));
    for (const item of items) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      row.append(el('span', '', `${item.kind}／${item.title}／希望地域：${item.region || '未入力'}／条件：${item.condition || '未入力'}`), del);
      card.append(row);
    }
  };
  draw();
  const form = el('form', 'row');
  const kind = el('select', 'input inline-input');
  for (const k of ['仕入先募集','販売先募集','製造委託先募集','共同開発','業務提携','技術提携','物流提携','OEM・ODM','地域企業間連携','その他']) {
    const opt = el('option', '', k); opt.value = k; kind.append(opt);
  }
  const title = el('input', 'input'); title.required = true; title.placeholder = '募集内容';
  const region = el('input', 'input'); region.placeholder = '希望地域';
  const condition = el('input', 'input'); condition.placeholder = '条件';
  const add = el('button', 'button secondary', '登録'); add.type = 'submit';
  form.append(kind, title, region, condition, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.push({ kind: kind.value, title: title.value.trim(), region: region.value.trim(), condition: condition.value.trim() });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(card, form);
  root.replaceChildren(page);
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', '国税庁法人番号公表サイト、gBizINFO、e-Stat、経済産業省・中小企業庁の公開データ、自治体オープンデータを優先して調査します。利用条件が確認できないデータは本番公開に使用しません。無断スクレイピングは禁止します。'),
    sourceCards());
  root.replaceChildren(page);
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('p', '', 'AIは検索・整理・文章作成の補助に限定します。存在しない企業を作り出さず、根拠のない信用評価や財務状況の断定をしません。'),
    el('p', '', '個人事業主や担当者の情報は個人情報保護に配慮し、必要以上に公開しません。'));
  root.replaceChildren(page);
}


// ===== 実データ表示（公式統計・公開データ） =====
interface StatsFile { source: string; sourceUrl: string; license: string; retrievedAt: string; note: string; indicators: Array<{indicator:string;code:string;unit:string;years:[number,number]|null}>; rows?: Array<[string,string,number,number,string]>; parts?: string[] }
interface FacilitiesFile { source: string; sourceUrl: string; license: string; retrievedAt: string; note: string; items?: Array<{name:string;category:string;address:string;lat:number;lon:number;website:string}>; parts?: string[] }
interface CorporationsFile { source: string; sourceUrl: string; license: string; retrievedAt: string; asOf: string; note: string; totalPublished: number; activeTotal: number; closedTotal: number; types: Record<string,string>; byPrefType: Array<[string,string,number]>; byYear: Array<[number,number]> }

async function renderData(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '実データ'), el('p', 'lead', '公式統計と公開データの実データを表示します。出典・取得日・利用条件を明記し、未取得の値は掲載しません。'));
  const statsBox = el('div', 'card');
  const corpBox = el('div', 'card');
  const facBox = el('div', 'card');
  statsBox.append(el('p', '', '公式統計を読み込んでいます…'));
  corpBox.append(el('p', '', '法人数集計を読み込んでいます…'));
  facBox.append(el('p', '', '施設データを読み込んでいます…'));
  page.append(el('h2', '', '都道府県別 公式統計'), statsBox, el('h2', '', '法人数集計（公的確認済み）'), corpBox, el('h2', '', '施設・事業所データ（公開データ）'), facBox);
  root.replaceChildren(page);

  try {
    const res = await fetch('data/statistics.json');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as StatsFile;
    if (!data.rows && data.parts) { data.rows = []; for (const part of data.parts) { const pr = await fetch(`data/${part}`); const pj = (await pr.json()) as {rows: Array<[string,string,number,number,string]>}; data.rows.push(...pj.rows); } }
    const statsRows = data.rows ?? [];
    const indSel = el('select', 'input');
    for (const i of data.indicators) { const o = el('option', '', `${i.indicator}（${i.unit}）`); o.value = i.indicator; indSel.append(o); }
    const yearSel = el('select', 'input');
    const search = el('input', 'input'); search.placeholder = '都道府県名で絞り込み';
    const tableBox = el('div', '');
    const drawYears = () => {
      const years = [...new Set(statsRows.filter(r => r[1] === indSel.value).map(r => r[2]))].sort((a,b)=>b-a);
      yearSel.replaceChildren(...years.map(y => { const o = el('option','',`${y}年`); o.value = String(y); return o; }));
    };
    const draw = () => {
      const q = search.value.trim();
      const rows = statsRows.filter(r => r[1] === indSel.value && r[2] === Number(yearSel.value) && (!q || r[0].includes(q)))
        .sort((a,b)=>b[3]-a[3]);
      const prevOf = (r: StatRow): StatRow | null => {
        const past = statsRows.filter(x => x[0] === r[0] && x[1] === r[1] && x[2] < r[2]);
        return past.length ? past.reduce((a, b) => (b[2] > a[2] ? b : a)) : null;
      };
      const table = el('table', 'data-table');
      const head = el('tr','');
      for (const h of ['順位','都道府県','指標','年','値','前回公表値との差（計算値）']) head.append(el('th','',h));
      table.append(head);
      rows.forEach((r, idx) => {
        const prev = prevOf(r);
        const tr = el('tr','');
        tr.append(el('td','',String(idx+1)), el('td','',r[0]), el('td','',r[1]), el('td','',String(r[2])), el('td','',`${r[3].toLocaleString('ja-JP')} ${r[4]}`),
          el('td','', prev ? `${(r[3] - prev[3]).toLocaleString('ja-JP')} ${r[4]}（${prev[2]}年比）` : '前回値なし'));
        table.append(tr);
      });
      const csvBtn = el('button', 'button secondary', '表示中をCSVで保存（出典付き）'); csvBtn.type = 'button';
      csvBtn.addEventListener('click', () => downloadCsv('japan-business-hub-statistics.csv', [
        ['都道府県', '指標', '年', '値', '単位', '前回公表年', '前回公表値との差（計算値）', '出典', '取得日', '利用条件'],
        ...rows.map(r => { const p = prevOf(r); return [r[0], r[1], String(r[2]), String(r[3]), r[4], p ? String(p[2]) : '', p ? String(r[3] - p[3]) : '', data.source, data.retrievedAt, data.license]; }),
      ]));
      tableBox.replaceChildren(el('p','meta',`${rows.length}件を表示（全${statsRows.length.toLocaleString('ja-JP')}件）`), csvBtn, table);
    };
    indSel.addEventListener('change', () => { drawYears(); draw(); });
    yearSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    drawYears(); draw();
    const src = el('a','button secondary','出典を開く'); src.href = data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    statsBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), indSel, yearSel, search, tableBox, src);
  } catch {
    statsBox.replaceChildren(el('p','','公式統計データは未取得です。'));
  }

  try {
    const res = await fetch('data/corporations.json');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as CorporationsFile;
    const typeSel = el('select', 'input');
    const allOpt = el('option', '', 'すべての法人種別'); allOpt.value = ''; typeSel.append(allOpt);
    for (const t of Object.values(data.types)) { const o = el('option', '', t); o.value = t; typeSel.append(o); }
    const search = el('input', 'input'); search.placeholder = '都道府県名で絞り込み';
    const tableBox = el('div', '');
    const draw = () => {
      const q = search.value.trim();
      const totals = new Map<string, number>();
      for (const [pref, type, count] of data.byPrefType) {
        if (typeSel.value && type !== typeSel.value) continue;
        if (q && !pref.includes(q)) continue;
        totals.set(pref, (totals.get(pref) ?? 0) + count);
      }
      const rows = [...totals.entries()].sort((a, b) => b[1] - a[1]);
      const grand = rows.reduce((sum, [, c]) => sum + c, 0);
      const table = el('table', 'data-table');
      const head = el('tr', '');
      for (const h of ['順位', '都道府県', '法人種別', '法人数（登記記録の閉鎖等なし）', '表示範囲に占める割合（計算値）']) head.append(el('th', '', h));
      table.append(head);
      rows.forEach(([pref, count], idx) => {
        const tr = el('tr', '');
        tr.append(el('td', '', String(idx + 1)), el('td', '', pref), el('td', '', typeSel.value || '全種別合計'), el('td', '', `${count.toLocaleString('ja-JP')} 法人`),
          el('td', '', grand ? `${((count / grand) * 100).toFixed(2)}%` : '—'));
        table.append(tr);
      });
      const csvBtn = el('button', 'button secondary', '表示中をCSVで保存（出典付き）'); csvBtn.type = 'button';
      csvBtn.addEventListener('click', () => downloadCsv('japan-business-hub-corporations.csv', [
        ['都道府県', '法人種別', '法人数（登記記録の閉鎖等なし）', '表示範囲に占める割合%（計算値）', '時点', '出典', '取得日', '利用条件', '検証ステータス'],
        ...rows.map(([pref, count]) => [pref, typeSel.value || '全種別合計', String(count), grand ? ((count / grand) * 100).toFixed(2) : '', data.asOf, data.source, data.retrievedAt, data.license, '公的確認済み']),
      ]));
      const yearTable = el('table', 'data-table');
      const yHead = el('tr', '');
      for (const h of ['法人番号指定年', '法人数（登記記録の閉鎖等なし）']) yHead.append(el('th', '', h));
      yearTable.append(yHead);
      for (const [year, count] of data.byYear) {
        const tr = el('tr', '');
        tr.append(el('td', '', `${year}年`), el('td', '', `${count.toLocaleString('ja-JP')} 法人`));
        yearTable.append(tr);
      }
      tableBox.replaceChildren(
        el('p', 'meta', `公表件数 ${data.totalPublished.toLocaleString('ja-JP')}件／登記記録の閉鎖等の記録がない法人等 ${data.activeTotal.toLocaleString('ja-JP')}件（${data.asOf}時点）`),
        csvBtn, table, el('h3', '', '法人番号指定年別'), yearTable);
    };
    typeSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    draw();
    const src = el('a', 'button secondary', '出典を開く'); src.href = data.sourceUrl; src.target = '_blank'; src.rel = 'noopener noreferrer';
    corpBox.replaceChildren(
      el('p', 'meta', `出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}／検証ステータス：公的確認済み`),
      el('p', 'meta', data.note), typeSel, search, tableBox, src);
  } catch {
    corpBox.replaceChildren(el('p', '', '法人数集計データは未取得です。'));
  }

  try {
    const res = await fetch('data/facilities.json');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as FacilitiesFile;
    if (!data.items && data.parts) { data.items = []; for (const part of data.parts) { const pr = await fetch(`data/${part}`); const pj = (await pr.json()) as {items: NonNullable<FacilitiesFile['items']>}; data.items.push(...pj.items); } }
    const facItems = data.items ?? [];
    const cats = [...new Set(facItems.map(i => i.category))].sort();
    const catSel = el('select','input');
    const all = el('option','','すべての分類'); all.value=''; catSel.append(all);
    for (const c of cats) { const o = el('option','',c); o.value=c; catSel.append(o); }
    const search = el('input','input'); search.placeholder='名称・住所で検索';
    const list = el('div','card-grid');
    const count = el('p','meta','');
    const draw = () => {
      const q = search.value.trim();
      const items = facItems.filter(i => (!catSel.value || i.category===catSel.value) && (!q || i.name.includes(q) || i.address.includes(q)));
      count.textContent = `${items.length.toLocaleString('ja-JP')}件が該当（全${facItems.length.toLocaleString('ja-JP')}件、先頭100件を表示）`;
      list.replaceChildren(...items.slice(0,100).map(i => {
        const card = el('article','card');
        card.append(el('h3','',i.name), el('p','',`分類：${i.category}`),
          el('p','',`住所：${i.address || '未確認'}`),
          el('p','meta',`位置：${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}`));
        if (i.website) { const a = el('a','button secondary','公式サイト'); a.href=i.website; a.target='_blank'; a.rel='noopener noreferrer'; card.append(a); }
        return card;
      }));
      if (!items.length) list.append(el('p','','該当するデータがありません。'));
    };
    catSel.addEventListener('change', draw);
    search.addEventListener('input', draw);
    draw();
    const src = el('a','button secondary','出典を開く'); src.href=data.sourceUrl; src.target='_blank'; src.rel='noopener noreferrer';
    facBox.replaceChildren(
      el('p','meta',`出典：${data.source}／取得日：${data.retrievedAt}／利用条件：${data.license}`),
      el('p','meta', data.note), catSel, search, count, list, src);
  } catch {
    facBox.replaceChildren(el('p','','施設データは未取得です。'));
  }
}

// ===== 地域比較・取引先チェック・補助金案内（2026-12-21） =====
async function renderCompare(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '地域比較（2都道府県）'), notice(),
    el('p', '', '法人数は国税庁法人番号公表サイト全件データの集計（公的確認済み、登記記録の閉鎖等の記録がない法人等）、事業所数・従業者数は総務省統計局「統計ダッシュボード」の公式統計です。差・倍率・全国に占める割合は本サイトの計算値で、企業の信用や地域の優劣を示すものではありません。'));
  const selA = el('select', 'input'); const selB = el('select', 'input');
  for (const p of PREFECTURES) { const a = el('option', '', p); a.value = p; selA.append(a); const b = el('option', '', p); b.value = p; selB.append(b); }
  selA.value = '東京都'; selB.value = '大阪府';
  const box = el('div', 'card');
  box.append(el('p', '', '読み込んでいます…'));
  page.append(selA, selB, box);
  root.replaceChildren(page);
  let rows: StatRow[] = []; let corp: CorporationsFile | null = null;
  try { rows = await loadStats(); } catch { rows = []; }
  try { const r = await fetch('data/corporations.json'); if (r.ok) corp = (await r.json()) as CorporationsFile; } catch { corp = null; }
  const corpOf = (pref: string): number | null => corp ? corp.byPrefType.filter((x) => x[0] === pref).reduce((s, x) => s + x[2], 0) : null;
  const statOf = (pref: string, ind: string): { year: number; value: number; unit: string } | null => {
    const t = rows.filter((r) => r[0] === pref && r[1] === ind);
    if (!t.length) return null;
    const latest = t.reduce((a, b) => (b[2] > a[2] ? b : a));
    return { year: latest[2], value: latest[3], unit: latest[4] };
  };
  const draw = () => {
    const a = selA.value; const b = selB.value;
    const items: Array<[string, number | null, number | null, string]> = [
      [`法人数（${corp?.asOf ?? ''}時点）`, corpOf(a), corpOf(b), '法人'],
      ['事業所数（民営）', statOf(a, '事業所数（民営）')?.value ?? null, statOf(b, '事業所数（民営）')?.value ?? null, '事業所'],
      ['従業者数（民営）', statOf(a, '従業者数（民営）')?.value ?? null, statOf(b, '従業者数（民営）')?.value ?? null, '人'],
      ['商業事業所数', statOf(a, '商業事業所数')?.value ?? null, statOf(b, '商業事業所数')?.value ?? null, '事業所'],
    ];
    const table = el('table', 'data-table');
    const head = el('tr', '');
    for (const h of ['指標', a, b, '差（計算値）', '倍率（計算値）']) head.append(el('th', '', h));
    table.append(head);
    for (const [label, va, vb, unit] of items) {
      const tr = el('tr', '');
      tr.append(el('td', '', label),
        el('td', '', va === null ? '未掲載' : `${va.toLocaleString('ja-JP')} ${unit}`),
        el('td', '', vb === null ? '未掲載' : `${vb.toLocaleString('ja-JP')} ${unit}`),
        el('td', '', va === null || vb === null ? '—' : `${(va - vb).toLocaleString('ja-JP')} ${unit}`),
        el('td', '', va === null || vb === null || vb === 0 ? '—' : `${(va / vb).toFixed(2)}倍`));
      table.append(tr);
    }
    box.replaceChildren(table,
      el('p', 'meta', '出典：国税庁 法人番号公表サイト（全件データ、公共データ利用規約PDL1.0）／総務省統計局 統計ダッシュボード（PDL1.0）／取得日：2026-12-21／確認状態：公式情報で確認。事業所数・従業者数の年は実データページで確認できます。'));
  };
  selA.addEventListener('change', draw); selB.addEventListener('change', draw);
  draw();
}

function corporateNumberCheckDigit(base12: string): number {
  let sum = 0;
  for (let n = 1; n <= 12; n++) {
    const d = base12.charCodeAt(12 - n) - 48;
    sum += n % 2 === 0 ? d * 2 : d;
  }
  return 9 - (sum % 9);
}

function renderCheck(): void {
  const page = el('section', '');
  page.append(el('h1', '', '取引先チェック'), notice(),
    el('p', '', '法人番号（13桁）の検査用数字をこのブラウザ内で検算します。入力内容は送信・保存されません。検算が合っても、その番号が実際に指定されていることや法人の現在の状態は分かりません。実在・商号・所在地は国税庁「法人番号公表サイト」、法人プロフィールは経済産業省「gBizINFO」で確認してください。本サイトは信用評価を行いません。'));
  const input = el('input', 'input');
  input.placeholder = '法人番号13桁（ハイフン可）';
  input.setAttribute('aria-label', '法人番号13桁');
  input.inputMode = 'numeric';
  const result = el('p', 'meta', '');
  const btn = el('button', 'button', '形式を確認する'); btn.type = 'button';
  btn.addEventListener('click', () => {
    const digits = input.value.replace(/[\s-]/g, '');
    if (!/^\d{13}$/.test(digits)) { result.textContent = '13桁の数字ではありません。入力を確認してください。'; return; }
    const expected = corporateNumberCheckDigit(digits.slice(1));
    result.textContent = expected === Number(digits[0])
      ? '検査用数字が一致しました（形式として正しい番号です）。実在と商号・所在地は下の公式サイトで確認してください。'
      : `検査用数字が一致しません（計算上は先頭が ${expected} になるはずです）。転記ミスの可能性があります。`;
  });
  const links = el('div', 'row');
  for (const [label, url] of [['法人番号公表サイトで確認', 'https://www.houjin-bangou.nta.go.jp/'], ['gBizINFOで確認', 'https://info.gbiz.go.jp/'], ['検査用数字の計算方法（国税庁）', 'https://www.houjin-bangou.nta.go.jp/documents/checkdigit.pdf']] as Array<[string, string]>) {
    const a = el('a', 'button secondary', label); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a);
  }
  const key = 'japan-business-hub:checklist';
  let checked: string[] = [];
  try { checked = JSON.parse(localStorage.getItem(key) ?? '[]') as string[]; } catch { checked = []; }
  const items = ['法人番号公表サイトで商号・所在地が一致するか確認した', 'gBizINFOで法人プロフィールを確認した', '公式サイトの会社概要・連絡先を確認した', '見積書・請求書の発行者名と振込先名義が一致するか確認した', '契約条件（支払条件・納期・解約条件）を書面で確認した', '前払いを求められた場合、その理由と金額の妥当性を確認した'];
  const list = el('div', 'card');
  list.append(el('h2', '', '取引前チェックリスト（このブラウザ内に保存）'));
  for (const item of items) {
    const row = el('label', 'row');
    const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = checked.includes(item);
    cb.addEventListener('change', () => {
      checked = cb.checked ? [...checked, item] : checked.filter((x) => x !== item);
      localStorage.setItem(key, JSON.stringify(checked));
    });
    row.append(cb, el('span', '', item));
    list.append(row);
  }
  page.append(input, btn, result, links, list,
    el('p', 'meta', '出典：国税庁 法人番号公表サイト「チェックデジットの計算」／確認日：2026-12-21／確認状態：公式情報で確認'));
  root.replaceChildren(page);
}

function renderSupport(): void {
  const page = el('section', '');
  page.append(el('h1', '', '補助金・支援制度'), notice(),
    el('p', '', '募集内容・締切・対象要件は制度ごとに変わるため、本サイトでは金額や締切を推測して掲載せず、公式の検索・案内ページへつなぎます。申請前に必ず公式ページで最新の公募要領を確認してください。'));
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['Jグランツ（デジタル庁）', '国の補助金申請の電子申請システム。募集中の補助金を検索できます。', 'https://www.jgrants-portal.go.jp/'],
    ['ミラサポplus（中小企業庁）', '中小企業・小規模事業者向け支援制度の検索と経営相談の案内。', 'https://mirasapo-plus.go.jp/'],
    ['gBizINFO（経済産業省）', '法人番号で法人のプロフィールや補助金採択情報等を参照できます。', 'https://info.gbiz.go.jp/'],
    ['法人番号公表サイト（国税庁）', '法人番号・商号・所在地の公的確認に使います。', 'https://www.houjin-bangou.nta.go.jp/'],
  ];
  for (const [title, text, url] of cards) {
    const card = el('article', 'card');
    const a = el('a', 'button secondary', '公式ページを開く');
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    card.append(el('h3', '', title), el('p', '', text),
      el('p', 'meta', '確認日：2026-12-21／確認状態：公式ページで確認'), a);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/search')) renderSearch();
  else if (hash.startsWith('#/industries')) void renderIndustries();
  else if (hash.startsWith('#/regions')) void renderRegions();
  else if (hash.startsWith('#/register')) renderRegister();
  else if (hash.startsWith('#/matching')) renderMatching();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else if (hash.startsWith('#/compare')) void renderCompare();
  else if (hash.startsWith('#/check')) renderCheck();
  else if (hash.startsWith('#/support')) renderSupport();
  else if (hash.startsWith('#/data')) void renderData();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
