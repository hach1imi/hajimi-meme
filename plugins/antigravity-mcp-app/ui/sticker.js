import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const root = document.getElementById('root');
const app = new App({ name: 'hajimi-meme-sticker', version: '1.0.0' }, {});

let zoomed = false;
let currentData = null;

function applyHost(ctx) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

function renderLoading(args) {
  const label = args?.name ? String(args.name) : '...';
  root.innerHTML = `<div class="sticker-loading" title="${label}">✦</div>`;
}

function renderSticker(data) {
  if (!data || !data.dataUrl) return;
  currentData = data;
  const basePx = Number(data.px) || 140;
  const px = zoomed ? Math.min(240, Math.round(basePx * 1.55)) : basePx;

  root.innerHTML = '';
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.className = 'sticker-btn';
  wrap.title = `${data.caption || data.name}（点击缩放）`;
  wrap.setAttribute('aria-label', data.caption || data.name);

  const img = document.createElement('img');
  img.src = data.dataUrl;
  img.alt = '';
  img.width = px;
  img.height = px;
  img.className = 'sticker-img';
  img.style.width = `${px}px`;
  img.style.height = `${px}px`;

  wrap.appendChild(img);
  wrap.addEventListener('click', () => {
    zoomed = !zoomed;
    renderSticker(currentData);
  });

  root.appendChild(wrap);
}

app.ontoolinput = ({ arguments: args }) => {
  if (!currentData) renderLoading(args);
};

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    renderSticker(result.structuredContent);
  }
};

app.onhostcontextchanged = (ctx) => applyHost(ctx);

await app.connect();
applyHost(app.getHostContext());
