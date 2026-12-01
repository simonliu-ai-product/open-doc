// The agent panel's strings, keyed by the English text in `use-locale.ts`.
export const AGENT_PANEL: Record<string, string> = {
  Agent: 'エージェント',
  Beta: 'Beta',
  'Early preview': 'プレビュー版',
  'Replies, edits and tool calls can occasionally fail or do something unexpected.':
    '返答・編集・ツール実行が失敗したり、思わぬ動作をしたりすることがあります。',
  'Open the agent panel': 'エージェントパネルを開く',
  'Close agent panel': 'エージェントパネルを閉じる',
  'New chat': '新しいチャット',
  History: '履歴',
  'No conversations yet.': 'まだ会話はありません。',
  'Delete conversation': '会話を削除',
  'Other documents': '他のドキュメント',
  'Chats you start in this panel show up here.': 'このパネルで始めた会話がここに表示されます。',
  Working: '実行中',
  'Ask {provider} to create or edit documents…': '{provider} にドキュメントの作成や編集を依頼…',
  Send: '送信',
  Stop: '停止',
  'Page {n}': '{n} ページ目',
  Selection: '選択中',
  '{count} comment': '{count} 件のコメント',
  '{count} comments': '{count} 件のコメント',
  'Apply comments': 'コメントを適用',
  'Apply with {provider}': '{provider} で適用',
  'Create a document with {provider}': '{provider} でドキュメントを作成',
  'Draft a new document': '新しいドキュメントを下書き',
  'Opens a blank document; describe it and the agent drafts it section by section.':
    '空のドキュメントを開きます。内容を説明すると、エージェントがセクションごとに下書きします。',
  'Apply pending comments': '未処理のコメントを適用',
  'Resolves every @doc-comment marker in this document.':
    'このドキュメントのすべての @doc-comment マーカーを解決します。',
  'Create a theme': 'テーマを作成',
  'Extracts or designs a reusable theme under themes/.':
    'themes/ に再利用できるテーマを抽出・設計します。',
  'Edit this page': 'このページを編集',
  'Describe a change to the page you are viewing.': '表示中のページへの変更内容を書いてください。',
  'What should we build?': '何を作りますか？',
  'Describe a document, or pick a starting point.':
    'ドキュメントを説明するか、出発点を選んでください。',
  Continue: '続ける',
  Other: 'その他',
  'Type your own answer': '自由に入力',
  Dismissed: 'スキップ',
  'Needs approval': '承認が必要です',
  Allow: '許可',
  Deny: '拒否',
  Allowed: '許可済み',
  Denied: '拒否済み',
  'Auto-approve': '自動承認',
  'Run commands without asking. Edits inside the workspace are always allowed.':
    '確認なしでコマンドを実行します。ワークスペース内の編集は常に許可されます。',
  Stopped: '停止',
  '{seconds}s': '{seconds} 秒',
  Error: 'エラー',
  'Checking agents': 'エージェントを確認中',
  'The agent panel is disabled in open-doc.config.ts.':
    'エージェントパネルは open-doc.config.ts で無効化されています。',
  'Connect an agent': 'エージェントを接続',
  'Drive your coding agent from here instead of a terminal. Agents installed on this machine connect automatically and reuse their sign-in.':
    'ターミナルの代わりにここからコーディングエージェントを操作できます。このマシンにインストール済みのエージェントは自動で接続され、そのログインを再利用します。',
  Connect: '接続',
  Connecting: '接続中',
  Connected: '接続済み',
  'Adds {pkg} to this workspace with {pm}.': '{pm} で {pkg} をこのワークスペースに追加します。',
  'CLI found · v{version}': 'CLI を検出 · v{version}',
  'CLI found': 'CLI を検出',
  'CLI not found on PATH': 'PATH に CLI が見つかりません',
  'Install the {name} CLI and sign in once; the panel reuses its login.':
    '{name} CLI をインストールして一度ログインしてください。パネルはそのログインを再利用します。',
  'Install Codex first': '先に Codex をインストールしてください',
  'The panel drives the Codex CLI on this machine, and it was not found on your PATH. Install it, sign in once in a terminal with `codex`, then check again.':
    'エージェントパネルはこのコンピューターの Codex CLI を使いますが、PATH に見つかりませんでした。インストールしてターミナルで `codex` に一度サインインしてから、もう一度確認してください。',
  'Check again': 'もう一度確認',
  Retry: '再試行',
  '{name} connected': '{name} を接続しました',
  'Could not install {pkg}': '{pkg} をインストールできませんでした',
  'Manage agents': 'エージェントを管理',
  Back: '戻る',
  'Could not send message': 'メッセージを送信できませんでした',
  "What's this document about?": 'どんなドキュメントにしますか？',
  'Describe the topic, audience and tone. {provider} drafts it section by section while you watch.':
    'テーマ・読者・トーンを説明してください。{provider} がセクションごとに下書きする様子を見られます。',
  'A two-page project brief on…': '…についての2ページの企画書',
  'Could not create a document': 'ドキュメントを作成できませんでした',
  '{count} step': '{count} ステップ',
  '{count} steps': '{count} ステップ',
  Skip: 'スキップ',
  Copy: 'コピー',
  Cancel: 'キャンセル',
  'Sending replaces the conversation after this message. Edits already made to files stay.':
    '送信すると、このメッセージ以降の会話が置き換わります。ファイルへの変更は元に戻りません。',
  Default: 'デフォルト',
  Reasoning: '推論',
  Auto: '自動',
  Minimal: '最小',
  Low: '低',
  Medium: '中',
  High: '高',
  'Extra high': '最高',
  Max: '最大',
  '{provider} is editing': '{provider} が編集中',
  Thinking: '考え中',
  'Waiting for you': 'あなたの回答待ち',
  'Draft with agent': 'エージェントで下書き',
  'Resize the agent panel': 'エージェントパネルの幅を変更',
  'Checking the document…': 'ドキュメントをチェック中…',
  'Could not check the document': 'ドキュメントをチェックできませんでした',
  'Checked · no problems': 'チェック済み · 問題なし',
  'Checked · no problems · {count} pages': 'チェック済み · 問題なし · {count} ページ',
  'The check found {count} problem': 'チェックで {count} 件の問題が見つかりました',
  'The check found {count} problems': 'チェックで {count} 件の問題が見つかりました',
  '+{count} more': 'ほか {count} 件',
  'Ask the agent to fix': 'エージェントに修正を依頼',
  'Preview version': 'プレビュー版',
  'Its behavior, models and prices may change.': '動作、モデル、料金は変更される場合があります。',
  'GEMINI_API_KEY found': 'GEMINI_API_KEY が見つかりました',
  'GEMINI_API_KEY not set': 'GEMINI_API_KEY が未設定です',
  'Add GEMINI_API_KEY to .env in this workspace, or to the environment the dev server runs in, then check again. The key stays on this machine.':
    'このワークスペースの .env、または dev server を実行する環境変数に GEMINI_API_KEY を追加してから、もう一度確認してください。キーはこのマシンの外に出ません。',
  'Set GEMINI_API_KEY and accept the preview terms to use {name}.':
    '{name} を使うには、GEMINI_API_KEY を設定してプレビュー版の利用条件に同意してください。',
  'Review terms': '利用条件を読む',
  'Before you use {name}': '{name} を使う前に',
  'Read these terms. The panel runs {name} only after you accept them.':
    '以下の利用条件をお読みください。同意するまで、パネルは {name} を実行しません。',
  'I have read and agree to these terms': '利用条件を読み、同意します',
  Accept: '同意する',
  'Terms accepted · {version}': '利用条件に同意済み · {version}',
  'Withdraw consent': '同意を取り消す',
  'Could not save your answer': '回答を保存できませんでした',
  'Antigravity here is a Google preview (antigravity-preview-09-2026). Its behavior, models, prices and availability may change or stop without notice, and this integration is itself an early prototype.':
    'ここでの Antigravity は Google のプレビュー版（antigravity-preview-09-2026）です。動作、モデル、料金、提供状況は予告なく変更・終了される場合があり、この連携自体も初期のプロトタイプです。',
  'Usage is billed to the key in GEMINI_API_KEY at Gemini API rates. One turn is capped at 500,000 tokens. The cost shown after a turn is an estimate; your Google bill is what counts.':
    '利用料金は Gemini API の料金で、GEMINI_API_KEY のキーに請求されます。1 ターンの上限は 500,000 トークンです。ターン後に表示される金額は見積もりで、実際の金額は Google の請求に従います。',
  'open-doc uses only your API key. It never uses your Antigravity or Google account sign-in, and the key is never sent to the browser.':
    'open-doc が使うのは API キーだけです。Antigravity や Google アカウントのログインは使わず、キーがブラウザに送られることもありません。',
  'You can withdraw your consent at any time from Manage agents.':
    '同意は「エージェントを管理」からいつでも取り消せます。',
  "With local mode on, open-doc downloads Google's gemini-api CLI (v0.4.6, checksum-verified) into node_modules/.open-doc and runs it while the dev server runs. The agent's file tools then work directly on this project folder on your computer, with shell commands disabled.":
    'ローカルモードをオンにすると、open-doc は Google の gemini-api CLI（v0.4.6、checksum 検証済み）を node_modules/.open-doc にダウンロードし、dev server の実行中に起動します。エージェントのファイルツールは、このコンピューター上のプロジェクトフォルダで直接動作し、シェルコマンドは無効になります。',
  "Without local mode, every turn uploads the open document's folder and the workspace's .agents/skills to a Google cloud sandbox. In both modes your messages and the files the agent reads are sent to Google through the Gemini API, so do not use it on documents you may not share with Google. The Gemini API terms apply, and on the free tier Google may use the data to improve its products.":
    'ローカルモードでない場合、ターンごとに開いているドキュメントのフォルダとワークスペースの .agents/skills を Google のクラウド sandbox にアップロードします。どちらのモードでも、メッセージとエージェントが読むファイルは Gemini API 経由で Google に送られるため、Google と共有できないドキュメントには使わないでください。Gemini API の利用規約が適用され、無料枠ではデータが Google のサービス改善に使われる場合があります。',
  "In the cloud sandbox, the agent's edits are copied back into the document's folder when a turn ends; a file you changed during the turn is not overwritten, and deletions are not copied back. In local mode the agent edits your files directly. Either way, review the changes before you rely on them.":
    'クラウド sandbox では、ターン終了時にエージェントの編集がドキュメントのフォルダに書き戻されます。ターン中に変更したファイルは上書きされず、削除は反映されません。ローカルモードではエージェントがファイルを直接編集します。どちらの場合も、変更は確認してから使ってください。',
  'Runs on this computer · edits appear live':
    'このコンピューターで実行 · 編集がすぐに表示されます',
  'Runs in a Google cloud sandbox · edits arrive when a turn ends':
    'Google のクラウド sandbox で実行 · 編集はターン終了時に反映されます',
  'Run on this computer': 'このコンピューターで実行する',
  'Setting up local mode': 'ローカルモードを設定中',
  "Recommended. Downloads Google's gemini-api CLI into this project; no Docker or terminal needed.":
    'おすすめ。Google の gemini-api CLI をこのプロジェクトにダウンロードします。Docker やターミナルは不要です。',
  'Local mode is not available on this system yet.':
    'このシステムではまだローカルモードを使えません。',
  'Could not set up local mode': 'ローカルモードを設定できませんでした',
  'Try {name}': '{name} を試す',
  'Gemini edits this document right on your computer, and you watch each change land on the page.':
    'Gemini がこのコンピューター上でドキュメントを直接編集し、変更はすぐにページに反映されます。',
  Enable: '有効にする',
  'Not now': 'あとで',
  'Accept the preview terms to use {name}.':
    'プレビュー版の利用条件に同意すると {name} を使えます。',
  'open-doc starts the Antigravity CLI (agy) installed on this computer and talks to it over the Agent Client Protocol. agy signs in by itself: open-doc never reads or uses its sign-in, and what the agent does counts against your own Antigravity plan.':
    'open-doc はこのコンピューターにインストールされた Antigravity CLI（agy）を起動し、Agent Client Protocol で通信します。サインインは agy 自身が行い、open-doc がそのサインイン情報を読み取ったり使ったりすることはありません。エージェントの利用分はご自身の Antigravity プランに計上されます。',
  "agy sends your messages and the files the agent reads to Google. Google's Antigravity terms and the plan you signed in with apply, so do not use it on documents you may not share with Google.":
    'agy はメッセージとエージェントが読むファイルを Google に送信します。Google の Antigravity 利用規約とサインインしたプランが適用されるため、Google と共有できない文書には使わないでください。',
  'The agent works directly in this project folder on your computer, so its edits appear on the page as it makes them. Review the changes before you rely on them.':
    'エージェントはこのコンピューター上のプロジェクトフォルダーで直接作業するため、編集はその場でページに反映されます。採用する前に変更内容を確認してください。',
  'Edits to documents and shared assets go ahead without asking. Commands, and edits anywhere else, wait for your Allow unless Auto-approve is on.':
    '文書と共有アセットの編集は確認なしで行われます。コマンドの実行やそれ以外の場所の編集は、自動承認がオフの間は「許可」を待ちます。',
  'Accept the terms to use {name}.': '規約に同意すると {name} を使えます。',
  'Antigravity runs on this computer with your own sign-in, and you watch each change land on the page.':
    'Antigravity がご自身のサインインでこのコンピューター上で動き、変更がページに反映される様子をその場で確認できます。',
};
