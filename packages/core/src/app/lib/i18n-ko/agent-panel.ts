// The agent panel's strings, keyed by the English text in `use-locale.ts`.
export const AGENT_PANEL: Record<string, string> = {
  Agent: '에이전트',
  Beta: '베타',
  'Early preview': '초기 미리보기',
  'Replies, edits and tool calls can occasionally fail or do something unexpected.':
    '답변, 편집, 도구 호출이 가끔 실패하거나 예상과 다르게 동작할 수 있습니다.',
  'Open the agent panel': '에이전트 패널 열기',
  'Close agent panel': '에이전트 패널 닫기',
  'New chat': '새 채팅',
  History: '기록',
  'No conversations yet.': '아직 대화가 없습니다.',
  'Delete conversation': '대화 삭제',
  'Other documents': '다른 문서',
  'Chats you start in this panel show up here.': '이 패널에서 시작한 채팅이 여기에 표시됩니다.',
  Working: '작업 중',
  'Ask {provider} to create or edit documents…': '{provider}에게 문서 작성이나 편집을 요청하세요…',
  Send: '보내기',
  Stop: '중지',
  'Page {n}': '{n}쪽',
  Selection: '선택 항목',
  '{count} comment': '댓글 {count}개',
  '{count} comments': '댓글 {count}개',
  'Apply comments': '댓글 반영',
  'Apply with {provider}': '{provider}로 반영',
  'Create a document with {provider}': '{provider}로 문서 만들기',
  'Draft a new document': '새 문서 초안 작성',
  'Opens a blank document; describe it and the agent drafts it section by section.':
    '빈 문서를 엽니다. 내용을 설명하면 에이전트가 섹션별로 초안을 작성합니다.',
  'Apply pending comments': '남은 댓글 반영',
  'Resolves every @doc-comment marker in this document.':
    '이 문서의 모든 @doc-comment 마커를 처리합니다.',
  'Create a theme': '테마 만들기',
  'Extracts or designs a reusable theme under themes/.':
    'themes/ 아래에 재사용할 테마를 추출하거나 디자인합니다.',
  'Edit this page': '이 페이지 편집',
  'Describe a change to the page you are viewing.': '보고 있는 페이지의 변경 사항을 설명하세요.',
  'What should we build?': '무엇을 만들까요?',
  'Describe a document, or pick a starting point.': '문서를 설명하거나 시작점을 고르세요.',
  Continue: '계속',
  Other: '기타',
  'Type your own answer': '직접 답변 입력',
  Dismissed: '닫음',
  'Needs approval': '승인 필요',
  Allow: '허용',
  Deny: '거부',
  Allowed: '허용됨',
  Denied: '거부됨',
  'Auto-approve': '자동 승인',
  'Run commands without asking. Edits inside the workspace are always allowed.':
    '묻지 않고 명령을 실행합니다. 작업 공간 안의 편집은 항상 허용됩니다.',
  Stopped: '중지됨',
  '{seconds}s': '{seconds}초',
  Error: '오류',
  'Checking agents': '에이전트 확인 중',
  'The agent panel is disabled in open-doc.config.ts.':
    'open-doc.config.ts에서 에이전트 패널이 꺼져 있습니다.',
  'Connect an agent': '에이전트 연결',
  'Drive your coding agent from here instead of a terminal. Agents installed on this machine connect automatically and reuse their sign-in.':
    '터미널 대신 여기에서 코딩 에이전트를 사용하세요. 이 컴퓨터에 설치된 에이전트는 자동으로 연결되고 기존 로그인을 그대로 씁니다.',
  Connect: '연결',
  Connecting: '연결 중',
  Connected: '연결됨',
  'Adds {pkg} to this workspace with {pm}.': '{pm}로 이 작업 공간에 {pkg}을(를) 추가합니다.',
  'CLI found · v{version}': 'CLI 있음 · v{version}',
  'CLI found': 'CLI 있음',
  'CLI not found on PATH': 'PATH에서 CLI를 찾을 수 없음',
  'Install the {name} CLI and sign in once; the panel reuses its login.':
    '{name} CLI를 설치하고 한 번 로그인하세요. 패널이 그 로그인을 그대로 씁니다.',
  'Install Codex first': '먼저 Codex를 설치하세요',
  'The panel drives the Codex CLI on this machine, and it was not found on your PATH. Install it, sign in once in a terminal with `codex`, then check again.':
    '에이전트 패널은 이 컴퓨터의 Codex CLI를 사용하는데 PATH에서 찾지 못했습니다. 설치하고 터미널에서 `codex`로 한 번 로그인한 뒤 다시 확인하세요.',
  'Check again': '다시 확인',
  Retry: '다시 시도',
  '{name} connected': '{name} 연결됨',
  'Could not install {pkg}': '{pkg}을(를) 설치할 수 없습니다',
  'Manage agents': '에이전트 관리',
  Back: '뒤로',
  'Could not send message': '메시지를 보낼 수 없습니다',
  "What's this document about?": '어떤 문서인가요?',
  'Describe the topic, audience and tone. {provider} drafts it section by section while you watch.':
    '주제, 독자, 어조를 설명하세요. {provider}가 섹션별로 작성하는 모습을 볼 수 있습니다.',
  'A two-page project brief on…': '…에 관한 두 쪽짜리 기획서',
  'Could not create a document': '문서를 만들 수 없습니다',
  '{count} step': '{count}단계',
  '{count} steps': '{count}단계',
  Skip: '건너뛰기',
  Copy: '복사',
  Cancel: '취소',
  'Sending replaces the conversation after this message. Edits already made to files stay.':
    '보내면 이 메시지 이후의 대화가 바뀝니다. 파일에 이미 적용된 편집은 그대로 남습니다.',
  Default: '기본값',
  Reasoning: '추론',
  Auto: '자동',
  Minimal: '최소',
  Low: '낮음',
  Medium: '보통',
  High: '높음',
  'Extra high': '매우 높음',
  Max: '최대',
  '{provider} is editing': '{provider}가 편집 중',
  Thinking: '생각 중',
  'Waiting for you': '입력을 기다리는 중',
  'Draft with agent': '에이전트로 초안 작성',
  'Resize the agent panel': '에이전트 패널 너비 조절',
  'Checking the document…': '문서를 검사하는 중…',
  'Could not check the document': '문서를 검사할 수 없습니다',
  'Checked · no problems': '검사 완료 · 문제 없음',
  'Checked · no problems · {count} pages': '검사 완료 · 문제 없음 · {count}쪽',
  'The check found {count} problem': '검사에서 문제 {count}개를 찾았습니다',
  'The check found {count} problems': '검사에서 문제 {count}개를 찾았습니다',
  '+{count} more': '그 외 {count}개',
  'Ask the agent to fix': '에이전트에게 수정 요청',
  'Preview version': '프리뷰 버전',
  'Its behavior, models and prices may change.': '동작, 모델, 가격이 바뀔 수 있습니다.',
  'GEMINI_API_KEY found': 'GEMINI_API_KEY 찾음',
  'GEMINI_API_KEY not set': 'GEMINI_API_KEY 설정 안 됨',
  'Add GEMINI_API_KEY to .env in this workspace, or to the environment the dev server runs in, then check again. The key stays on this machine.':
    '이 워크스페이스의 .env 또는 dev server를 실행하는 환경 변수에 GEMINI_API_KEY를 추가한 뒤 다시 확인하세요. 키는 이 컴퓨터 밖으로 나가지 않습니다.',
  'Set GEMINI_API_KEY and accept the preview terms to use {name}.':
    '{name}을(를) 사용하려면 GEMINI_API_KEY를 설정하고 프리뷰 이용 약관에 동의하세요.',
  'Review terms': '약관 읽기',
  'Before you use {name}': '{name} 사용 전 확인',
  'Read these terms. The panel runs {name} only after you accept them.':
    '아래 약관을 읽어 주세요. 동의하기 전에는 패널이 {name}을(를) 실행하지 않습니다.',
  'I have read and agree to these terms': '약관을 읽었으며 동의합니다',
  Accept: '동의',
  'Terms accepted · {version}': '약관 동의함 · {version}',
  'Withdraw consent': '동의 철회',
  'Could not save your answer': '선택을 저장하지 못했습니다',
  'Antigravity here is a Google preview (antigravity-preview-09-2026). Its behavior, models, prices and availability may change or stop without notice, and this integration is itself an early prototype.':
    '여기서 사용하는 Antigravity는 Google의 프리뷰 버전(antigravity-preview-09-2026)입니다. 동작, 모델, 가격, 제공 여부가 예고 없이 바뀌거나 중단될 수 있으며, 이 연동 자체도 초기 프로토타입입니다.',
  'Usage is billed to the key in GEMINI_API_KEY at Gemini API rates. One turn is capped at 500,000 tokens. The cost shown after a turn is an estimate; your Google bill is what counts.':
    '사용 요금은 Gemini API 가격으로 GEMINI_API_KEY의 키에 청구됩니다. 한 턴의 상한은 500,000토큰입니다. 턴이 끝난 뒤 표시되는 비용은 추정치이며, 실제 금액은 Google 청구서를 따릅니다.',
  'open-doc uses only your API key. It never uses your Antigravity or Google account sign-in, and the key is never sent to the browser.':
    'open-doc은 API 키만 사용합니다. Antigravity나 Google 계정 로그인은 사용하지 않으며, 키는 브라우저로 전송되지 않습니다.',
  'You can withdraw your consent at any time from Manage agents.':
    '동의는 「에이전트 관리」에서 언제든 철회할 수 있습니다.',
  "With local mode on, open-doc downloads Google's gemini-api CLI (v0.4.6, checksum-verified) into node_modules/.open-doc and runs it while the dev server runs. The agent's file tools then work directly on this project folder on your computer, with shell commands disabled.":
    '로컬 모드를 켜면 open-doc이 Google의 gemini-api CLI(v0.4.6, checksum 검증 완료)를 node_modules/.open-doc에 내려받아 dev server가 실행되는 동안 실행합니다. 그러면 에이전트의 파일 도구가 이 컴퓨터의 프로젝트 폴더에서 바로 작업하며, 셸 명령은 비활성화됩니다.',
  "Without local mode, every turn uploads the open document's folder and the workspace's .agents/skills to a Google cloud sandbox. In both modes your messages and the files the agent reads are sent to Google through the Gemini API, so do not use it on documents you may not share with Google. The Gemini API terms apply, and on the free tier Google may use the data to improve its products.":
    '로컬 모드가 아니면 턴마다 열려 있는 문서의 폴더와 워크스페이스의 .agents/skills를 Google 클라우드 sandbox에 업로드합니다. 두 모드 모두 메시지와 에이전트가 읽는 파일이 Gemini API를 통해 Google로 전송되므로, Google과 공유할 수 없는 문서에는 사용하지 마세요. Gemini API 약관이 적용되며, 무료 등급에서는 데이터가 Google 제품 개선에 사용될 수 있습니다.',
  "In the cloud sandbox, the agent's edits are copied back into the document's folder when a turn ends; a file you changed during the turn is not overwritten, and deletions are not copied back. In local mode the agent edits your files directly. Either way, review the changes before you rely on them.":
    '클라우드 sandbox에서는 턴이 끝날 때 에이전트의 수정 내용이 문서 폴더에 다시 기록됩니다. 턴 중에 바꾼 파일은 덮어쓰지 않으며, 삭제는 반영되지 않습니다. 로컬 모드에서는 에이전트가 파일을 직접 수정합니다. 어느 쪽이든 변경 사항은 확인한 뒤 사용하세요.',
  'Runs on this computer · edits appear live': '이 컴퓨터에서 실행 · 수정 내용이 바로 표시됨',
  'Runs in a Google cloud sandbox · edits arrive when a turn ends':
    'Google 클라우드 sandbox에서 실행 · 턴이 끝날 때 반영됨',
  'Run on this computer': '이 컴퓨터에서 실행',
  'Setting up local mode': '로컬 모드 설정 중',
  "Recommended. Downloads Google's gemini-api CLI into this project; no Docker or terminal needed.":
    '권장. Google의 gemini-api CLI를 이 프로젝트에 내려받습니다. Docker나 터미널이 필요 없습니다.',
  'Local mode is not available on this system yet.':
    '이 시스템에서는 아직 로컬 모드를 사용할 수 없습니다.',
  'Could not set up local mode': '로컬 모드를 설정하지 못했습니다',
  'Try {name}': '{name} 사용해 보기',
  'Gemini edits this document right on your computer, and you watch each change land on the page.':
    'Gemini가 이 컴퓨터에서 문서를 바로 수정하고, 변경 사항이 페이지에 즉시 반영됩니다.',
  Enable: '사용',
  'Not now': '나중에',
  'Accept the preview terms to use {name}.':
    '프리뷰 약관에 동의하면 {name}을(를) 사용할 수 있습니다.',
  'open-doc starts the Antigravity CLI (agy) installed on this computer and talks to it over the Agent Client Protocol. agy signs in by itself: open-doc never reads or uses its sign-in, and what the agent does counts against your own Antigravity plan.':
    'open-doc는 이 컴퓨터에 설치된 Antigravity CLI(agy)를 실행하고 Agent Client Protocol로 통신합니다. 로그인은 agy가 직접 처리하며, open-doc는 그 로그인 정보를 읽거나 사용하지 않습니다. 에이전트 사용량은 본인의 Antigravity 요금제에 포함됩니다.',
  "agy sends your messages and the files the agent reads to Google. Google's Antigravity terms and the plan you signed in with apply, so do not use it on documents you may not share with Google.":
    'agy는 메시지와 에이전트가 읽는 파일을 Google로 보냅니다. Google의 Antigravity 약관과 로그인한 요금제가 적용되므로, Google과 공유할 수 없는 문서에는 사용하지 마세요.',
  'The agent works directly in this project folder on your computer, so its edits appear on the page as it makes them. Review the changes before you rely on them.':
    '에이전트는 이 컴퓨터의 프로젝트 폴더에서 직접 작업하므로 수정 내용이 바로 페이지에 나타납니다. 사용하기 전에 변경 사항을 확인하세요.',
  'Edits to documents and shared assets go ahead without asking. Commands, and edits anywhere else, wait for your Allow unless Auto-approve is on.':
    '문서와 공유 에셋 수정은 묻지 않고 진행됩니다. 명령 실행이나 그 밖의 위치 수정은 자동 승인이 꺼져 있으면 “허용”을 기다립니다.',
  'Accept the terms to use {name}.': '약관에 동의하면 {name}을(를) 사용할 수 있습니다.',
  'Antigravity runs on this computer with your own sign-in, and you watch each change land on the page.':
    'Antigravity가 본인 로그인으로 이 컴퓨터에서 실행되며, 수정 내용이 페이지에 반영되는 모습을 바로 볼 수 있습니다.',
};
