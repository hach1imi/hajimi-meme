import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'hajimi-meme-picker', version: '1.0.0' }, {});

const TAGS = [
  { id: 'all', label: '全部' },
  { id: 'daily', label: '日常' },
  { id: 'happy', label: '进展' },
  { id: 'confused', label: '思考' },
  { id: 'angry', label: '吐槽' },
  { id: 'sad', label: '低落' },
  { id: 'shy', label: '互动' },
];

const CATEGORY_IDS = ['daily', 'happy', 'confused', 'angry', 'sad', 'shy'];

let allItems = [];
let activeTag = 'all';
let query = '';
let selected = null;
let canSendMessage = false;
let toastTimer = null;

const searchEl = document.getElementById('search');
const tabsEl = document.getElementById('tabs');
const gridEl = document.getElementById('grid');
const countEl = document.getElementById('count');
const detailEl = document.getElementById('detail');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function applyHost(ctx) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

function renderTabs() {
  tabsEl.innerHTML = '';
  for (const t of TAGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tab-btn${activeTag === t.id ? ' active' : ''}`;
    btn.textContent = t.label;
    btn.addEventListener('click', () => {
      activeTag = t.id;
      renderTabs();
      renderGrid();
    });
    tabsEl.appendChild(btn);
  }
}

function filteredItems() {
  const q = query.trim().toLowerCase();
  return allItems.filter((item) => {
    if (activeTag !== 'all' && item.tag !== activeTag) return false;
    if (!q) return true;
    const hay = `${item.name} ${item.caption} ${item.keywords} ${item.scene} ${item.tagLabel}`.toLowerCase();
    return hay.includes(q);
  });
}

function renderGrid() {
  const items = filteredItems();
  countEl.textContent = `${items.length} / ${allItems.length}`;
  gridEl.innerHTML = '';

  if (!items.length) {
    gridEl.innerHTML = '<div class="empty">没有匹配的哈基米表情，换个关键词试试～</div>';
    return;
  }

  for (const item of items) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `card${selected?.name === item.name ? ' selected' : ''}`;
    card.title = `${item.caption} — ${item.scene}`;

    const img = document.createElement('img');
    img.src = item.thumbUrl;
    img.alt = item.caption;
    img.loading = 'lazy';

    const cap = document.createElement('span');
    cap.className = 'card-label';
    cap.textContent = item.caption.replace(/^哈基米·/, '');

    card.appendChild(img);
    card.appendChild(cap);
    card.addEventListener('click', () => selectItem(item));
    gridEl.appendChild(card);
  }
}

function renderDetail() {
  if (!selected) {
    detailEl.classList.add('hidden');
    return;
  }
  detailEl.classList.remove('hidden');
  detailEl.innerHTML = '';

  const img = document.createElement('img');
  img.className = 'detail-img';
  img.src = selected.thumbUrl;
  img.alt = selected.caption;

  const info = document.createElement('div');
  info.className = 'detail-info';
  info.innerHTML = `
    <div class="detail-title">${selected.caption} <span class="detail-code">${selected.name}</span></div>
    <div class="detail-scene">${selected.scene}</div>
  `;

  const actions = document.createElement('div');
  actions.className = 'detail-actions';

  if (canSendMessage) {
    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'act-btn primary';
    sendBtn.textContent = '发到对话';
    sendBtn.addEventListener('click', async () => {
      try {
        await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: `帮我发一张哈基米「${selected.caption.replace(/^哈基米·/, '')}」表情（${selected.name}）` }],
        });
        showToast('已发送到对话！');
      } catch {
        showToast('发送失败，请重试');
      }
    });
    actions.appendChild(sendBtn);
  }

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'act-btn';
  copyBtn.textContent = '复制高清 PNG';
  copyBtn.addEventListener('click', async () => {
    try {
      const res = await app.callServerTool({ name: 'get_sticker_hd', arguments: { name: selected.name } });
      const dataUrl = res?.structuredContent?.dataUrl || selected.thumbUrl;
      const blob = await (await fetch(dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('已复制 320px 高清透明 PNG！');
    } catch {
      showToast('剪贴板受限，可点右侧下载 PNG');
    }
  });
  actions.appendChild(copyBtn);

  const dlBtn = document.createElement('button');
  dlBtn.type = 'button';
  dlBtn.className = 'act-btn';
  dlBtn.textContent = '下载';
  dlBtn.addEventListener('click', async () => {
    try {
      const res = await app.callServerTool({ name: 'get_sticker_hd', arguments: { name: selected.name } });
      const dataUrl = res?.structuredContent?.dataUrl || selected.thumbUrl;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `hajimi-${selected.name}.png`;
      a.click();
      showToast(`已下载 hajimi-${selected.name}.png`);
    } catch {
      showToast('下载失败');
    }
  });
  actions.appendChild(dlBtn);

  info.appendChild(actions);
  detailEl.appendChild(img);
  detailEl.appendChild(info);
}

function selectItem(item) {
  selected = item;
  renderGrid();
  renderDetail();
}

async function loadCatalog() {
  gridEl.innerHTML = '<div class="empty">正在加载 48 张哈基米表情…</div>';
  // Fetch all 6 categories in parallel (8 stickers each -> ~450 KB per call, well below 1 MiB)
  const chunks = await Promise.all(
    CATEGORY_IDS.map((tag) =>
      app.callServerTool({ name: 'get_sticker_catalog', arguments: { tag } })
    )
  );
  allItems = chunks.flatMap((res) => res?.structuredContent?.items || []);
  renderTabs();
  renderGrid();
}

searchEl.addEventListener('input', (e) => {
  query = e.target.value;
  renderGrid();
});

app.ontoolresult = (result) => {
  const sc = result?.structuredContent;
  if (sc) {
    if (sc.initialTag) activeTag = sc.initialTag;
    if (typeof sc.initialQuery === 'string') {
      query = sc.initialQuery;
      searchEl.value = query;
    }
    renderTabs();
    renderGrid();
  }
};

app.onhostcontextchanged = (ctx) => applyHost(ctx);

await app.connect();
applyHost(app.getHostContext());
canSendMessage = Boolean(app.getHostCapabilities()?.message);
await loadCatalog();
