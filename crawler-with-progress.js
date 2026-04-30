const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { parse } = require('json2csv');
const { URL } = require('url');

// === 設定部分 ===
// クロール開始URL（対象サイトのトップページなどに変更してください）
const START_URL = 'http://xxx.xx.xx/'; // クロール開始URL
const ALLOWED_PATH = ''; // クロール対象パス（空文字＝全体を対象）

// 除外ディレクトリ一覧（部分一致）
const EXCLUDED_PATHS = [
  // '/post_result/',
  // '/event_schedule/',
  // '/date/',
];

// 最大クロール深さ（0＝開始ページのみ、1＝開始ページ＋そのリンク先まで）
const MAX_DEPTH = 10;

// 並列クロールのON/OFF（高速化したい場合はtrue）
const CONCURRENT_MODE = true;

// 並列クロール時の同時処理数（CPUや回線に合わせて調整してください）
const BATCH_SIZE = 5;

// クロールするページ数の上限（0＝無制限）
const MAX_PAGES = 0;

// リクエスト間のディレイ設定（ミリ秒）
// MIN〜MAXのランダムな待機時間を挿入してサーバへの負荷・ブラックリスト対策
const DELAY_MIN = 1000; // 最小待機時間（ms）
const DELAY_MAX = 3000; // 最大待機時間（ms）

// クローラーのUser-Agent
const USER_AGENT = 'Mozilla/5.0 (compatible; WebCrawler/1.0; +https://example.com/bot)';

// ページ読み込みのタイムアウト（ミリ秒）
const PAGE_TIMEOUT = 20000;

// Basic認証の設定（不要な場合は空文字のままにしてください）
const BASIC_AUTH_USER = '';     // Basic認証のユーザー名
const BASIC_AUTH_PASS = '';     // Basic認証のパスワード

// クロール済みURL管理用セット（重複訪問防止）
const visited = new Set();

// クロール結果保存用配列（URLとタイトルを格納）
const results = [];

// エラーが発生したURL一覧
const errorUrls = [];

// クロール予定のURLと深さを管理するキュー（配列）
const queue = [{ url: START_URL, depth: 0 }];

/**
 * ランダムディレイ関数
 * @returns {Promise<void>}
 */
