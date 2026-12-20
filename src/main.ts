import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const INDUSTRIES = ['農業・林業・漁業','建設業','製造業','情報通信業','運輸・物流業','卸売・小売業','金融・保険業','不動産業','宿泊・飲食業','医療・福祉','教育','サービス業','その他'];

const SOURCES = [
  { name: '国税庁 法人番号公表サイト', url: 'https://www.houjin-bangou.nta.go.jp/', note: '法人番号・商号・所在地の公的情報' },
  { name: 'gBizINFO', url: 'https://info.gbiz.go.jp/', note: '経済産業省の法人情報' },
  { name: 'e-Stat（政府統計）', url: 'https://www.e-stat.go.jp/', note: '産業統計などの公式統計' },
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

function loadCompanies(): Company[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-business-hub:companies') ?? '[]') as Company[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '取得状況：公式ページへのリンク（自動取得は利用条件確認後に段階実装）'), link);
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
    el('p', '', '公的データの自動取得は利用条件確認後に段階実装します。現在はこのブラウザに登録した企業を検索できます。'));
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

function renderIndustries(): void {
  const page = el('section', '');
  page.append(el('h1', '', '業種別企業データベース'), notice());
  const grid = el('div', 'card-grid');
  const companies = loadCompanies();
  for (const industry of INDUSTRIES) {
    const card = el('article', 'card');
    const count = companies.filter((c) => c.industry === industry).length;
    card.append(el('h3', '', industry), el('p', '', `登録企業：${count}件（このブラウザ内）`));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別ビジネス情報'), notice());
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const companies = loadCompanies();
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      const count = companies.filter((c) => c.region.includes(pref)).length;
      card.append(el('h3', '', pref), el('p', '', `登録企業：${count}件（このブラウザ内）／産業統計：未取得`));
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

async function renderData(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '実データ'), el('p', 'lead', '公式統計と公開データの実データを表示します。出典・取得日・利用条件を明記し、未取得の値は掲載しません。'));
  const statsBox = el('div', 'card');
  const facBox = el('div', 'card');
  statsBox.append(el('p', '', '公式統計を読み込んでいます…'));
  facBox.append(el('p', '', '施設データを読み込んでいます…'));
  page.append(el('h2', '', '都道府県別 公式統計'), statsBox, el('h2', '', '施設・事業所データ（公開データ）'), facBox);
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
      const table = el('table', 'data-table');
      const head = el('tr','');
      for (const h of ['順位','都道府県','指標','年','値']) head.append(el('th','',h));
      table.append(head);
      rows.forEach((r, idx) => {
        const tr = el('tr','');
        tr.append(el('td','',String(idx+1)), el('td','',r[0]), el('td','',r[1]), el('td','',String(r[2])), el('td','',`${r[3].toLocaleString('ja-JP')} ${r[4]}`));
        table.append(tr);
      });
      tableBox.replaceChildren(el('p','meta',`${rows.length}件を表示（全${statsRows.length.toLocaleString('ja-JP')}件）`), table);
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

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/search')) renderSearch();
  else if (hash.startsWith('#/industries')) renderIndustries();
  else if (hash.startsWith('#/regions')) renderRegions();
  else if (hash.startsWith('#/register')) renderRegister();
  else if (hash.startsWith('#/matching')) renderMatching();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else if (hash.startsWith('#/data')) void renderData();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
