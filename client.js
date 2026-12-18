/* @soffits/dsh-session-files 0.1.1: built from src/client/. Do not edit. */
window.__ModuleLoader__.load({
  id: "@soffits/dsh-session-files",
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.js
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/address.js
var PREFIX = "dsh-resource://file/";
function encodeSegment(segment) {
  return encodeURIComponent(segment).replace(/%3A/gi, ":");
}
function sessionFileAddress(sessionId, path) {
  const normalized = path.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "");
  return `${PREFIX}session/${encodeSegment(sessionId)}/${normalized.split("/").map(encodeSegment).join("/")}`;
}

// src/client/list.js
var import_react = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/time.js
function timeFormatter(locale, now = () => /* @__PURE__ */ new Date()) {
  const clock = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
  const day = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
  const dated = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" });
  return (time) => {
    const date = new Date(time);
    if (typeof time !== "number" || Number.isNaN(date.getTime())) return void 0;
    const today = now();
    const text = date.toDateString() === today.toDateString() ? clock.format(date) : date.getFullYear() === today.getFullYear() ? day.format(date) : dated.format(date);
    return { iso: date.toISOString(), text };
  };
}

// src/client/list.js
function SentFilesTab({ t, sessionId, store, openFile }) {
  const snapshot = (0, import_react.useSyncExternalStore)(store.subscribe, store.getSnapshot);
  const entry = sessionId === void 0 ? void 0 : snapshot[sessionId];
  (0, import_react.useEffect)(() => {
    if (sessionId !== void 0) void store.ensure(sessionId);
  }, [sessionId, store]);
  const items = entry?.items ?? [];
  if (items.length === 0) {
    if (entry === void 0 || entry.status === "loading") return (0, import_react.createElement)("section", { className: "dsf-page", "aria-busy": true, "aria-label": t("title") });
    return (0, import_react.createElement)(
      "section",
      { className: "dsf-page", "aria-label": t("title") },
      (0, import_react.createElement)(
        "div",
        { className: "dsf-state", role: "status" },
        (0, import_react.createElement)(import_dsh_client_ui_primitives.IconPaperclipOutlineRegular, { size: 20 }),
        entry.status === "error" ? (0, import_react.createElement)("span", null, t("list.error")) : (0, import_react.createElement)("span", null, t("list.empty")),
        entry.status === "error" && (0, import_react.createElement)("button", { type: "button", className: "dsf-retry", onClick: () => {
          void store.reload(sessionId);
        } }, t("list.retry"))
      )
    );
  }
  const format = timeFormatter(t("time.locale"));
  return (0, import_react.createElement)(
    "section",
    { className: "dsf-page", "aria-label": t("title") },
    (0, import_react.createElement)(
      "ul",
      { className: "dsf-list", "aria-label": t("list.label") },
      items.map((item) => (0, import_react.createElement)(FileRow, { key: item.key, item, t, format, onOpen: () => openFile(sessionId, item.path) }))
    )
  );
}
function FileRow({ item, t, format, onOpen }) {
  const missing = item.missing === true || typeof item.path !== "string";
  const kind = (0, import_dsh_client_ui_primitives.fileExtension)(item.name).toUpperCase() || t("item.file");
  const note = missing ? t("item.missing") : item.note ?? kind;
  const when = format(item.time);
  return (0, import_react.createElement)(
    "li",
    { className: "dsf-item" },
    (0, import_react.createElement)(
      "button",
      {
        type: "button",
        className: "dsf-row",
        disabled: missing,
        title: item.path ?? item.name,
        "aria-label": t("item.open", { name: item.name }),
        onClick: onOpen
      },
      (0, import_react.createElement)("span", { className: "dsf-icon", "aria-hidden": true }, (0, import_react.createElement)(import_dsh_client_ui_primitives.FileTypeIcon, { path: item.name, size: 20 })),
      (0, import_react.createElement)(
        "span",
        { className: "dsf-body" },
        (0, import_react.createElement)(
          "span",
          { className: "dsf-line" },
          (0, import_react.createElement)("span", { className: "dsf-name" }, item.name),
          when !== void 0 && (0, import_react.createElement)("time", { className: "dsf-time", dateTime: when.iso }, when.text)
        ),
        (0, import_react.createElement)("span", { className: "dsf-note" }, note)
      )
    )
  );
}

// src/client/look.js
var STYLE_ID = "dsh-session-files";
var CSS = `
.dsf-page{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.5}
.dsf-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px;list-style:none}
.dsf-item{margin:0;padding:0}
.dsf-row{box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-width:0;padding:7px 10px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dsf-row:disabled{cursor:default}
@media (hover:hover){.dsf-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.dsf-row:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active)}
.dsf-row:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.dsf-icon{flex:none;display:inline-flex}
.dsf-row:disabled .dsf-icon{opacity:.5}
.dsf-body{display:flex;flex:1;flex-direction:column;min-width:0}
.dsf-line{display:flex;align-items:baseline;gap:8px;min-width:0}
.dsf-name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.dsf-row:disabled .dsf-name{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.dsf-time{flex:none;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums}
.dsf-note{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12)}
.dsf-state{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;color:var(--dsw-alias-label-tertiary);text-align:center}
.dsf-state svg{color:var(--dsw-alias-label-caption)}
.dsf-retry{box-sizing:border-box;height:28px;padding:0 12px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsh-button-outline-color,var(--dsw-alias-border-l3))}
@media (hover:hover){.dsf-retry:hover{background:var(--dsw-alias-interactive-bg-hover)}}
@media (pointer:coarse){.dsf-row{padding:10px 12px;min-height:52px}.dsf-retry{height:40px;padding:0 16px;font-size:14px}}
`;

// src/client/store.js
var LIST_ROUTE = "api/session-files/list";
var EVENTS_ROUTE = "api/session-files/events";
var CLOSED = 2;
var MAX_RETRY_SECONDS = 30;
function retryDelay(attempt, random = Math.random) {
  return Math.min(MAX_RETRY_SECONDS, 2 ** attempt) * (0.8 + random() * 0.4) * 1e3;
}
function createFilesStore({
  base,
  fetch: fetchImpl = (...args) => globalThis.fetch(...args),
  EventSource: Source = globalThis.EventSource,
  setTimeout: later = (...args) => globalThis.setTimeout(...args),
  clearTimeout: cancel = (...args) => globalThis.clearTimeout(...args)
}) {
  let snapshot = {};
  const listeners = /* @__PURE__ */ new Set();
  const pending = /* @__PURE__ */ new Map();
  const outdated = /* @__PURE__ */ new Set();
  let stream;
  let streamFailed = false;
  let attempt = 0;
  let retryTimer;
  let disposed = false;
  function publish(sessionId, entry) {
    snapshot = { ...snapshot, [sessionId]: entry };
    for (const listener of [...listeners]) listener();
  }
  function load(sessionId, { fresh = false } = {}) {
    const running = pending.get(sessionId);
    if (running !== void 0) {
      if (fresh) outdated.add(sessionId);
      return running;
    }
    const current = snapshot[sessionId];
    if (current === void 0 || current.status === "error") publish(sessionId, { status: "loading", items: current?.items ?? [] });
    const url = new URL(LIST_ROUTE, base);
    url.searchParams.set("sessionId", sessionId);
    const task = fetchImpl(url, { credentials: "same-origin", cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.json();
      const entry = { status: "ready", items: Array.isArray(body.items) ? body.items : [] };
      publish(sessionId, entry);
      return entry;
    }).catch(() => {
      const entry = { status: "error", items: snapshot[sessionId]?.items ?? [] };
      publish(sessionId, entry);
      return entry;
    }).finally(() => {
      pending.delete(sessionId);
      if (outdated.delete(sessionId)) void load(sessionId);
    });
    pending.set(sessionId, task);
    return task;
  }
  function follow() {
    if (disposed || stream !== void 0 || retryTimer !== void 0 || Source === void 0) return;
    const source = new Source(new URL(EVENTS_ROUTE, base).href, { withCredentials: true });
    stream = source;
    source.onmessage = (message) => {
      let data;
      try {
        data = JSON.parse(message.data);
      } catch {
        return;
      }
      for (const sessionId of Array.isArray(data?.sessions) ? data.sessions : []) {
        if (snapshot[sessionId] !== void 0) void load(sessionId, { fresh: true });
      }
    };
    source.onerror = () => {
      streamFailed = true;
      if (source.readyState !== CLOSED || stream !== source) return;
      source.close();
      stream = void 0;
      retryTimer = later(() => {
        retryTimer = void 0;
        follow();
      }, retryDelay(attempt++));
    };
    source.onopen = () => {
      attempt = 0;
      if (!streamFailed) return;
      streamFailed = false;
      for (const sessionId of Object.keys(snapshot)) void load(sessionId, { fresh: true });
    };
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    ensure(sessionId) {
      follow();
      const current = snapshot[sessionId];
      if (current?.status === "ready") return Promise.resolve(current);
      return load(sessionId);
    },
    reload(sessionId) {
      follow();
      return load(sessionId, { fresh: true });
    },
    dispose() {
      disposed = true;
      if (retryTimer !== void 0) cancel(retryTimer);
      retryTimer = void 0;
      stream?.close();
      stream = void 0;
      listeners.clear();
    }
  };
}

// src/client/words.js
var NS = "session-files";
var en = {
  title: "Sent files",
  "guide.description": "Files the agent sent you in this session",
  "menu.open": "Sent files ({count})",
  "list.label": "Files sent in this session, newest first",
  "list.empty": "Nothing has been sent in this session yet.",
  "list.error": "Could not read this session.",
  "list.retry": "Retry",
  "item.missing": "No longer on disk",
  "item.open": "Open {name} in the sidebar",
  "item.file": "File",
  "time.locale": "en-US"
};
var zh = {
  title: "\u53D1\u8FC7\u7684\u6587\u4EF6",
  "guide.description": "\u667A\u80FD\u4F53\u5728\u8FD9\u4E2A\u4F1A\u8BDD\u91CC\u53D1\u7ED9\u4F60\u7684\u6587\u4EF6",
  "menu.open": "\u53D1\u8FC7\u7684\u6587\u4EF6\uFF08{count}\uFF09",
  "list.label": "\u8FD9\u4E2A\u4F1A\u8BDD\u91CC\u53D1\u8FC7\u7684\u6587\u4EF6\uFF0C\u6700\u65B0\u7684\u5728\u524D",
  "list.empty": "\u8FD9\u4E2A\u4F1A\u8BDD\u91CC\u8FD8\u6CA1\u6709\u53D1\u8FC7\u6587\u4EF6\u3002",
  "list.error": "\u8BFB\u53D6\u8FD9\u4E2A\u4F1A\u8BDD\u5931\u8D25\u3002",
  "list.retry": "\u91CD\u8BD5",
  "item.missing": "\u6587\u4EF6\u5DF2\u4E0D\u5728\u78C1\u76D8\u4E0A",
  "item.open": "\u5728\u4FA7\u8FB9\u680F\u6253\u5F00 {name}",
  "item.file": "\u6587\u4EF6",
  "time.locale": "zh-CN"
};

// src/client/index.js
var TAB_ID = "@soffits/dsh-session-files";
var KIND = "session-files";
var ICON_KEY = "session-files.open";
var inject = ["slots", "locale", "sidebarRight", "sidebarRightTabs", "contextMenus"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), "session-files: dictionaries");
  const t = ctx.locale.bind(NS);
  ctx.effect(() => {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return () => {
    };
    const tag = document.createElement("style");
    tag.id = STYLE_ID;
    tag.textContent = CSS;
    document.head.appendChild(tag);
    return () => tag.remove();
  }, "session-files: styles");
  const store = createFilesStore({ base: document.baseURI });
  ctx.effect(() => () => store.dispose(), "session-files: store");
  const openFile = (sessionId, path) => {
    if (typeof path === "string") ctx.sidebarRight.openResource(sessionFileAddress(sessionId, path));
  };
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: TAB_ID,
    kind: KIND,
    priority: "extension",
    title: () => t("title"),
    guide: [{
      id: "sent-files",
      order: 15,
      title: () => t("title"),
      description: () => t("guide.description"),
      icon: import_dsh_client_ui_primitives2.IconPaperclipOutlineRegular
    }]
  }), "session-files: tab type");
  ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: TAB_ID,
    locale: NS,
    inject: (sessionId) => ({ t, sessionId, store, openFile })
  }, SentFilesTab));
  ctx.slots.inject("contextMenu.icon", () => ctx.slots.register({ name: "contextMenu.icon", key: ICON_KEY }, import_dsh_client_ui_primitives2.IconPaperclipOutlineRegular));
  ctx.effect(() => ctx.contextMenus.register({
    id: "session-files.open",
    target: "sessionHeader",
    order: 50,
    observe: () => [store, ctx.locale],
    resolve: async ({ sessionId }) => {
      const entry = await store.ensure(sessionId);
      const count = entry.items.length;
      if (count === 0) return [];
      return [{
        id: "open",
        label: t("menu.open", { count }),
        icon: { key: ICON_KEY },
        run: () => {
          ctx.sidebarRight.openTab(KIND);
        }
      }];
    }
  }), "session-files: header menu");
}

    return module.exports
  },
})
