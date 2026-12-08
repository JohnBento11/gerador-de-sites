/* ==========================================================================
   Vault — Creative Library
   Vanilla JS, no dependencies, no backend.
   ========================================================================== */

(() => {
  "use strict";

  const CATEGORIES = [
    "Prompts",
    "Scripts",
    "Skills",
    "Imagens",
    "Templates",
    "Tipografia",
    "Paletas",
    "Fontes",
    "Workflows",
  ];

  const FILTERS = ["Todos", "Favoritos", "Meus itens", ...CATEGORIES];
  const SORTS = ["default", "az", "new"];
  const KINDS = ["text", "demo", "html", "asset"];
  const PAGE_SIZE = 24;
  const STORE_KEY = "vault:library:v2";
  const LEGACY_KEY = "vault-creative-v1";
  const MAX_CONTENT = 1_000_000;
  const MAX_FILE = 20 * 1024 * 1024;

  const CATEGORY_META = {
    Prompts: { icon: "sparkles", fallback: "Prompt copiável" },
    Scripts: { icon: "terminal", fallback: "Demo interativo" },
    Skills: { icon: "wand", fallback: "Skill reutilizável" },
    Imagens: { icon: "image", fallback: "Asset vetorial" },
    Templates: { icon: "layout", fallback: "Template editável" },
    Tipografia: { icon: "type", fallback: "Par tipográfico" },
    Paletas: { icon: "palette", fallback: "Tokens de cor" },
    Fontes: { icon: "globe", fallback: "Referência" },
    Workflows: { icon: "workflow", fallback: "Pipeline" },
  };

  const KIND_LABEL = {
    text: "Texto",
    demo: "Demo ao vivo",
    html: "HTML",
    asset: "Asset",
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const nf = new Intl.NumberFormat("pt-BR");

  const els = {
    viewLibrary: $("#view-library"),
    viewGenerator: $("#view-generator"),
    viewGuide: $("#view-guide"),
    hero: $("#hero"),
    stats: $(".stats"),
    heroCount: $("#hero-count"),
    pageEyebrow: $("#page-eyebrow"),
    pageTitle: $("#page-title"),
    count: $("#count"),
    grid: $("#grid"),
    empty: $("#empty"),
    filters: $("#filters"),
    pagination: $("#pagination"),
    loadMore: $("#load-more"),
    restoreSlot: $("#restore-slot"),
    searchInput: $("#search-input"),
    clearSearch: $("#clear-search"),
    sortSelect: $("#sort-select"),
    crumb: $("#crumb"),
    sidebar: $("#sidebar"),
    scrim: $("#scrim"),
    menuToggle: $("#menu-toggle"),
    addBtn: $("#add-btn"),
    importBtn: $("#import-btn"),
    exportBtn: $("#export-btn"),
    importFile: $("#import-file"),
    detailDialog: $("#detail-dialog"),
    detailBody: $("#detail-body"),
    editorDialog: $("#editor-dialog"),
    itemForm: $("#item-form"),
    editorTitle: $("#editor-title"),
    editorEyebrow: $("#editor-eyebrow"),
    editorSubmit: $("#editor-submit"),
    formError: $("#form-error"),
    itemTitle: $("#item-title"),
    itemCategory: $("#item-category"),
    itemKind: $("#item-kind"),
    itemDescription: $("#item-description"),
    itemTags: $("#item-tags"),
    itemUrl: $("#item-url"),
    itemContent: $("#item-content"),
    itemPreview: $("#item-preview"),
    previewField: $("#preview-field"),
    kindHint: $("#kind-hint"),
    descCount: $("#desc-count"),
    contentCount: $("#content-count"),
    toast: $("#toast"),
    generatorTitle: $("#generator-title"),
    guideTitle: $("#guide-title"),
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function uid() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
      return `u-${globalThis.crypto.randomUUID()}`;
    }
    return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }

  function safeUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(String(value));
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function domainOf(value) {
    try {
      return new URL(value).hostname.replace(/^www\./, "");
    } catch {
      return "Fonte";
    }
  }

  function norm(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function slug(value) {
    return (
      String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80) || "vault-item"
    );
  }

  function formatDate(timestamp) {
    if (!timestamp) return "";
    try {
      return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(timestamp));
    } catch {
      return "";
    }
  }

  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;

    const title = String(raw.title ?? "").trim().slice(0, 100);
    const category = CATEGORIES.includes(raw.category) ? raw.category : "";
    if (!title || !category) return null;

    const tags = Array.isArray(raw.tags)
      ? Array.from(
          new Set(
            raw.tags
              .map((tag) => String(tag).trim())
              .filter(Boolean)
          )
        ).slice(0, 20)
      : [];

    const kind = KINDS.includes(raw.kind) ? raw.kind : "text";
    const content = typeof raw.content === "string" ? raw.content.slice(0, MAX_CONTENT) : "";
    const preview = typeof raw.preview === "string" ? raw.preview.slice(0, MAX_CONTENT) : "";
    const createdAt = Number(raw.createdAt);
    const updatedAt = Number(raw.updatedAt);

    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : uid(),
      title,
      category,
      description: String(raw.description ?? "").trim().slice(0, 500),
      tags,
      content,
      preview,
      url: safeUrl(raw.url),
      kind,
      asset: typeof raw.asset === "string" ? raw.asset.slice(0, 2000) : "",
      source: String(raw.source || "Meu acervo").slice(0, 160),
      createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : null,
      updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : null,
    };
  }

  function makeButton(label, className, onClick, iconName = "", iconAfter = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    if (iconName) {
      button.innerHTML = iconAfter
        ? `<span>${label}</span>${icon(iconName)}`
        : `${icon(iconName)}<span>${label}</span>`;
    } else {
      button.textContent = label;
    }
    if (onClick) button.addEventListener("click", onClick);
    return button;
  }

  function downloadFile(name, content, type = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function assetSource(item) {
    const content = (item.content || "").trimStart();
    if (item.asset && /^assets\//.test(item.asset) && !item.asset.includes("..")) {
      return item.asset;
    }
    if (content.startsWith("<svg")) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.content)}`;
    }
    return safeUrl(item.url);
  }

  function sourceLabel(item) {
    if (item.source === "Meu acervo") return "Meu item";
    const source = item.source || "";
    if (source.startsWith("Confirmado")) return "Vídeo";
    if (source.startsWith("Referência")) return "Referência";
    if (source.startsWith("Reconstrução")) return "Reconstrução";
    return "Original";
  }

  function badgeLabel(item) {
    if (item.kind === "demo") return "Live";
    if (item.kind === "asset") return "SVG";
    if (item.category === "Fontes" && item.url) return domainOf(item.url);
    if (item.kind === "html") {
      if (item.category === "Tipografia") return "Type pair";
      if (item.category === "Paletas") return "Tokens";
      return "HTML";
    }
    switch (item.category) {
      case "Skills":
        return "SKILL.md";
      case "Prompts":
        return "Prompt";
      case "Templates":
        return "Template";
      case "Workflows":
        return "Pipeline";
      default:
        return item.category;
    }
  }

  /* ------------------------------------------------------------------------
     Store and data
     ------------------------------------------------------------------------ */

  let storageWarned = false;

  function readStore() {
    const fallback = {
      custom: [],
      favorites: [],
      hidden: [],
      prefs: { layout: "grid", sort: "default" },
    };

    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    } catch {
      raw = null;
    }

    if (!raw) {
      try {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
        if (legacy) {
          raw = {
            custom: legacy.custom,
            favorites: legacy.favorites,
            hidden: legacy.hidden,
            prefs: {},
          };
        }
      } catch {
        raw = null;
      }
    }

    if (!raw || typeof raw !== "object") return fallback;

    const custom = Array.isArray(raw.custom)
      ? raw.custom.map((item) => normalizeItem(item)).filter(Boolean)
      : [];
    const favorites = Array.isArray(raw.favorites)
      ? raw.favorites.filter((id) => typeof id === "string")
      : [];
    const hidden = Array.isArray(raw.hidden)
      ? raw.hidden.filter((id) => typeof id === "string")
      : [];
    const prefs = raw.prefs && typeof raw.prefs === "object" ? raw.prefs : {};

    return {
      custom,
      favorites,
      hidden,
      prefs: {
        layout: prefs.layout === "list" ? "list" : "grid",
        sort: SORTS.includes(prefs.sort) ? prefs.sort : "default",
      },
    };
  }

  const initial = readStore();
  let custom = initial.custom;
  const favorites = new Set(initial.favorites);
  const hidden = new Set(initial.hidden);
  const prefs = initial.prefs;

  const baseItems = (Array.isArray(window.VAULT_CATALOG) ? window.VAULT_CATALOG : [])
    .map((item) => normalizeItem(item))
    .filter(Boolean);

  const state = {
    view: "library",
    filter: "Todos",
    tag: "",
    query: "",
    sort: prefs.sort,
    layout: prefs.layout,
    limit: PAGE_SIZE,
    editingId: null,
    editingAsset: "",
    currentId: null,
    pendingItem: "",
  };

  let searchIndex = new Map();
  let cardCache = new Map();
  let toastTimer = 0;
  let urlTimer = 0;
  let previewObserver = null;

  const allItems = () => {
    const customIds = new Set(custom.map((item) => item.id));
    return [...baseItems.filter((item) => !customIds.has(item.id)), ...custom];
  };
  const visibleItems = () => allItems().filter((item) => !hidden.has(item.id));
  const findItem = (id) => allItems().find((item) => item.id === id) || null;
  const isCustom = (id) => custom.some((item) => item.id === id);

  function persist() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          version: 2,
          updatedAt: new Date().toISOString(),
          custom,
          favorites: Array.from(favorites),
          hidden: Array.from(hidden),
          prefs: { layout: state.layout, sort: state.sort },
        })
      );
      return true;
    } catch {
      if (!storageWarned) {
        storageWarned = true;
        toast("Armazenamento indisponível ou cheio. Exporte um backup agora.", {
          variant: "error",
        });
      }
      return false;
    }
  }

  function cleanupSets() {
    const ids = new Set(allItems().map((item) => item.id));
    Array.from(favorites).forEach((id) => {
      if (!ids.has(id)) favorites.delete(id);
    });
    Array.from(hidden).forEach((id) => {
      if (!ids.has(id)) hidden.delete(id);
    });
  }

  function buildSearchIndex() {
    searchIndex = new Map();
    for (const item of allItems()) {
      searchIndex.set(
        item.id,
        norm(
          [
            item.title,
            item.description,
            item.category,
            item.tags.join(" "),
            item.source,
            item.content,
            item.url,
          ].join(" ")
        )
      );
    }
  }

  /* ------------------------------------------------------------------------
     UI primitives
     ------------------------------------------------------------------------ */

  const HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
  }

  function catVar(category) {
    return {
      Prompts: "--cat-prompts",
      Scripts: "--cat-scripts",
      Skills: "--cat-skills",
      Imagens: "--cat-imagens",
      Templates: "--cat-templates",
      Tipografia: "--cat-tipografia",
      Paletas: "--cat-paletas",
      Fontes: "--cat-fontes",
      Workflows: "--cat-workflows",
    }[category] || "--accent";
  }

  function chipColor(filter) {
    if (filter === "Favoritos") return "var(--heart)";
    if (filter === "Meus itens") return "var(--blue)";
    if (filter === "Todos") return "var(--accent)";
    return `var(${catVar(filter)})`;
  }

  function plural(value, singular, pluralForm) {
    return `${nf.format(value)} ${value === 1 ? singular : pluralForm}`;
  }

  function hideToast() {
    els.toast.classList.remove("show");
  }

  function toast(message, options = {}) {
    const {
      variant = "success",
      actionLabel = "",
      onAction = null,
      duration = 3400,
    } = options;

    window.clearTimeout(toastTimer);
    els.toast.className = `toast${variant === "error" ? " is-error" : ""}`;
    els.toast.innerHTML = `${icon(variant === "error" ? "alert" : "check")}<div class="toast-message"></div>`;
    $(".toast-message", els.toast).textContent = message;

    if (actionLabel && typeof onAction === "function") {
      const action = document.createElement("button");
      action.type = "button";
      action.className = "toast-action";
      action.textContent = actionLabel;
      action.addEventListener(
        "click",
        () => {
          hideToast();
          onAction();
        },
        { once: true }
      );
      els.toast.append(action);
    }

    // Force a style flush so repeated toasts restart their transition cleanly.
    void els.toast.offsetWidth;
    els.toast.classList.add("show");
    toastTimer = window.setTimeout(hideToast, actionLabel ? Math.max(duration, 6200) : duration);
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through */
    }

    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  async function copyWithToast(text, button = null) {
    const ok = await copyText(text);
    if (!ok) {
      toast("Não foi possível copiar. Selecione o texto manualmente.", { variant: "error" });
      return;
    }
    toast("Copiado para a área de transferência.");
    if (button) {
      const previous = button.innerHTML;
      button.innerHTML = icon("check");
      window.setTimeout(() => {
        button.innerHTML = previous;
      }, 1300);
    }
  }

  function dateStamp() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  function itemCopyValue(item) {
    if (item.content) return item.content;
    if (item.url) return item.url;
    return item.description || item.title;
  }

  /* ------------------------------------------------------------------------
     Navigation, filters and controls
     ------------------------------------------------------------------------ */

  const VIEW_LABELS = {
    library: "Acervo",
    generator: "Gerador",
    guide: "Método",
  };

  function buildFilterChips() {
    els.filters.replaceChildren();
    const fragment = document.createDocumentFragment();

    FILTERS.forEach((filter) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.filter = filter;
      button.setAttribute("aria-pressed", "false");

      const dot = document.createElement("span");
      dot.className = "chip-dot";
      dot.style.setProperty("--chip-color", chipColor(filter));
      dot.setAttribute("aria-hidden", "true");

      button.append(dot, document.createTextNode(filter));
      fragment.append(button);
    });

    els.filters.append(fragment);
  }

  function syncFilterButtons() {
    $$(".chip").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(state.view === "library" && button.dataset.filter === state.filter)
      );
    });

    $$(".nav-item[data-filter]").forEach((button) => {
      const active = state.view === "library" && button.dataset.filter === state.filter;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });

    $$(".nav-item[data-view]").forEach((button) => {
      const active = state.view === button.dataset.view;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }

  function renderCounts() {
    const items = visibleItems();
    const counts = {
      Todos: items.length,
      Favoritos: items.filter((item) => favorites.has(item.id)).length,
      "Meus itens": items.filter((item) => isCustom(item.id)).length,
    };

    for (const category of CATEGORIES) {
      counts[category] = items.filter((item) => item.category === category).length;
    }

    $$("[data-count-for]").forEach((element) => {
      const value = counts[element.dataset.countFor] || 0;
      element.textContent = nf.format(value);
    });

    const setText = (selector, value) => {
      const element = $(selector);
      if (element) element.textContent = nf.format(value);
    };

    setText("#stat-total", items.length);
    setText("#stat-categories", CATEGORIES.length);
    setText("#stat-favorites", counts.Favoritos);
    setText("#stat-mine", counts["Meus itens"]);
    if (els.heroCount) els.heroCount.textContent = plural(items.length, "recurso", "recursos");
  }

  function renderPageHead() {
    let title = "Explore o acervo";
    let eyebrow = "O seu arsenal criativo";
    let crumb = "Acervo";

    if (state.filter === "Favoritos") {
      title = "Favoritos";
      eyebrow = "Sua seleção";
      crumb = "Favoritos";
    } else if (state.filter === "Meus itens") {
      title = "Meus itens";
      eyebrow = "Criação própria";
      crumb = "Meus itens";
    } else if (state.filter !== "Todos") {
      title = state.filter;
      eyebrow = "Categoria";
      crumb = state.filter;
    }

    if (state.query) {
      if (state.filter === "Todos") {
        title = "Resultados";
        eyebrow = `Busca · “${state.query}”`;
        crumb = "Busca";
      } else {
        eyebrow = `${state.filter} · “${state.query}”`;
      }
    }

    els.pageTitle.textContent = title;
    els.pageEyebrow.textContent = eyebrow;
    els.crumb.textContent = crumb;
    if (els.hero) els.hero.hidden = state.query !== "" || state.filter !== "Todos";
  }

  function syncControls() {
    els.sortSelect.value = state.sort;
    els.grid.dataset.layout = state.layout;
    $$(".view-toggle button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.layout === state.layout));
    });
    els.clearSearch.hidden = state.query === "";
    if (els.searchInput.value !== state.query) els.searchInput.value = state.query;
  }

  function setView(view, options = {}) {
    const next = ["library", "generator", "guide"].includes(view) ? view : "library";
    const changed = state.view !== next;
    state.view = next;

    els.viewLibrary.hidden = next !== "library";
    els.viewGenerator.hidden = next !== "generator";
    els.viewGuide.hidden = next !== "guide";
    document.body.dataset.appView = next;

    if (next === "library") {
      renderPageHead();
      document.title = "Vault — Biblioteca criativa local";
    } else if (next === "generator") {
      document.title = "Gerador criativo — Vault";
      els.crumb.textContent = "Gerador";
    } else {
      document.title = "Método do vídeo — Vault";
      els.crumb.textContent = "Método";
    }

    syncFilterButtons();
    renderCounts();
    closeDrawer();

    if (changed) {
      window.scrollTo({ top: 0, behavior: "auto" });
      if (options.focus !== false) {
        const heading = next === "library" ? els.pageTitle : next === "generator" ? els.generatorTitle : els.guideTitle;
        window.requestAnimationFrame(() => heading?.focus({ preventScroll: true }));
      }
    }

    syncUrl();
    if (next === "library") scheduleRefresh();
  }

  function applyFilter(filter, options = {}) {
    if (!FILTERS.includes(filter)) return;
    state.filter = filter;
    state.limit = PAGE_SIZE;
    if (options.resetQuery !== false && state.query) {
      state.query = "";
    }
    if (state.view !== "library") {
      setView("library", { focus: false });
    }
    syncFilterButtons();
    renderPageHead();
    syncControls();
    scheduleRefresh();
    syncUrl();

    if (options.scroll) {
      window.requestAnimationFrame(() => {
        document.getElementById("library")?.scrollIntoView({
          behavior: reduceMotion() ? "auto" : "smooth",
          block: "start",
        });
      });
    }
  }

  function setQuery(value) {
    state.query = String(value || "").trimStart().slice(0, 120);
    state.limit = PAGE_SIZE;
    if (state.view !== "library") setView("library", { focus: false });
    syncControls();
    renderPageHead();
    scheduleRefresh();
    syncUrl();
  }

  /* ------------------------------------------------------------------------
     URL state
     ------------------------------------------------------------------------ */

  function readUrlState() {
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }

    const view = params.get("view");
    if (["library", "generator", "guide"].includes(view)) state.view = view;

    const filter = params.get("filter");
    if (filter && FILTERS.includes(filter)) state.filter = filter;

    const sort = params.get("sort");
    if (sort && SORTS.includes(sort)) state.sort = sort;

    const layout = params.get("layout");
    if (layout === "grid" || layout === "list") state.layout = layout;

    const query = params.get("q");
    if (query) state.query = query.slice(0, 120);

    const item = params.get("item");
    if (item) state.pendingItem = item;
  }

  function syncUrl() {
    window.clearTimeout(urlTimer);
    urlTimer = window.setTimeout(() => {
      try {
        const params = new URLSearchParams();
        if (state.view !== "library") params.set("view", state.view);
        if (state.filter !== "Todos") params.set("filter", state.filter);
        if (state.query) params.set("q", state.query);
        if (state.sort !== "default") params.set("sort", state.sort);
        if (state.layout !== "grid") params.set("layout", state.layout);
        if (state.currentId) params.set("item", state.currentId);

        const query = params.toString();
        const base = window.location.href.split("?")[0].split("#")[0];
        window.history.replaceState(null, "", query ? `${base}?${query}` : base);
      } catch {
        /* file:// or restricted history — the app still works without URL state. */
      }
    }, 120);
  }

  /* ------------------------------------------------------------------------
     Mobile drawer
     ------------------------------------------------------------------------ */

  let drawerTimer = 0;

  function openDrawer() {
    window.clearTimeout(drawerTimer);
    els.sidebar.classList.add("is-open");
    els.scrim.hidden = false;
    document.documentElement.classList.add("drawer-open");
    els.menuToggle.setAttribute("aria-expanded", "true");
    els.menuToggle.setAttribute("aria-label", "Fechar menu");
    window.requestAnimationFrame(() => els.scrim.classList.add("is-visible"));
  }

  function closeDrawer() {
    if (!els.sidebar.classList.contains("is-open")) return;
    window.clearTimeout(drawerTimer);
    els.sidebar.classList.remove("is-open");
    els.scrim.classList.remove("is-visible");
    document.documentElement.classList.remove("drawer-open");
    els.menuToggle.setAttribute("aria-expanded", "false");
    els.menuToggle.setAttribute("aria-label", "Abrir menu");
    drawerTimer = window.setTimeout(() => {
      if (!els.sidebar.classList.contains("is-open")) els.scrim.hidden = true;
    }, reduceMotion() ? 0 : 260);
  }

  /* ------------------------------------------------------------------------
     Filtering, sorting and grid rendering
     ------------------------------------------------------------------------ */

  const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

  function orderMap() {
    const map = new Map();
    allItems().forEach((item, index) => map.set(item.id, index));
    return map;
  }

  function matchesItem(item) {
    if (state.filter === "Favoritos" && !favorites.has(item.id)) return false;
    if (state.filter === "Meus itens" && !isCustom(item.id)) return false;
    if (
      state.filter !== "Todos" &&
      state.filter !== "Favoritos" &&
      state.filter !== "Meus itens" &&
      item.category !== state.filter
    ) {
      return false;
    }

    if (!state.query) return true;
    const haystack = searchIndex.get(item.id) || "";
    return norm(state.query)
      .split(/\s+/)
      .filter(Boolean)
      .every((token) => haystack.includes(token));
  }

  function sortedMatches() {
    const list = visibleItems().filter(matchesItem);
    if (state.sort === "az") {
      list.sort((a, b) => collator.compare(a.title, b.title));
    } else if (state.sort === "new") {
      const order = orderMap();
      list.sort((a, b) => {
        const aDate = a.updatedAt || a.createdAt || 0;
        const bDate = b.updatedAt || b.createdAt || 0;
        return bDate - aDate || (order.get(b.id) || 0) - (order.get(a.id) || 0);
      });
    } else {
      const order = orderMap();
      list.sort((a, b) => (order.get(a.id) || 0) - (order.get(b.id) || 0));
    }
    return list;
  }

  function cardSignature(item) {
    return [
      item.title,
      item.category,
      item.description,
      item.tags.join(","),
      item.kind,
      item.content.length,
      item.preview.length,
      item.url,
      item.asset,
      item.updatedAt || 0,
    ].join("|");
  }

  function previewFallback(item) {
    const meta = CATEGORY_META[item.category] || { icon: "file", fallback: item.category };
    return `<div class="preview-fallback">
      <span class="preview-glyph">${icon(meta.icon)}</span>
      <span class="preview-label">${escapeHtml(meta.fallback)}</span>
    </div>`;
  }

  function isFullDocument(html) {
    const start = String(html || "").trimStart().slice(0, 120).toLowerCase();
    return start.startsWith("<!doctype") || start.startsWith("<html");
  }

  function buildPreviewDoc(item) {
    const content = (item.content || "").trim();
    const preview = (item.preview || "").trim();

    if (item.kind === "demo") {
      if (isFullDocument(content)) return content;
      if (content) {
        return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}*,*::before,*::after{box-sizing:border-box}</style></head><body>${content}</body></html>`;
      }
      return preview;
    }

    if (isFullDocument(content)) return content;

    const shell = (body) =>
      `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0;min-height:100%}body{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}img{max-width:100%}a{color:inherit}</style></head><body>${body}</body></html>`;

    if (preview) {
      let base = "";
      if (content) {
        base = content.includes("<style") || content.includes("<link") ? content : `<style>${content}</style>`;
      }
      return shell(`${base}${preview}`);
    }

    if (!content) return shell("");
    if (content.includes("<style") || content.includes("<link") || content.startsWith("<")) {
      return shell(content);
    }
    return shell(`<style>${content}</style>`);
  }

  function mountCardIframe(card) {
    if (!card || card.hidden) return;
    const item = findItem(card.dataset.id);
    if (!item) return;
    const media = $(".preview-media", card);
    if (!media || media.dataset.mounted === "true") return;

    media.dataset.mounted = "true";
    const iframe = document.createElement("iframe");
    iframe.title = `Prévia de ${item.title}`;
    iframe.loading = "lazy";
    iframe.tabIndex = -1;
    iframe.setAttribute("aria-hidden", "true");
    iframe.setAttribute("referrerpolicy", "no-referrer");
    iframe.setAttribute("sandbox", item.kind === "demo" ? "allow-scripts allow-popups" : "");
    iframe.srcdoc = buildPreviewDoc(item);
    media.append(iframe);
  }

  function mountVisiblePreviews() {
    for (const card of cardCache.values()) {
      if (card.hidden || !card.isConnected) continue;
      const media = $(".preview-media", card);
      if (!media || media.dataset.lazy !== "true" || media.dataset.mounted === "true") continue;
      const rect = card.getBoundingClientRect();
      if (rect.bottom >= -240 && rect.top <= window.innerHeight + 240) {
        mountCardIframe(card);
      }
    }
  }

  function setupPreviewObserver() {
    if (!("IntersectionObserver" in window)) return;
    previewObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) mountCardIframe(entry.target);
        }
      },
      { rootMargin: "260px 0px", threshold: 0.01 }
    );
  }

  function createCard(item) {
    const article = document.createElement("article");
    article.className = "tile";
    article.dataset.cat = item.category;
    article.dataset.id = item.id;
    article.dataset.sig = cardSignature(item);

    const tags = item.tags.slice(0, 3);
    const extraTags = Math.max(0, item.tags.length - tags.length);
    const tagMarkup = tags.length
      ? `<div class="tile-tags">${tags
          .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
          .join("")}${
          extraTags ? `<span class="tag">+${extraTags}</span>` : ""
        }</div>`
      : "";

    const index = item.id.startsWith("v") ? item.id.toUpperCase() : "MEU";

    article.innerHTML = `
      <div class="tile-preview">
        <div class="preview-media">${previewFallback(item)}</div>
        <span class="preview-badge${item.kind === "demo" ? " is-live" : ""}">${escapeHtml(
          badgeLabel(item)
        )}</span>
        <button class="fav-btn" type="button" data-fav="${escapeHtml(item.id)}" aria-label="Favoritar ${escapeHtml(
          item.title
        )}" aria-pressed="false">${icon("heart")}</button>
        <span class="preview-index" aria-hidden="true">${escapeHtml(index)}</span>
      </div>
      <div class="tile-body">
        <div class="tile-meta">
          <span class="tile-cat">${escapeHtml(item.category)}</span>
          <span class="tile-source">${escapeHtml(sourceLabel(item))}</span>
        </div>
        <h3 class="tile-title"><button type="button" data-open="${escapeHtml(item.id)}">${escapeHtml(
          item.title
        )}</button></h3>
        <p class="tile-desc">${escapeHtml(item.description || CATEGORY_META[item.category]?.fallback || "")}</p>
        ${tagMarkup}
        <div class="tile-actions">
          <button class="btn btn-secondary btn-sm" type="button" data-open="${escapeHtml(
            item.id
          )}">Ver item</button>
          <button class="icon-btn tile-copy" type="button" data-copy="${escapeHtml(
            item.id
          )}" aria-label="Copiar conteúdo de ${escapeHtml(item.title)}" title="Copiar conteúdo">${icon(
      "copy"
    )}</button>
        </div>
      </div>`;

    const media = $(".preview-media", article);
    if (item.kind === "asset") {
      const src = assetSource(item);
      if (src) {
        const image = document.createElement("img");
        image.src = src;
        image.alt = item.title;
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => image.remove());
        media.append(image);
      }
    } else if (item.kind === "demo" || item.kind === "html") {
      media.dataset.lazy = "true";
      previewObserver?.observe(article);
    }

    return article;
  }

  function syncCardFavorite(card, item) {
    const button = $("[data-fav]", card);
    if (!button) return;
    const active = favorites.has(item.id);
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", `${active ? "Remover" : "Adicionar"} ${item.title} ${
      active ? "dos" : "aos"
    } favoritos`);
    button.title = active ? "Remover dos favoritos" : "Adicionar aos favoritos";
  }

  let refreshFrame = 0;

  function scheduleRefresh() {
    if (refreshFrame) return;
    refreshFrame = window.requestAnimationFrame(() => {
      refreshFrame = 0;
      refreshGrid();
    });
  }

  function refreshGrid() {
    const matches = sortedMatches();
    const matchIds = new Set(matches.map((item) => item.id));

    for (const [id, card] of Array.from(cardCache.entries())) {
      if (!findItem(id)) {
        card.remove();
        cardCache.delete(id);
        continue;
      }
      if (!matchIds.has(id)) card.hidden = true;
    }

    matches.forEach((item, index) => {
      const signature = cardSignature(item);
      let card = cardCache.get(item.id);

      if (!card || card.dataset.sig !== signature) {
        const next = createCard(item);
        if (card?.isConnected) card.replaceWith(next);
        cardCache.set(item.id, next);
        card = next;
      }

      card.hidden = index >= state.limit;
      card.style.order = String(index);
      if (!card.isConnected) els.grid.append(card);
      syncCardFavorite(card, item);
    });

    els.grid.hidden = matches.length === 0;
    els.count.textContent = plural(matches.length, "recurso", "recursos");
    els.empty.hidden = matches.length > 0;

    if (matches.length === 0) renderEmptyState();
    else if (els.empty.childElementCount) els.empty.replaceChildren();

    els.loadMore.hidden = matches.length <= state.limit;
    els.loadMore.textContent = `Mostrar mais · ${plural(
      Math.max(0, matches.length - state.limit),
      "restante",
      "restantes"
    )}`;

    renderRestoreBar();
    renderCounts();
    if (els.hero) els.hero.hidden = state.query !== "" || state.filter !== "Todos";
    window.requestAnimationFrame(mountVisiblePreviews);
  }

  function renderEmptyState() {
    let title = "Nada por aqui ainda";
    let message = "Ajuste os filtros ou limpe a busca para ver outros recursos do acervo.";
    let iconName = "search";

    if (state.query) {
      title = "Nenhum recurso encontrado";
      message = `Não encontramos nada para “${state.query}”. Tente outra palavra, categoria ou limpe a busca.`;
    } else if (state.filter === "Favoritos") {
      title = "Sua seleção está vazia";
      message = "Toque no coração de qualquer item para guardar as referências que você quer usar depois.";
      iconName = "heart";
    } else if (state.filter === "Meus itens") {
      title = "Você ainda não criou itens";
      message = "Salve prompts, gere fundos vetoriais ou cadastre uma referência própria para começar sua coleção.";
      iconName = "folder";
    } else if (state.filter !== "Todos") {
      title = `Nenhum item em ${state.filter}`;
      message = "Esta categoria está vazia no momento. Crie um item novo ou explore o restante do acervo.";
      iconName = "layers";
    }

    const action = state.filter === "Meus itens" || state.filter === "Todos"
      ? `<button class="btn btn-primary" type="button" data-empty="add">${icon("plus")}<span>Criar item</span></button>
         <button class="btn btn-secondary" type="button" data-empty="reset">Ver todo o acervo</button>`
      : `<button class="btn btn-primary" type="button" data-empty="reset">Limpar filtros</button>
         <button class="btn btn-secondary" type="button" data-empty="add">${icon("plus")}<span>Novo item</span></button>`;

    els.empty.innerHTML = `
      <span class="empty-icon" aria-hidden="true">${icon(iconName)}</span>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
      <div class="empty-actions">${action}</div>`;
  }

  function renderRestoreBar() {
    els.restoreSlot.replaceChildren();
    if (hidden.size === 0) return;

    const bar = document.createElement("div");
    bar.className = "restore-bar";
    bar.innerHTML = `<div><strong>${plural(
      hidden.size,
      "item oculto",
      "itens ocultos"
    )}</strong><span>Itens públicos que você retirou da sua visualização.</span></div>`;
    const button = makeButton("Restaurar todos", "btn btn-secondary btn-sm", restoreAllHidden, "rotate");
    bar.append(button);
    els.restoreSlot.append(bar);
  }

  /* ------------------------------------------------------------------------
     Dialogs
     ------------------------------------------------------------------------ */

  const dialogTimers = new Map();
  const dialogFocus = new Map();

  function anyDialogOpen() {
    return Boolean(document.querySelector("dialog[open]"));
  }

  function openDialog(dialog) {
    if (!dialog) return;
    const timer = dialogTimers.get(dialog);
    if (timer) {
      window.clearTimeout(timer);
      dialogTimers.delete(dialog);
    }
    dialog.removeAttribute("data-closing");

    if (!dialog.open) {
      dialogFocus.set(dialog, document.activeElement);
      dialog.showModal();
    }
    document.documentElement.classList.add("has-modal");
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open || dialog.dataset.closing === "true") return;
    dialog.dataset.closing = "true";

    const finish = () => {
      dialogTimers.delete(dialog);
      if (dialog.open) dialog.close();
      dialog.removeAttribute("data-closing");
      if (!anyDialogOpen()) document.documentElement.classList.remove("has-modal");
      const previous = dialogFocus.get(dialog);
      dialogFocus.delete(dialog);
      if (previous && previous.isConnected && typeof previous.focus === "function") {
        previous.focus({ preventScroll: true });
      }
    };

    if (reduceMotion()) {
      finish();
      return;
    }

    const timer = window.setTimeout(finish, 175);
    dialogTimers.set(dialog, timer);
  }

  function forceCloseDialog(dialog) {
    if (!dialog) return;
    const timer = dialogTimers.get(dialog);
    if (timer) window.clearTimeout(timer);
    dialogTimers.delete(dialog);
    if (dialog.open) dialog.close();
    dialog.removeAttribute("data-closing");
    if (!anyDialogOpen()) document.documentElement.classList.remove("has-modal");
  }

  function wireDialog(dialog, onClose) {
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog(dialog);
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });

    dialog.addEventListener("close", () => {
      if (!anyDialogOpen()) document.documentElement.classList.remove("has-modal");
      if (typeof onClose === "function") onClose();
    });
  }

  /* ------------------------------------------------------------------------
     Detail dialog
     ------------------------------------------------------------------------ */

  function detailMetaMarkup(item) {
    const pills = [item.category, KIND_LABEL[item.kind] || item.kind];
    if (item.url) pills.push(domainOf(item.url));
    if (item.updatedAt || item.createdAt) {
      pills.push(`Atualizado ${formatDate(item.updatedAt || item.createdAt)}`);
    }

    return `<div class="detail-meta">${pills
      .map((pill) => `<span class="meta-pill">${escapeHtml(pill)}</span>`)
      .join("")}</div>`;
  }

  function detailTagsMarkup(item) {
    if (!item.tags.length) return "";
    return `<div class="detail-tags">${item.tags
      .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join("")}</div>`;
  }

  function detailPreviewMarkup(item) {
    if (item.kind === "asset") {
      const src = assetSource(item);
      if (!src) return "";
      return `<div class="detail-preview"><img src="${escapeHtml(
        src
      )}" alt="${escapeHtml(item.title)}" decoding="async"></div>`;
    }

    if (item.kind === "demo" || item.kind === "html") {
      return `<div class="detail-preview"><iframe title="Prévia de ${escapeHtml(
        item.title
      )}" loading="eager" sandbox="${
        item.kind === "demo" ? "allow-scripts allow-popups" : ""
      }" referrerpolicy="no-referrer"></iframe></div>`;
    }

    return "";
  }

  function detailActionsMarkup(item) {
    const custom = isCustom(item.id);
    const favorite = favorites.has(item.id);

    return `<div class="detail-actions">
      <button class="btn btn-primary" type="button" data-detail-copy>${icon("copy")}<span>Copiar conteúdo</span></button>
      ${
        item.url
          ? `<a class="btn btn-secondary" href="${escapeHtml(
              item.url
            )}" target="_blank" rel="noopener noreferrer">${icon("external")}<span>Abrir referência</span></a>`
          : ""
      }
      <button class="btn btn-secondary" type="button" data-detail-fav aria-pressed="${favorite}">${icon(
      "heart"
    )}<span>${favorite ? "Nos favoritos" : "Favoritar"}</span></button>
      ${
        custom
          ? `<button class="btn btn-secondary" type="button" data-detail-edit>${icon(
              "pencil"
            )}<span>Editar</span></button>
             <button class="btn btn-danger" type="button" data-detail-delete>${icon(
               "trash"
             )}<span>Excluir</span></button>`
          : `<button class="btn btn-ghost" type="button" data-detail-hide>${icon(
              "eye-off"
            )}<span>Ocultar</span></button>`
      }
    </div>`;
  }

  function renderDetail(item) {
    const codeLabel =
      item.kind === "asset"
        ? "SVG / asset"
        : item.kind === "demo"
          ? "HTML interativo"
          : item.kind === "html"
            ? "HTML + CSS"
            : "Conteúdo copiável";

    const source = item.source || "Acervo original";
    const date = item.updatedAt || item.createdAt ? formatDate(item.updatedAt || item.createdAt) : "Acervo base";
    const hasCode = Boolean(item.content);

    els.detailBody.dataset.id = item.id;
    els.detailBody.style.setProperty("--cat", `var(${catVar(item.category)})`);

    els.detailBody.innerHTML = `
      <header class="detail-head">
        <div class="detail-heading">
          <div class="detail-eyebrow">
            <span class="cat-dot" aria-hidden="true"></span>
            <span>${escapeHtml(item.category)}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(KIND_LABEL[item.kind] || item.kind)}</span>
          </div>
          <h2 class="detail-title" id="detail-title">${escapeHtml(item.title)}</h2>
        </div>
        <button class="icon-btn" type="button" data-close="detail-dialog" aria-label="Fechar detalhes">
          ${icon("x")}
        </button>
      </header>
      <div class="detail-scroll">
        ${
          item.description
            ? `<p class="detail-desc">${escapeHtml(item.description)}</p>`
            : ""
        }
        ${detailMetaMarkup(item)}
        ${detailTagsMarkup(item)}
        ${detailPreviewMarkup(item)}
        ${
          hasCode
            ? `<div class="code-block">
                <div class="code-block-head">
                  <span>${codeLabel}</span>
                  <button class="icon-btn" type="button" data-detail-copy aria-label="Copiar conteúdo" title="Copiar conteúdo">${icon(
                    "copy"
                  )}</button>
                </div>
                <pre tabindex="0">${escapeHtml(item.content)}</pre>
              </div>`
            : ""
        }
        ${detailActionsMarkup(item)}
        <div class="detail-footer">
          <span>${escapeHtml(source)}</span>
          <span>${escapeHtml(item.id.toUpperCase())} · ${escapeHtml(date)}</span>
        </div>
      </div>`;

    const frame = $(".detail-preview iframe", els.detailBody);
    if (frame) frame.srcdoc = buildPreviewDoc(item);
  }

  function syncDetailFavorite() {
    const button = $("[data-detail-fav]", els.detailBody);
    if (!button || !state.currentId) return;
    const active = favorites.has(state.currentId);
    button.setAttribute("aria-pressed", String(active));
    button.innerHTML = `${icon("heart")}<span>${active ? "Nos favoritos" : "Favoritar"}</span>`;
  }

  function openDetail(id) {
    const item = findItem(id);
    if (!item) {
      toast("Este item não está mais no acervo.", { variant: "error" });
      return;
    }

    state.currentId = item.id;
    renderDetail(item);
    openDialog(els.detailDialog);
    syncUrl();
  }

  function closeDetail() {
    const hadItem = Boolean(state.currentId);
    state.currentId = null;
    if (hadItem) syncUrl();
  }

  /* ------------------------------------------------------------------------
     Favorites, hiding and deletion
     ------------------------------------------------------------------------ */

  function toggleFavorite(id) {
    const item = findItem(id);
    if (!item) return;

    const wasFavorite = favorites.has(id);
    if (wasFavorite) favorites.delete(id);
    else favorites.add(id);
    persist();

    const card = cardCache.get(id);
    if (card) syncCardFavorite(card, item);
    if (state.currentId === id) syncDetailFavorite();
    renderCounts();

    if (state.filter === "Favoritos") scheduleRefresh();

    toast(
      wasFavorite
        ? `“${item.title}” saiu dos favoritos.`
        : `“${item.title}” salvo nos favoritos.`,
      { duration: 2300 }
    );
  }

  function hideItem(id) {
    const item = findItem(id);
    if (!item || isCustom(id)) return;

    hidden.add(id);
    persist();
    forceCloseDialog(els.detailDialog);
    state.currentId = null;
    syncUrl();
    scheduleRefresh();

    toast(`“${item.title}” foi ocultado do acervo.`, {
      actionLabel: "Desfazer",
      onAction: () => {
        hidden.delete(id);
        persist();
        scheduleRefresh();
        syncUrl();
      },
    });
  }

  function restoreAllHidden() {
    if (hidden.size === 0) return;
    const count = hidden.size;
    hidden.clear();
    persist();
    scheduleRefresh();
    toast(plural(count, "item restaurado", "itens restaurados") + " no acervo.");
  }

  function deleteCustomItem(id) {
    const index = custom.findIndex((item) => item.id === id);
    if (index === -1) return;

    const item = custom[index];
    const wasFavorite = favorites.has(id);
    custom.splice(index, 1);
    favorites.delete(id);
    hidden.delete(id);
    persist();
    buildSearchIndex();

    forceCloseDialog(els.detailDialog);
    state.currentId = null;
    syncUrl();
    scheduleRefresh();

    toast(`“${item.title}” foi excluído.`, {
      actionLabel: "Desfazer",
      onAction: () => {
        custom.splice(Math.min(index, custom.length), 0, item);
        if (wasFavorite) favorites.add(id);
        persist();
        buildSearchIndex();
        scheduleRefresh();
        syncUrl();
      },
    });
  }

  /* ------------------------------------------------------------------------
     Editor
     ------------------------------------------------------------------------ */

  const KIND_HINTS = {
    text: "Texto copiável: prompts, notas, CSS ou documentação. Sem preview.",
    demo: "HTML interativo: roda isolado em sandbox e pode conter scripts.",
    html: "HTML estático / visual: ideal para snippets, tipografia e paletas.",
    asset: "Asset: imagem por URL ou SVG inline no conteúdo copiável.",
  };

  function populateCategorySelect() {
    els.itemCategory.innerHTML = CATEGORIES.map(
      (category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
    ).join("");
  }

  function setKindUI() {
    const kind = els.itemKind.value;
    els.kindHint.textContent = KIND_HINTS[kind] || "";
    els.previewField.hidden = !(kind === "html" || kind === "demo");
  }

  function updateEditorCounters() {
    const description = els.itemDescription.value.length;
    const content = els.itemContent.value.length;
    els.descCount.textContent = `${nf.format(description)}/500`;
    els.contentCount.textContent = `${nf.format(content)} caracteres`;
  }

  function showFormError(message, field) {
    els.formError.textContent = message;
    els.formError.hidden = false;
    if (field) {
      field.focus();
      field.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
    }
  }

  function clearFormError() {
    els.formError.hidden = true;
    els.formError.textContent = "";
  }

  function fillEditor(item) {
    els.itemForm.reset();
    state.editingId = item?.id || null;
    state.editingAsset = item?.asset || "";

    els.editorTitle.textContent = item ? "Editar item" : "Novo item";
    els.editorEyebrow.textContent = item ? "Editar · coleção pessoal" : "Coleção pessoal";
    els.editorSubmit.textContent = item ? "Salvar alterações" : "Salvar item";

    els.itemCategory.value = item?.category || "Prompts";
    els.itemKind.value = item?.kind || "text";

    if (item) {
      els.itemTitle.value = item.title;
      els.itemDescription.value = item.description;
      els.itemTags.value = item.tags.join(", ");
      els.itemUrl.value = item.url;
      els.itemContent.value = item.content;
      els.itemPreview.value = item.preview;
    }

    setKindUI();
    updateEditorCounters();
    clearFormError();
  }

  function openEditor(item = null) {
    if (item && !isCustom(item.id)) {
      toast("Itens do acervo base não podem ser editados. Duplique o conteúdo em um item novo.", {
        variant: "error",
      });
      return;
    }

    if (els.detailDialog.open) {
      forceCloseDialog(els.detailDialog);
      state.currentId = null;
      syncUrl();
    }

    fillEditor(item);
    openDialog(els.editorDialog);
    window.requestAnimationFrame(() => els.itemTitle.focus({ preventScroll: true }));
  }

  function handleEditorSubmit(event) {
    event.preventDefault();
    clearFormError();

    const title = els.itemTitle.value.trim();
    const category = els.itemCategory.value;
    const kind = els.itemKind.value;
    const description = els.itemDescription.value.trim();
    const url = els.itemUrl.value.trim();
    const content = els.itemContent.value;
    const preview = els.itemPreview.value;
    const tags = Array.from(
      new Set(
        els.itemTags.value
          .split(/[,;]/)
          .map((tag) => tag.trim())
          .filter(Boolean)
      )
    ).slice(0, 20);

    if (!title) {
      showFormError("Dê um título ao item.", els.itemTitle);
      return;
    }
    if (!CATEGORIES.includes(category)) {
      showFormError("Escolha uma categoria válida.", els.itemCategory);
      return;
    }
    if (content.length > MAX_CONTENT || preview.length > MAX_CONTENT) {
      showFormError("O conteúdo é grande demais para o armazenamento local.", els.itemContent);
      return;
    }
    if (kind === "text" && !content.trim() && !url) {
      showFormError("Adicione o conteúdo copiável ou um link de referência.", els.itemContent);
      return;
    }
    if (kind !== "text" && !content.trim() && !preview.trim() && !url && !state.editingAsset) {
      showFormError("Adicione conteúdo, preview ou um link para este tipo de item.", els.itemContent);
      return;
    }
    if (url) {
      const valid = safeUrl(url);
      if (!valid) {
        showFormError("Use um link http:// ou https:// válido.", els.itemUrl);
        return;
      }
    }

    const payload = {
      title,
      category,
      description,
      tags,
      url,
      content,
      preview: kind === "html" || kind === "demo" ? preview : "",
      kind,
      asset: state.editingAsset || "",
    };

    let saved = null;

    if (state.editingId) {
      const index = custom.findIndex((entry) => entry.id === state.editingId);
      if (index === -1) {
        showFormError("Este item não existe mais. Feche o editor e tente novamente.");
        return;
      }
      const previous = custom[index];
      saved = normalizeItem({
        ...previous,
        ...payload,
        id: previous.id,
        source: previous.source || "Meu acervo",
        createdAt: previous.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
      if (saved) custom[index] = saved;
    } else {
      saved = normalizeItem({
        ...payload,
        id: uid(),
        source: "Meu acervo",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      if (saved) custom.unshift(saved);
    }

    if (!saved) {
      showFormError("Não foi possível salvar este item. Revise os campos.");
      return;
    }

    state.editingId = null;
    state.editingAsset = "";
    persist();
    buildSearchIndex();
    closeDialog(els.editorDialog);
    scheduleRefresh();

    toast(`“${saved.title}” foi salvo no seu acervo.`, {
      actionLabel: "Ver item",
      onAction: () => openDetail(saved.id),
    });
  }

  /* ------------------------------------------------------------------------
     Import and export
     ------------------------------------------------------------------------ */

  function exportBackup() {
    const payload = {
      app: "vault",
      version: 2,
      exportedAt: new Date().toISOString(),
      custom,
      favorites: Array.from(favorites),
      hidden: Array.from(hidden),
      prefs: { layout: state.layout, sort: state.sort },
    };

    downloadFile(
      `vault-backup-${dateStamp()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
    toast("Backup dos seus dados exportado.");
  }

  function exportCatalog() {
    const items = visibleItems().map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      description: item.description,
      content: item.content,
      url: item.url,
      tags: item.tags,
      preview: item.preview,
      source: item.source,
      kind: item.kind,
      asset: item.asset,
    }));

    const js = `/* Vault catalog — gerado pelo app em ${dateStamp()}. Substitua assets/js/catalog.js no repositório. */\nwindow.VAULT_CATALOG = ${JSON.stringify(
      items,
      null,
      2
    )};\n`;

    downloadFile("catalog.js", js, "text/javascript;charset=utf-8");
    toast(
      `${plural(items.length, "recurso", "recursos")} exportados em catalog.js. Substitua o arquivo no repositório.`,
      { duration: 6200 }
    );
  }

  function parseImport(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) throw new Error("Arquivo vazio.");

    let data = null;
    try {
      data = JSON.parse(trimmed);
    } catch {
      const startArray = trimmed.indexOf("[");
      const endArray = trimmed.lastIndexOf("]");
      const startObject = trimmed.indexOf("{");
      const endObject = trimmed.lastIndexOf("}");

      let candidate = "";
      if (startArray !== -1 && endArray > startArray) {
        candidate = trimmed.slice(startArray, endArray + 1);
      } else if (startObject !== -1 && endObject > startObject) {
        candidate = trimmed.slice(startObject, endObject + 1);
      }

      if (!candidate) throw new Error("JSON não encontrado.");
      data = JSON.parse(candidate);
    }

    if (Array.isArray(data)) {
      return { items: data, favorites: [], hidden: [], prefs: null };
    }

    if (data && typeof data === "object") {
      if (Array.isArray(data.VAULT_CATALOG)) {
        return { items: data.VAULT_CATALOG, favorites: [], hidden: [], prefs: null };
      }
      if (Array.isArray(data.custom) || Array.isArray(data.favorites) || Array.isArray(data.hidden)) {
        return {
          items: Array.isArray(data.custom) ? data.custom : [],
          favorites: Array.isArray(data.favorites) ? data.favorites : [],
          hidden: Array.isArray(data.hidden) ? data.hidden : [],
          prefs: data.prefs && typeof data.prefs === "object" ? data.prefs : null,
        };
      }
      if (Array.isArray(data.items)) {
        return {
          items: data.items,
          favorites: Array.isArray(data.favorites) ? data.favorites : [],
          hidden: Array.isArray(data.hidden) ? data.hidden : [],
          prefs: data.prefs && typeof data.prefs === "object" ? data.prefs : null,
        };
      }
    }

    throw new Error("Formato não reconhecido.");
  }

  function mergeImport(result) {
    const baseIds = new Set(baseItems.map((item) => item.id));
    let added = 0;
    let replaced = 0;

    for (const raw of result.items) {
      const item = normalizeItem(raw);
      if (!item) continue;

      const existingIndex = custom.findIndex((entry) => entry.id === item.id);
      if (existingIndex !== -1) {
        custom[existingIndex] = item;
        replaced += 1;
        continue;
      }

      if (baseIds.has(item.id) || findItem(item.id)) {
        item.id = uid();
      }

      custom.push(item);
      added += 1;
    }

    for (const id of result.favorites) {
      if (typeof id === "string" && findItem(id)) favorites.add(id);
    }

    for (const id of result.hidden) {
      if (typeof id === "string" && baseItems.some((item) => item.id === id)) hidden.add(id);
    }

    if (result.prefs) {
      if (result.prefs.layout === "grid" || result.prefs.layout === "list") {
        state.layout = result.prefs.layout;
      }
      if (SORTS.includes(result.prefs.sort)) state.sort = result.prefs.sort;
    }

    const total = added + replaced;
    const touched = total > 0 || result.favorites.length || result.hidden.length || Boolean(result.prefs);
    if (touched) {
      persist();
      buildSearchIndex();
      cleanupSets();
      syncControls();
      renderPageHead();
      scheduleRefresh();
      syncUrl();
    }

    return { added, replaced, total };
  }

  function readFileText(file) {
    if (typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Falha ao ler o arquivo."));
      reader.readAsText(file);
    });
  }

  async function handleImportFile(file) {
    if (!file) return;

    if (file.size > MAX_FILE) {
      toast("O arquivo passa de 20 MB. Reduza o conteúdo e tente novamente.", { variant: "error" });
      return;
    }

    try {
      const text = await readFileText(file);
      const parsed = parseImport(text);
      const { added, replaced, total } = mergeImport(parsed);
      const detail = replaced && !added ? `${plural(replaced, "item atualizado", "itens atualizados")}` : plural(total, "item importado", "itens importados");
      toast(`${detail} a partir de ${file.name}.`, { duration: 4600 });
    } catch (error) {
      toast("Arquivo inválido. Use um catalog.js ou um backup JSON do Vault.", { variant: "error" });
    } finally {
      els.importFile.value = "";
    }
  }

  /* ------------------------------------------------------------------------
     Creative generator
     ------------------------------------------------------------------------ */

  const genForm = $("#generator-form");
  const genProject = $("#gen-project");
  const genType = $("#gen-type");
  const genStyle = $("#gen-style");
  const genPalette = $("#gen-palette");
  const genMotion = $("#gen-motion");
  const palettePreview = $("#palette-preview");
  const generatedPrompt = $("#generated-prompt");

  let palettes = [];

  function buildPalettes() {
    palettes = baseItems
      .filter((item) => item.category === "Paletas")
      .map((item) => {
        const colors = Array.from(
          new Set((item.content.match(/#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/gi) || []).map((hex) => hex.toUpperCase()))
        ).slice(0, 8);
        return { title: item.title, colors, description: item.description };
      })
      .filter((palette) => palette.colors.length >= 3);

    if (palettes.length === 0) {
      palettes = [
        {
          title: "Vault lime",
          colors: ["#0C0F0D", "#171C18", "#F2F6EE", "#C7FA8B", "#9AA79C"],
          description: "Escuro editorial com acento lime.",
        },
      ];
    }

    genPalette.innerHTML = palettes
      .map(
        (palette) =>
          `<option value="${escapeHtml(palette.title)}">${escapeHtml(palette.title)}</option>`
      )
      .join("");

    updatePalettePreview();
  }

  function activePalette() {
    return palettes.find((palette) => palette.title === genPalette.value) || palettes[0];
  }

  function updatePalettePreview() {
    const palette = activePalette();
    palettePreview.replaceChildren();
    if (!palette) return;

    for (const color of palette.colors) {
      const swatch = document.createElement("span");
      swatch.className = "palette-swatch";
      swatch.style.background = color;
      swatch.title = color;
      palettePreview.append(swatch);
    }
  }

  function generatePrompt() {
    const palette = activePalette();
    const project = genProject.value.trim() || "um projeto criativo ainda sem nome";
    const type = genType.value;
    const style = genStyle.value;
    const motion = genMotion.value;

    generatedPrompt.value = `Você é diretor(a) de arte e engenheiro(a) de front-end sênior. Responda em português do Brasil.

PROJETO
${project}

OBJETIVO
${type}

ESTÉTICA
${style}

PALETA
${palette.title}: ${palette.colors.join(" · ")}
Use os tokens como ponto de partida, ajuste contraste para AA e documente cada decisão.

MOVIMENTO
${motion}

DIREÇÃO
- Comece por hierarquia, grid, respiro e tipografia antes de qualquer efeito.
- Use no máximo dois pesos tipográficos e uma escala clara de tamanhos.
- Defina estados de hover, focus, pressed, disabled, loading e erro.
- Prefira animações específicas, com duração entre 150 e 350 ms e easing consistente.
- Garanta leitura em 360 px, 768 px, 1024 px e telas grandes.
- Entregue conteúdo realista, não lorem ipsum.

ENTREGA
1. Conceito em três frases, com a ideia central e o que evitar.
2. Estrutura da página ou peça, seção por seção.
3. Código HTML, CSS e JavaScript funcional, sem dependências desnecessárias.
4. Checklist de acessibilidade, responsividade e performance.
5. Lista de referências e licenças usadas.

RESTRIÇÕES
- Originalidade: não copie marcas, interfaces ou portfólios existentes.
- Sem imagens externas que você não possa licenciar.
- Sem excesso de gradientes, glassmorphism ou animação decorativa.
- Explique trade-offs em vez de inventar resultados.

CRITÉRIOS DE ACEITE
- Contraste mínimo AA, foco visível e navegação por teclado.
- Layout estável, sem overflow horizontal e com estados vazios previstos.
- Performance percebida boa em conexão móvel.
- Código legível, comentado apenas onde necessário.`;
  }

  function randomOption(select) {
    const options = Array.from(select.options);
    if (!options.length) return;
    select.selectedIndex = Math.floor(Math.random() * options.length);
  }

  function randomizeGenerator() {
    const projects = [
      "lançamento de uma marca autoral",
      "plataforma de cursos independentes",
      "estúdio de arquitetura minimalista",
      "app de finanças para criativos",
      "portfólio de fotografia editorial",
      "coleção cápsula de moda",
    ];
    genProject.value = projects[Math.floor(Math.random() * projects.length)];
    randomOption(genType);
    randomOption(genStyle);
    randomOption(genMotion);
    randomOption(genPalette);
    updatePalettePreview();
    generatePrompt();
  }

  function addCustomItem(payload) {
    const item = normalizeItem({
      ...payload,
      id: uid(),
      source: "Meu acervo",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    if (!item) return null;

    custom.unshift(item);
    persist();
    buildSearchIndex();
    scheduleRefresh();
    return item;
  }

  function saveGeneratedPrompt() {
    if (!generatedPrompt.value.trim()) generatePrompt();
    const project = genProject.value.trim();
    const title = project
      ? `Direção criativa — ${project}`.slice(0, 100)
      : `Direção criativa — ${genType.value}`.slice(0, 100);

    const item = addCustomItem({
      title,
      category: "Prompts",
      description: `${genType.value} · ${genStyle.value} · ${activePalette().title}`,
      content: generatedPrompt.value,
      url: "",
      tags: ["gerado", "direção criativa", "prompt"],
      preview: "",
      kind: "text",
      asset: "",
    });

    if (!item) {
      toast("Não foi possível salvar o prompt.", { variant: "error" });
      return;
    }

    toast(`“${item.title}” salvo no seu acervo.`, {
      actionLabel: "Abrir",
      onAction: () => openDetail(item.id),
    });
  }

  /* ------------------------------------------------------------------------
     Vector background factory
     ------------------------------------------------------------------------ */

  const assetStyle = $("#asset-style");
  const assetRatio = $("#asset-ratio");
  const assetBg = $("#asset-bg");
  const assetAccent = $("#asset-accent");
  const assetDensity = $("#asset-density");
  const assetSeed = $("#asset-seed");
  const assetImg = $("#asset-img");
  const assetBgHex = $("#asset-bg-hex");
  const assetAccentHex = $("#asset-accent-hex");
  const assetDensityValue = $("#asset-density-value");

  let currentSvg = "";
  let currentVectorMeta = null;

  function safeHex(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(value || "")) ? String(value).toLowerCase() : fallback;
  }

  function mulberry32(seed) {
    let state = seed >>> 0;
    return function random() {
      state += 0x6d2b79f5;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildVectorSvg({ style, width, height, bg, accent, density, seed }) {
    const random = mulberry32(seed);
    const rnd = (min, max) => min + (max - min) * random();
    const min = Math.min(width, height);
    const cx = width / 2;
    const cy = height / 2;
    const count = Math.max(4, Math.min(32, Math.round(density)));
    const f = (value) => Number(value.toFixed(1));

    const glow = `<defs>
      <radialGradient id="vaultGlow" cx="26%" cy="16%" r="86%">
        <stop offset="0" stop-color="${accent}" stop-opacity="0.2"/>
        <stop offset="0.55" stop-color="${accent}" stop-opacity="0.05"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#vaultGlow)"/>`;

    let art = "";

    if (style === "Ondas") {
      const step = Math.max(20, width / 32);
      const waves = [];
      for (let i = 0; i < count; i += 1) {
        const y0 = height * ((i + 0.7) / (count + 0.4));
        const amplitude = height * rnd(0.015, 0.07);
        const frequency = rnd(1.1, 2.6);
        const phase = rnd(0, Math.PI * 2);
        let d = `M 0 ${f(y0)}`;
        for (let x = step; x <= width + step; x += step) {
          const envelope = Math.sin(Math.PI * Math.min(1, x / width));
          const y = y0 + Math.sin((x / width) * Math.PI * 2 * frequency + phase) * amplitude * envelope;
          d += ` L ${f(x)} ${f(y)}`;
        }
        waves.push(
          `<path d="${d}" stroke-opacity="${rnd(0.08, 0.34).toFixed(2)}" stroke-width="${rnd(
            0.7,
            1.8
          ).toFixed(1)}"/>`
        );
      }
      art = `<g fill="none" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round">${waves.join(
        ""
      )}</g>`;
    } else if (style === "Geometria modular") {
      const cols = Math.max(3, Math.round(Math.sqrt(count * (width / height))));
      const rows = Math.max(2, Math.ceil(count / cols));
      const cellW = width / cols;
      const cellH = height / rows;
      const shapes = [];

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          if (random() < 0.18) continue;
          const x = col * cellW + cellW / 2;
          const y = row * cellH + cellH / 2;
          const size = Math.min(cellW, cellH) * rnd(0.18, 0.68);
          const kind = random();
          const strokeOpacity = rnd(0.12, 0.42).toFixed(2);
          const fillOpacity = rnd(0.025, 0.12).toFixed(2);

          if (kind < 0.36) {
            shapes.push(
              `<rect x="${f(x - size / 2)}" y="${f(y - size / 2)}" width="${f(size)}" height="${f(
                size
              )}" rx="${f(size * 0.18)}" fill="${accent}" fill-opacity="${fillOpacity}" stroke-opacity="${strokeOpacity}"/>`
            );
          } else if (kind < 0.72) {
            shapes.push(
              `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size / 2)}" fill="${accent}" fill-opacity="${fillOpacity}" stroke-opacity="${strokeOpacity}"/>`
            );
          } else {
            const angle = rnd(0, Math.PI);
            shapes.push(
              `<line x1="${f(x - Math.cos(angle) * size)}" y1="${f(
                y - Math.sin(angle) * size
              )}" x2="${f(x + Math.cos(angle) * size)}" y2="${f(
                y + Math.sin(angle) * size
              )}" stroke-opacity="${strokeOpacity}"/>`
            );
          }
        }
      }

      art = `<g stroke="${accent}" stroke-width="${rnd(0.7, 1.4).toFixed(1)}">${shapes.join("")}</g>`;
    } else if (style === "Constelação") {
      const points = [];
      const total = Math.round(count * 2.4);
      for (let i = 0; i < total; i += 1) {
        points.push({
          x: rnd(width * 0.08, width * 0.92),
          y: rnd(height * 0.1, height * 0.9),
          r: rnd(0.9, 3.1),
        });
      }

      const lines = [];
      const stars = [];
      for (let i = 0; i < points.length; i += 1) {
        const point = points[i];
        let links = 0;
        for (let j = i + 1; j < points.length && links < 2; j += 1) {
          const other = points[j];
          const distance = Math.hypot(point.x - other.x, point.y - other.y);
          if (distance < min * 0.24) {
            lines.push(
              `<line x1="${f(point.x)}" y1="${f(point.y)}" x2="${f(other.x)}" y2="${f(
                other.y
              )}" stroke-opacity="${rnd(0.06, 0.2).toFixed(2)}" stroke-width="${rnd(
                0.5,
                1
              ).toFixed(1)}"/>`
            );
            links += 1;
          }
        }
        stars.push(
          `<circle cx="${f(point.x)}" cy="${f(point.y)}" r="${f(point.r)}" fill="${accent}" fill-opacity="${rnd(
            0.35,
            0.9
          ).toFixed(2)}"/>`
        );
        if (random() < 0.24) {
          stars.push(
            `<circle cx="${f(point.x)}" cy="${f(point.y)}" r="${f(
              point.r * 2.8
            )}" fill="none" stroke-opacity="${rnd(0.08, 0.2).toFixed(2)}"/>`
          );
        }
      }

      art = `<g stroke="${accent}">${lines.join("")}${stars.join("")}</g>`;
    } else if (style === "Topografia") {
      const rings = [];
      for (let i = 0; i < count; i += 1) {
        const base = min * (0.07 + (i / count) * 0.46);
        const phase = rnd(0, Math.PI * 2);
        const phase2 = rnd(0, Math.PI * 2);
        const points = [];
        for (let angle = 0; angle < 360; angle += 6) {
          const radians = (angle * Math.PI) / 180;
          const wobble =
            1 + 0.09 * Math.sin(radians * 3 + phase) + 0.05 * Math.sin(radians * 5 + phase2);
          points.push(
            `${f(cx + Math.cos(radians) * base * 1.42 * wobble)},${f(
              cy + Math.sin(radians) * base * wobble
            )}`
          );
        }
        rings.push(
          `<polygon points="${points.join(
            " "
          )}" fill="none" stroke-opacity="${rnd(0.1, 0.42).toFixed(2)}" stroke-width="${rnd(
            0.6,
            1.5
          ).toFixed(1)}"/>`
        );
      }
      art = `<g stroke="${accent}" stroke-linejoin="round">${rings.join("")}</g>`;
    } else {
      const rings = [];
      for (let i = 0; i < count; i += 1) {
        const angle = (360 / count) * i + rnd(-7, 7);
        const rx = min * rnd(0.26, 0.56);
        const ry = rx * rnd(0.16, 0.38);
        rings.push(
          `<ellipse rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(
            angle
          )})" stroke-opacity="${rnd(0.08, 0.38).toFixed(2)}" stroke-width="${rnd(
            0.6,
            1.6
          ).toFixed(1)}"/>`
        );
      }

      const dots = [];
      const dotCount = Math.max(4, Math.round(count / 2));
      for (let i = 0; i < dotCount; i += 1) {
        const angle = rnd(0, Math.PI * 2);
        const radius = min * rnd(0.18, 0.46);
        dots.push(
          `<circle cx="${f(cx + Math.cos(angle) * radius * 1.24)}" cy="${f(
            cy + Math.sin(angle) * radius
          )}" r="${f(rnd(1.1, 3))}" fill="${accent}" fill-opacity="${rnd(0.4, 0.9).toFixed(2)}"/>`
        );
      }

      art = `<g fill="none" stroke="${accent}"><g transform="translate(${f(cx)} ${f(
        cy
      )})">${rings.join("")}</g>${dots.join("")}
        <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(min * 0.055)}" fill="${accent}" fill-opacity="0.9" stroke="none"/>
        <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(min * 0.1)}" stroke-opacity="0.32"/>
      </g>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
      <title>Fundo vetorial gerado no Vault</title>
      <rect width="${width}" height="${height}" fill="${bg}"/>
      ${glow}
      ${art}
    </svg>`;
  }

  function renderVectorAsset() {
    const [widthRaw, heightRaw] = String(assetRatio.value).split(",");
    const width = Math.max(320, Math.min(2400, Number(widthRaw) || 1200));
    const height = Math.max(320, Math.min(2400, Number(heightRaw) || 675));
    const style = assetStyle.value;
    const bg = safeHex(assetBg.value, "#101820");
    const accent = safeHex(assetAccent.value, "#c7fa8b");
    const density = Math.max(4, Math.min(32, Number(assetDensity.value) || 12));
    const seed = Math.abs(Math.floor(Number(assetSeed.value) || 0)) % 1000000000;

    currentVectorMeta = { style, width, height, bg, accent, density, seed };
    currentSvg = buildVectorSvg({ style, width, height, bg, accent, density, seed });

    assetBgHex.textContent = bg;
    assetAccentHex.textContent = accent;
    assetDensityValue.textContent = String(density);
    assetImg.width = width;
    assetImg.height = height;
    assetImg.alt = `Fundo vetorial ${style.toLowerCase()}, ${width} por ${height}, semente ${seed}`;
    assetImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(currentSvg)}`;
  }

  function downloadVectorAsset() {
    if (!currentSvg || !currentVectorMeta) return;
    const { style, seed } = currentVectorMeta;
    downloadFile(`vault-${slug(style)}-${seed}.svg`, currentSvg, "image/svg+xml;charset=utf-8");
    toast("SVG baixado.");
  }

  function saveVectorAsset() {
    if (!currentSvg || !currentVectorMeta) return;
    const meta = currentVectorMeta;
    const item = addCustomItem({
      title: `Fundo ${meta.style} · ${meta.seed}`.slice(0, 100),
      category: "Imagens",
      description: `Fundo vetorial ${meta.style.toLowerCase()}, ${meta.width}×${meta.height}, semente ${meta.seed}.`,
      content: currentSvg,
      url: "",
      tags: ["svg", "fundo", "gerado", slug(meta.style)],
      preview: "",
      kind: "asset",
      asset: "",
    });

    if (!item) {
      toast("Não foi possível salvar o fundo.", { variant: "error" });
      return;
    }

    toast(`“${item.title}” salvo no seu acervo.`, {
      actionLabel: "Abrir",
      onAction: () => openDetail(item.id),
    });
  }

  /* ------------------------------------------------------------------------
     Events and initialization
     ------------------------------------------------------------------------ */

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const close = target.closest("[data-close]");
      if (close) {
        event.preventDefault();
        closeDialog(document.getElementById(close.dataset.close));
        return;
      }

      const view = target.closest("[data-view]");
      if (view) {
        event.preventDefault();
        setView(view.dataset.view);
        return;
      }

      const filter = target.closest("[data-filter]");
      if (filter) {
        event.preventDefault();
        closeDrawer();
        applyFilter(filter.dataset.filter, { resetQuery: true, scroll: true });
        return;
      }

      const open = target.closest("[data-open]");
      if (open) {
        event.preventDefault();
        openDetail(open.dataset.open);
        return;
      }

      const fav = target.closest("[data-fav]");
      if (fav) {
        event.preventDefault();
        toggleFavorite(fav.dataset.fav);
        return;
      }

      const copy = target.closest("[data-copy]");
      if (copy) {
        event.preventDefault();
        const item = findItem(copy.dataset.copy);
        if (item) copyWithToast(itemCopyValue(item), copy);
        return;
      }

      const empty = target.closest("[data-empty]");
      if (empty) {
        event.preventDefault();
        if (empty.dataset.empty === "add") openEditor();
        else {
          state.query = "";
          applyFilter("Todos", { resetQuery: true, scroll: false });
        }
        return;
      }

      const copyDetail = target.closest("[data-detail-copy]");
      if (copyDetail) {
        event.preventDefault();
        const item = state.currentId ? findItem(state.currentId) : null;
        if (item) copyWithToast(itemCopyValue(item), copyDetail);
        return;
      }

      const detailFav = target.closest("[data-detail-fav]");
      if (detailFav) {
        event.preventDefault();
        if (state.currentId) toggleFavorite(state.currentId);
        return;
      }

      const detailEdit = target.closest("[data-detail-edit]");
      if (detailEdit) {
        event.preventDefault();
        const item = state.currentId ? findItem(state.currentId) : null;
        if (item) openEditor(item);
        return;
      }

      const detailHide = target.closest("[data-detail-hide]");
      if (detailHide) {
        event.preventDefault();
        if (state.currentId) hideItem(state.currentId);
        return;
      }

      const detailDelete = target.closest("[data-detail-delete]");
      if (detailDelete) {
        event.preventDefault();
        if (state.currentId) deleteCustomItem(state.currentId);
        return;
      }
    });

    els.searchInput.addEventListener("input", () => setQuery(els.searchInput.value));
    els.clearSearch.addEventListener("click", () => {
      setQuery("");
      els.searchInput.focus();
    });

    els.sortSelect.addEventListener("change", () => {
      state.sort = SORTS.includes(els.sortSelect.value) ? els.sortSelect.value : "default";
      persist();
      scheduleRefresh();
      syncUrl();
    });

    $$(".view-toggle button").forEach((button) => {
      button.addEventListener("click", () => {
        state.layout = button.dataset.layout === "list" ? "list" : "grid";
        persist();
        syncControls();
        scheduleRefresh();
        syncUrl();
      });
    });

    els.addBtn.addEventListener("click", () => openEditor());
    els.importBtn.addEventListener("click", () => els.importFile.click());
    els.exportBtn.addEventListener("click", exportBackup);
    els.importFile.addEventListener("change", () => {
      const file = els.importFile.files && els.importFile.files[0];
      if (file) handleImportFile(file);
    });

    els.loadMore.addEventListener("click", () => {
      state.limit += PAGE_SIZE;
      scheduleRefresh();
    });

    els.menuToggle.addEventListener("click", () => {
      if (els.sidebar.classList.contains("is-open")) closeDrawer();
      else openDrawer();
    });
    els.scrim.addEventListener("click", closeDrawer);

    $("#hero-explore")?.addEventListener("click", () => {
      document.getElementById("library")?.scrollIntoView({
        behavior: reduceMotion() ? "auto" : "smooth",
        block: "start",
      });
    });

    $("#export-catalog-btn")?.addEventListener("click", exportCatalog);

    els.itemKind.addEventListener("change", setKindUI);
    els.itemDescription.addEventListener("input", updateEditorCounters);
    els.itemContent.addEventListener("input", updateEditorCounters);
    els.itemForm.addEventListener("submit", handleEditorSubmit);

    genForm.addEventListener("submit", (event) => {
      event.preventDefault();
      generatePrompt();
    });
    genPalette.addEventListener("change", updatePalettePreview);
    $("#randomize-btn")?.addEventListener("click", randomizeGenerator);
    $("#copy-generated")?.addEventListener("click", (event) => {
      if (!generatedPrompt.value.trim()) generatePrompt();
      copyWithToast(generatedPrompt.value, event.currentTarget);
    });
    $("#save-generated")?.addEventListener("click", saveGeneratedPrompt);

    [assetStyle, assetRatio, assetBg, assetAccent, assetDensity, assetSeed].forEach((control) => {
      control.addEventListener("input", renderVectorAsset);
      control.addEventListener("change", renderVectorAsset);
    });

    $("#asset-random")?.addEventListener("click", () => {
      assetSeed.value = String(Math.floor(Math.random() * 999999999));
      renderVectorAsset();
    });
    $("#asset-download")?.addEventListener("click", downloadVectorAsset);
    $("#asset-copy")?.addEventListener("click", (event) => {
      copyWithToast(currentSvg, event.currentTarget);
    });
    $("#asset-save")?.addEventListener("click", saveVectorAsset);

    document.addEventListener("keydown", (event) => {
      const dialogOpen = Boolean(document.querySelector("dialog[open]"));
      const typing = isTypingTarget(event.target);

      if (
        !dialogOpen &&
        !typing &&
        (event.key === "/" || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)))
      ) {
        event.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
        return;
      }

      if (event.key === "Escape" && els.sidebar.classList.contains("is-open")) {
        closeDrawer();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) closeDrawer();
    });

    window.addEventListener("popstate", () => {
      if (els.detailDialog.open) forceCloseDialog(els.detailDialog);
      if (els.editorDialog.open) forceCloseDialog(els.editorDialog);
      applyUrlState();
    });

    window.addEventListener("storage", (event) => {
      if (event.key !== STORE_KEY || !event.newValue) return;

      const fresh = readStore();
      custom = fresh.custom;
      favorites.clear();
      fresh.favorites.forEach((id) => favorites.add(id));
      hidden.clear();
      fresh.hidden.forEach((id) => hidden.add(id));
      prefs.layout = fresh.prefs.layout;
      prefs.sort = fresh.prefs.sort;
      state.layout = prefs.layout;
      state.sort = prefs.sort;

      buildSearchIndex();
      cleanupSets();
      syncControls();
      renderPageHead();
      scheduleRefresh();

      if (els.detailDialog.open && state.currentId) {
        const item = findItem(state.currentId);
        if (item) renderDetail(item);
        else {
          forceCloseDialog(els.detailDialog);
          state.currentId = null;
          syncUrl();
        }
      }

      toast("Acervo sincronizado em outra aba.", { duration: 2200 });
    });
  }

  function applyUrlState() {
    state.view = "library";
    state.filter = "Todos";
    state.query = "";
    state.sort = prefs.sort;
    state.layout = prefs.layout;
    state.limit = PAGE_SIZE;
    state.currentId = null;
    state.pendingItem = "";

    readUrlState();
    syncControls();
    setView(state.view, { focus: false });
    syncFilterButtons();
    renderPageHead();
    scheduleRefresh();

    if (state.pendingItem) {
      const pending = state.pendingItem;
      state.pendingItem = "";
      if (findItem(pending)) openDetail(pending);
    }
  }

  function init() {
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    populateCategorySelect();
    buildFilterChips();
    buildPalettes();
    setupPreviewObserver();

    wireDialog(els.detailDialog, () => {
      closeDetail();
    });
    wireDialog(els.editorDialog);

    buildSearchIndex();
    cleanupSets();
    applyUrlState();
    renderVectorAsset();
    generatePrompt();
    bindEvents();

    // Keep previews alive after fonts settle or the viewport changes.
    window.setTimeout(mountVisiblePreviews, 400);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