function randomDelay() {
  const ms = Math.floor(Math.random() * (DELAY_MAX - DELAY_MIN + 1)) + DELAY_MIN;
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 外部ドメイン判定関数
 * @param {string} url - チェック対象URL
 * @returns {boolean} - 外部サイトならtrue
 */
function isExternal(url) {
  try {
    const domain = new URL(START_URL).hostname;
    return new URL(url).hostname !== domain;
  } catch {
    // URLが不正なら外部扱いにする
    return true;
  }
}

/**
 * 除外URL判定関数
 * 画像やPDF、外部ディレクトリなどを除外
 * @param {string} url - チェック対象URL
 * @returns {boolean} - 除外対象ならtrue
 */
function shouldExclude(url) {
  try {
    const parsedUrl = new URL(url);
    const path = parsedUrl.pathname;

    const isAsset = path.match(/\.(jpg|jpeg|png|gif|pdf|svg|webp|mp4|mp3|woff2?|ttf|doc|docx|xls|xlsx|ppt|pptx|pps|ppsx|zip|rar|rtf)$/i);
    const isOutsidePath = !path.startsWith(ALLOWED_PATH);
    const isExcludedDir = EXCLUDED_PATHS.some(excluded => path.includes(excluded));

    return isAsset || isOutsidePath || isExcludedDir;
  } catch {
    return true; // パースできないURLは除外
  }
}

/**
 * ページクロール処理
 * Puppeteerでページを開いてタイトル取得・リンク収集を行う
 * @param {object} browser - Puppeteerのブラウザインスタンス
 * @param {object} param1 - { url, depth } クロール対象URLと深さ
 */
async function crawlPage(browser, { url, depth }) {
  // 訪問済み、深さオーバー、除外URL、外部URLはスキップ
  if (visited.has(url) || depth > MAX_DEPTH || shouldExclude(url) || isExternal(url)) return;

  // ページ数上限チェック（MAX_PAGES > 0 のとき有効）
  if (MAX_PAGES > 0 && visited.size >= MAX_PAGES) return;

  visited.add(url); // 訪問済みに追加

  // リクエスト前にランダムディレイを挿入
  await randomDelay();

  const page = await browser.newPage();

  try {
    // User-Agentを設定
    await page.setUserAgent(USER_AGENT);

    // Basic認証が設定されている場合は認証情報を付与
    if (BASIC_AUTH_USER && BASIC_AUTH_PASS) {
      await page.authenticate({ username: BASIC_AUTH_USER, password: BASIC_AUTH_PASS });
    }

    console.log(`🔍 [depth ${depth}] ${url}`); // 進捗ログ

    // ページを開く（タイムアウトはPAGE_TIMEOUT、DOMコンテンツ読み込みまで待機）
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_TIMEOUT });

    // ページタイトルを取得
    let title = await page.title();

    // タイトルが空ならog:titleメタタグを取得（補完）
    if (!title) {
      title = await page.$eval('meta[property="og:title"]', el => el.content).catch(() => '');
    }

    // 結果に保存
    results.push({ url, title });

    // ページ内のリンク一覧を取得（mailtoやjavascriptは除外）
    const links = await page.$$eval('a[href]', anchors =>
      anchors.map(a => a.href).filter(href => href && !href.startsWith('mailto:') && !href.startsWith('javascript:'))
    );

    // リンクを正規化してキューに追加（重複・外部・除外チェックあり）
    for (let link of links) {
      try {
        const normalized = new URL(link).href.split('#')[0]; // #以降は除去
        if (!visited.has(normalized) && !isExternal(normalized) && !shouldExclude(normalized)) {
          queue.push({ url: normalized, depth: depth + 1 });
        }
      } catch (_) {
        // URL不正は無視
      }
    }
  } catch (error) {
    // エラーは警告ログで表示し、エラーURL一覧に記録
    console.warn(`⚠️  Error at ${url}: ${error.message}`);
    errorUrls.push({ url, error: error.message });
  } finally {
    await page.close(); // 成功・失敗に関わらずページを閉じる
  }
}

// メイン処理（即時実行関数）
(async () => {
  const browser = await puppeteer.launch();

  console.log('🚀 クロール開始');

  // キューが空になるまで繰り返す
  while (queue.length > 0) {
    if (CONCURRENT_MODE) {
      // 並列クロールON時はバッチ処理（バッチ間にディレイを挿入）
      const batch = queue.splice(0, BATCH_SIZE);
      await Promise.all(batch.map(item => crawlPage(browser, item)));
      await randomDelay(); // バッチ間のディレイ（サーバ負荷対策）
    } else {
      // 並列OFF時は順次処理
      const item = queue.shift();
      await crawlPage(browser, item);
    }
  }

  console.log('✅ クロール完了、CSV保存中...');

  // 出力ファイル名の生成（ドメイン＋日付）
  const urlObj = new URL(START_URL);
  const domain = (urlObj.hostname + urlObj.pathname).replace(/[\/\.]/g, '_').replace(/_+$/, ''); // ドットとスラッシュをアンダースコアに変換、末尾の余分なアンダースコアを削除

  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const csvDir = path.join(__dirname, 'csv');
  const outputPath = path.join(csvDir, `${date}_${domain}.csv`);

  // csv/ ディレクトリが存在しない場合は自動作成
  fs.mkdirSync(csvDir, { recursive: true });

  // CSV出力（UTF-8 BOM付き：Excelで開いても日本語が文字化けしない）
  const csv = parse(results, { fields: ['url', 'title'] });
  fs.writeFileSync(outputPath, '\uFEFF' + csv);

  console.log(`📁 保存完了: ${outputPath}`);
  console.log(`📊 クロール件数: ${results.length} ページ`);

  // エラーURLがあれば表示
  if (errorUrls.length > 0) {
    console.warn(`\n⚠️  エラーが発生したURL: ${errorUrls.length} 件`);
    errorUrls.forEach(({ url, error }) => console.warn(`  - ${url} : ${error}`));
  }

  await browser.close();
})();
