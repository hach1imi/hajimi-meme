#!/usr/bin/env node
// Native Antigravity MCP App server for Hajimi Meme (48 transparent Chibi Hakimi stickers).
// Pure Node.js, zero app.asar patching — renders stickers directly inline via SEP-1865 MCP Apps (ui://).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.join(ROOT, 'assets');
const STICKERS_DIR = path.join(ASSETS_DIR, 'stickers');
const HD_DIR = path.join(ASSETS_DIR, 'hd');
const DIST_DIR = path.join(ROOT, 'dist');

const STICKER_APP_URI = 'ui://hajimi-meme/sticker.html';
const PICKER_APP_URI = 'ui://hajimi-meme/picker.html';

const TAG_LABELS = {
  daily: '日常',
  happy: '进展',
  confused: '思考',
  angry: '吐槽',
  sad: '低落',
  shy: '互动',
};

function loadCatalog() {
  const raw = JSON.parse(readFileSync(path.join(ASSETS_DIR, 'memes.json'), 'utf8'));
  return raw.memes.map((m) => {
    const id = m.file_name.replace(/\.[^.]+$/, '');
    return {
      name: id,
      tag: m.tag,
      tagLabel: TAG_LABELS[m.tag] || m.tag,
      caption: m.caption,
      keywords: m.keywords,
      scene: m.scene,
    };
  });
}

const CATALOG = loadCatalog();
const BY_NAME = new Map(CATALOG.map((item) => [item.name, item]));
const PNG_CACHE = new Map();

function readPngDataUrl(dir, name) {
  const key = `${dir}:${name}`;
  if (PNG_CACHE.has(key)) return PNG_CACHE.get(key);
  const fp = path.join(dir, `${name}.png`);
  const dataUrl = `data:image/png;base64,${readFileSync(fp).toString('base64')}`;
  PNG_CACHE.set(key, dataUrl);
  return dataUrl;
}

function resolveSticker(query) {
  if (!query || typeof query !== 'string') return BY_NAME.get('working') || CATALOG[0];
  const q = query.trim().toLowerCase().replace(/\.png$/i, '');
  if (BY_NAME.has(q)) return BY_NAME.get(q);

  for (const item of CATALOG) {
    const kws = item.keywords.toLowerCase().split(/\s+/);
    if (kws.includes(q) || item.caption.toLowerCase().includes(q)) return item;
  }
  for (const item of CATALOG) {
    const hay = `${item.name} ${item.caption} ${item.keywords} ${item.scene}`.toLowerCase();
    if (hay.includes(q)) return item;
  }
  return BY_NAME.get('working') || CATALOG[0];
}

const SIZE_PX = {
  compact: 112,
  normal: 140,
  large: 188,
};

const server = new Server(
  { name: 'hajimi-meme', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: STICKER_APP_URI,
      name: 'Hajimi Inline Sticker',
      description: 'Borderless transparent inline Chibi Hakimi reaction sticker.',
      mimeType: 'text/html;profile=mcp-app',
      _meta: {
        ui: { prefersBorder: false },
        'com.google.antigravity/ui': { scrollable: false },
      },
    },
    {
      uri: PICKER_APP_URI,
      name: 'Hajimi 48-Sticker Picker',
      description: 'Interactive searchable 48-sticker Hajimi gallery and picker.',
      mimeType: 'text/html;profile=mcp-app',
      _meta: {
        ui: { prefersBorder: false },
      },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  const { uri } = req.params;
  if (uri === STICKER_APP_URI) {
    const html = readFileSync(path.join(DIST_DIR, 'sticker.html'), 'utf8');
    return {
      contents: [
        {
          uri: STICKER_APP_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: html,
          _meta: {
            ui: { prefersBorder: false },
            'com.google.antigravity/ui': { scrollable: false },
          },
        },
      ],
    };
  }
  if (uri === PICKER_APP_URI) {
    const html = readFileSync(path.join(DIST_DIR, 'picker.html'), 'utf8');
    return {
      contents: [
        {
          uri: PICKER_APP_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: html,
          _meta: {
            ui: { prefersBorder: false },
          },
        },
      ],
    };
  }
  throw new Error(`Unknown resource URI: ${uri}`);
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'show_sticker',
      description:
        'Render a single borderless transparent Chibi Hakimi reaction sticker inline in the conversation. Use at most once at the end of a casual/playful reply.',
      inputSchema: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description:
              'Sticker ID (e.g. roger, working, queue, coffee, note, morning, night, bye, passed, nice, gain, launch, lightbulb, ship, party, fix, inspect, dizzy, compare, think, shock, lost, sample, doubt, bug, stop, rerun, squish, oom, nope, fire, push, oops, spent, diverged, timeout, down, disconnect, empty, rain, love, hide, wish, flowers, blush, hug, snack, awkward) or Chinese/English keyword.',
          },
          size: {
            type: 'string',
            enum: ['compact', 'normal', 'large'],
            description: 'Display size: compact (112px), normal (140px, default), or large (188px).',
          },
        },
        required: ['name'],
      },
      _meta: {
        ui: { resourceUri: STICKER_APP_URI },
        'ui/resourceUri': STICKER_APP_URI,
      },
    },
    {
      name: 'open_sticker_picker',
      description:
        'Open the interactive 48-sticker Hajimi gallery & search panel in the side pane or sidebar.',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Optional initial search keyword (Chinese or English).',
          },
          tag: {
            type: 'string',
            enum: ['all', 'daily', 'happy', 'confused', 'angry', 'sad', 'shy'],
            description: 'Optional initial emotion category filter.',
          },
        },
      },
      _meta: {
        ui: { resourceUri: PICKER_APP_URI },
        'ui/resourceUri': PICKER_APP_URI,
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: '哈基米表情' },
            { type: 'global', title: '哈基米表情' },
          ],
        },
      },
    },
    {
      name: 'get_sticker_catalog',
      description:
        'App-only tool returning 148px transparent PNG thumbnails for a single emotion category (keeping each payload well under 1 MiB).',
      inputSchema: {
        type: 'object',
        properties: {
          tag: {
            type: 'string',
            enum: ['daily', 'happy', 'confused', 'angry', 'sad', 'shy'],
          },
        },
      },
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
    {
      name: 'get_sticker_hd',
      description: 'App-only tool returning the 320px HD PNG data URL for a single sticker.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        required: ['name'],
      },
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;

  if (name === 'show_sticker') {
    const item = resolveSticker(args.name);
    const px = SIZE_PX[args.size] || SIZE_PX.normal;
    const dataUrl = readPngDataUrl(HD_DIR, item.name);
    return {
      content: [
        {
          type: 'text',
          text: `Displayed Hajimi sticker "${item.name}" (${item.caption}).`,
        },
      ],
      structuredContent: {
        name: item.name,
        caption: item.caption,
        scene: item.scene,
        tag: item.tag,
        tagLabel: item.tagLabel,
        px,
        dataUrl,
      },
    };
  }

  if (name === 'open_sticker_picker') {
    return {
      content: [
        {
          type: 'text',
          text: `Opened Hajimi 48-sticker picker (filter: ${args.tag || 'all'}, query: ${args.query || ''}).`,
        },
      ],
      structuredContent: {
        initialTag: args.tag || 'all',
        initialQuery: args.query || '',
        total: CATALOG.length,
      },
    };
  }

  if (name === 'get_sticker_catalog') {
    const tagFilter = args.tag && args.tag !== 'all' ? args.tag : 'daily';
    const list = CATALOG.filter((i) => i.tag === tagFilter).map((item) => ({
      ...item,
      thumbUrl: readPngDataUrl(STICKERS_DIR, item.name),
    }));
    return {
      content: [{ type: 'text', text: `Loaded ${list.length} Hajimi stickers for "${tagFilter}".` }],
      structuredContent: { tag: tagFilter, items: list },
    };
  }

  if (name === 'get_sticker_hd') {
    const item = resolveSticker(args.name);
    const dataUrl = readPngDataUrl(HD_DIR, item.name);
    return {
      content: [{ type: 'text', text: `HD PNG for ${item.name}` }],
      structuredContent: {
        name: item.name,
        caption: item.caption,
        scene: item.scene,
        dataUrl,
      },
    };
  }

  throw new Error(`Unknown tool: ${name}`);
});

const transport = new StdioServerTransport();
await server.connect(transport);
