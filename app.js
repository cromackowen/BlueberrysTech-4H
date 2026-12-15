/**
 * Blueberry's Tech 2.0 — Main Application Logic
 * Static, browser-native developer workspace with safe DOM APIs and localStorage persistence.
 */

(function () {
  "use strict";

  // Storage keys
  const STORAGE_KEYS = {
    THEME: "bt2_theme",
    SNIPPETS: "bt2_snippets",
    MATRIX_BEST: "bt2_matrix_best",
    REFLEX_BEST: "bt2_reflex_best"
  };

  // Audited, safe, read-only accessibility & layout bookmarklets
  const BOOKMARKLETS = [
    {
      title: "Comfortable Reading Width",
      badge: "Accessibility",
      description: "Constrains wide text containers to 68ch, increases line spacing, and centers content for comfortable reading on wide monitors.",
      code: "javascript:(function(){var s=document.getElementById('bt-read-style');if(s){s.remove();return;}s=document.createElement('style');s.id='bt-read-style';s.textContent='body{max-width:68ch!important;margin:2rem auto!important;padding:0 1.25rem!important;line-height:1.75!important;font-size:18px!important;}';document.head.appendChild(s);})();"
    },
    {
      title: "Layout Outliner",
      badge: "CSS Debug",
      description: "Draws subtle 1px outlines around block elements on the current page to inspect alignment, spacing, and overflow without opening DevTools.",
      code: "javascript:(function(){var s=document.getElementById('bt-outline-style');if(s){s.remove();return;}s=document.createElement('style');s.id='bt-outline-style';s.textContent='*{outline:1px solid rgba(79,143,247,0.45)!important;}';document.head.appendChild(s);})();"
    },
    {
      title: "Highlight Missing Image Alt Text",
      badge: "A11y Audit",
      description: "Flags <img> elements on the current page that lack an alt attribute with a visible dashed red border.",
      code: "javascript:(function(){document.querySelectorAll('img').forEach(function(img){if(!img.hasAttribute('alt')){img.style.outline='3px dashed #ef5350';img.title='Missing alt attribute';}});})();"
    },
    {
      title: "High-Contrast Dark Reader Toggle",
      badge: "Accessibility",
      description: "Applies a soft dark surface and light text override to bright pages for low-glare reading.",
      code: "javascript:(function(){var s=document.getElementById('bt-dark-style');if(s){s.remove();return;}s=document.createElement('style');s.id='bt-dark-style';s.textContent='html,body{background:#0f1624!important;color:#eef2f9!important;}a{color:#7cb3ff!important;}';document.head.appendChild(s);})();"
    }
  ];

  // Application State
  const state = {
    activeView: "overview",
    snippets: [],
    selectedSnippetId: null,
    toastTimer: null
  };

  /* --------------------------------------------------------------------------
     1. Safe Storage & Clipboard Utilities
     -------------------------------------------------------------------------- */
  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      showToast("Storage unavailable in this browser mode.");
      return false;
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  async function copyTextSafe(text) {
    if (!text) {
      showToast("Nothing to copy.");
      return;
    }

    // Primary: Async Clipboard API
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        showToast("Copied to clipboard.");
        return;
      } catch (err) {
        // Fall through to execCommand / modal fallback
      }
    }

    // Secondary: Temporary textarea + execCommand
    try {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(temp);
      if (ok) {
        showToast("Copied to clipboard.");
        return;
      }
    } catch (err) {
      // Fall through to manual modal
    }

    // Tertiary: Accessible manual copy dialog
    openClipboardModal(text);
  }

  function openClipboardModal(text) {
    const modal = document.getElementById("clipboard-modal");
    const textarea = document.getElementById("clipboard-fallback-text");
    textarea.value = text;
    modal.hidden = false;
    textarea.focus();
    textarea.select();
  }

  function closeClipboardModal() {
    document.getElementById("clipboard-modal").hidden = true;
  }

  /* --------------------------------------------------------------------------
     2. Theme Management
     -------------------------------------------------------------------------- */
  function applyTheme(theme) {
    const normalized = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", normalized);
    writeStorage(STORAGE_KEYS.THEME, normalized);

    const icon = document.getElementById("theme-icon");
    const label = document.getElementById("theme-label");
    if (normalized === "dark") {
      icon.textContent = "☀";
      label.textContent = "Light Mode";
    } else {
      icon.textContent = "☾";
      label.textContent = "Dark Mode";
    }
  }

  function initTheme() {
    const saved = readStorage(STORAGE_KEYS.THEME, "dark");
    applyTheme(saved);

    document.getElementById("theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    document.getElementById("settings-theme-dark").addEventListener("click", () => {
      applyTheme("dark");
      showToast("Dark Navy theme applied.");
    });

    document.getElementById("settings-theme-light").addEventListener("click", () => {
      applyTheme("light");
      showToast("Crisp Light theme applied.");
    });
  }

  /* --------------------------------------------------------------------------
     3. Navigation & Responsive Mobile Drawer
     -------------------------------------------------------------------------- */
  const VIEW_TITLES = {
    "overview": "Overview",
    "ai-assistant": "AI Assistant",
    "script-studio": "Script Studio",
    "bookmarklets": "Bookmarklets",
    "web-lab": "Web Lab",
    "games": "Games",
    "utilities": "Utilities",
    "settings": "Settings"
  };

  function closeMobileSidebar() {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const toggleBtn = document.getElementById("sidebar-toggle");
    sidebar.classList.remove("open");
    backdrop.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  function openMobileSidebar() {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const toggleBtn = document.getElementById("sidebar-toggle");
    sidebar.classList.add("open");
    backdrop.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
  }

  function switchView(viewId) {
    if (!VIEW_TITLES[viewId]) return;
    state.activeView = viewId;

    // Update nav items
    document.querySelectorAll(".nav-item").forEach((btn) => {
      const isMatch = btn.dataset.view === viewId;
      btn.classList.toggle("active", isMatch);
      if (isMatch) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    // Show target section, hide others
    document.querySelectorAll(".view-section").forEach((section) => {
      section.hidden = section.id !== `view-${viewId}`;
    });

    document.getElementById("breadcrumb-current").textContent = VIEW_TITLES[viewId];
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initNavigation() {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.querySelectorAll("[data-goto]").forEach((el) => {
      el.addEventListener("click", () => switchView(el.dataset.goto));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          switchView(el.dataset.goto);
        }
      });
    });

    document.getElementById("sidebar-toggle").addEventListener("click", openMobileSidebar);
    document.getElementById("sidebar-close").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
  }

  /* --------------------------------------------------------------------------
     4. AI Assistant (Local Prompt Composer Only)
     -------------------------------------------------------------------------- */
  function initAIAssistant() {
    const input = document.getElementById("ai-prompt-input");
    const outputWrap = document.getElementById("ai-local-output-wrap");
    const outputPre = document.getElementById("ai-local-output");
    const charBadge = document.getElementById("ai-char-badge");

    document.querySelectorAll(".template-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        input.value = btn.dataset.template.replace(/\\n/g, "\n");
        input.focus();
        showToast("Template loaded into composer.");
      });
    });

    document.getElementById("ai-format-btn").addEventListener("click", () => {
      const text = input.value.trim();
      if (!text) {
        showToast("Enter a prompt first.");
        return;
      }
      const formatted = [
        "### Context & Goal",
        text,
        "",
        "### Constraints",
        "- Provide clear, direct technical guidance.",
        "- Highlight security or edge-case considerations."
      ].join("\n");

      outputPre.textContent = formatted;
      charBadge.textContent = `${formatted.length} chars`;
      outputWrap.hidden = false;
    });

    document.getElementById("ai-copy-btn").addEventListener("click", () => {
      const targetText = !outputWrap.hidden && outputPre.textContent ? outputPre.textContent : input.value.trim();
      copyTextSafe(targetText);
    });

    document.getElementById("ai-clear-btn").addEventListener("click", () => {
      input.value = "";
      outputPre.textContent = "";
      outputWrap.hidden = true;
    });
  }

  /* --------------------------------------------------------------------------
     5. Script Studio (Safe Plain-Text Snippet Manager — Never evaluates code)
     -------------------------------------------------------------------------- */
  function updateOverviewSnippetCount() {
    const el = document.getElementById("overview-snippet-count");
    if (el) el.textContent = String(state.snippets.length);
  }

  function renderSnippetList() {
    const listEl = document.getElementById("snippet-list");
    listEl.textContent = "";

    if (state.snippets.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No snippets saved yet. Write a script on the right and click Save Snippet.";
      listEl.appendChild(empty);
      return;
    }

    state.snippets.forEach((snip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "snippet-item" + (snip.id === state.selectedSnippetId ? " active" : "");

      const titleSpan = document.createElement("span");
      titleSpan.className = "snippet-item-title";
      titleSpan.textContent = snip.name;

      const metaSpan = document.createElement("span");
      metaSpan.className = "snippet-item-meta";
      metaSpan.textContent = `Updated ${snip.updatedAt}`;

      btn.appendChild(titleSpan);
      btn.appendChild(metaSpan);
      btn.addEventListener("click", () => loadSnippetIntoEditor(snip.id));
      listEl.appendChild(btn);
    });
  }

  function loadSnippetIntoEditor(id) {
    const found = state.snippets.find((s) => s.id === id);
    if (!found) return;

    state.selectedSnippetId = found.id;
    document.getElementById("snippet-name").value = found.name;
    document.getElementById("snippet-code").value = found.code;
    document.getElementById("studio-save-status").textContent = `Loaded "${found.name}"`;
    document.getElementById("snippet-delete-btn").disabled = false;
    renderSnippetList();
  }

  function resetSnippetEditor() {
    state.selectedSnippetId = null;
    document.getElementById("snippet-name").value = "";
    document.getElementById("snippet-code").value = "";
    document.getElementById("studio-save-status").textContent = "New unsaved draft";
    document.getElementById("snippet-delete-btn").disabled = true;
    renderSnippetList();
  }

  function initScriptStudio() {
    state.snippets = readStorage(STORAGE_KEYS.SNIPPETS, []);
    renderSnippetList();
    updateOverviewSnippetCount();

    document.getElementById("snippet-new-btn").addEventListener("click", () => {
      resetSnippetEditor();
      document.getElementById("snippet-name").focus();
    });

    document.getElementById("snippet-save-btn").addEventListener("click", () => {
      const nameInput = document.getElementById("snippet-name");
      const codeInput = document.getElementById("snippet-code");
      const name = nameInput.value.trim() || "Untitled Snippet";
      const code = codeInput.value;

      if (!code.trim()) {
        showToast("Write some code before saving.");
        return;
      }

      const timestamp = new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });

      if (state.selectedSnippetId) {
        const idx = state.snippets.findIndex((s) => s.id === state.selectedSnippetId);
        if (idx !== -1) {
          state.snippets[idx] = { ...state.snippets[idx], name, code, updatedAt: timestamp };
        }
      } else {
        const newId = "snip_" + Date.now();
        state.snippets.unshift({ id: newId, name, code, updatedAt: timestamp });
        state.selectedSnippetId = newId;
      }

      writeStorage(STORAGE_KEYS.SNIPPETS, state.snippets);
      document.getElementById("studio-save-status").textContent = `Saved at ${timestamp}`;
      document.getElementById("snippet-delete-btn").disabled = false;
      renderSnippetList();
      updateOverviewSnippetCount();
      showToast("Snippet saved locally.");
    });

    document.getElementById("snippet-copy-btn").addEventListener("click", () => {
      copyTextSafe(document.getElementById("snippet-code").value);
    });

    document.getElementById("snippet-delete-btn").addEventListener("click", () => {
      if (!state.selectedSnippetId) return;
      state.snippets = state.snippets.filter((s) => s.id !== state.selectedSnippetId);
      writeStorage(STORAGE_KEYS.SNIPPETS, state.snippets);
      resetSnippetEditor();
      updateOverviewSnippetCount();
      showToast("Snippet deleted.");
    });
  }

  /* --------------------------------------------------------------------------
     6. Bookmarklets Library
     -------------------------------------------------------------------------- */
  function initBookmarklets() {
    const grid = document.getElementById("bookmarklets-grid");
    grid.textContent = "";

    BOOKMARKLETS.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card";

      const header = document.createElement("div");
      header.className = "card-header-inline";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const badge = document.createElement("span");
      badge.className = "badge badge-green";
      badge.textContent = item.badge;

      header.appendChild(title);
      header.appendChild(badge);

      const desc = document.createElement("p");
      desc.textContent = item.description;

      const codeBox = document.createElement("div");
      codeBox.className = "bookmarklet-code";
      codeBox.textContent = item.code;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-secondary btn-sm";
      copyBtn.textContent = "Copy Bookmarklet Code";
      copyBtn.addEventListener("click", () => copyTextSafe(item.code));

      card.appendChild(header);
      card.appendChild(desc);
      card.appendChild(codeBox);
      card.appendChild(copyBtn);
      grid.appendChild(card);
    });
  }

  /* --------------------------------------------------------------------------
     7. Web Lab — Safe Public HTTPS GET Explorer
     -------------------------------------------------------------------------- */
  function validateHttpsUrl(rawUrl) {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (err) {
      return { valid: false, reason: "Please enter a valid URL starting with https://." };
    }

    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        reason: "Blocked: Web Lab only allows HTTPS URLs (https://) to protect transport security."
      };
    }

    if (parsed.username || parsed.password) {
      return {
        valid: false,
        reason: "Blocked: Embedded URL credentials are not permitted in Web Lab."
      };
    }

    return { valid: true, url: parsed.toString() };
  }

  function initWebLab() {
    const form = document.getElementById("weblab-form");
    const urlInput = document.getElementById("weblab-url");
    const sendBtn = document.getElementById("weblab-send-btn");
    const resultCard = document.getElementById("weblab-result-card");
    const statusBadge = document.getElementById("weblab-status");
    const durationEl = document.getElementById("weblab-duration");
    const typeEl = document.getElementById("weblab-content-type");
    const alertBox = document.getElementById("weblab-alert");
    const bodyPre = document.getElementById("weblab-response-body");

    document.querySelectorAll(".sample-endpoints .chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        urlInput.value = chip.dataset.url;
        urlInput.focus();
      });
    });

    document.getElementById("weblab-copy-btn").addEventListener("click", () => {
      copyTextSafe(bodyPre.textContent);
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const check = validateHttpsUrl(urlInput.value.trim());

      resultCard.hidden = false;
      alertBox.hidden = true;
      bodyPre.textContent = "";

      if (!check.valid) {
        statusBadge.className = "badge badge-danger";
        statusBadge.textContent = "Invalid URL";
        durationEl.textContent = "0 ms";
        typeEl.textContent = "—";
        alertBox.className = "notice-banner notice-danger";
        alertBox.textContent = check.reason;
        alertBox.hidden = false;
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = "Fetching...";
      statusBadge.className = "badge badge-blue";
      statusBadge.textContent = "Pending...";

      const startTime = performance.now();

      try {
        // Strict GET-only, credentials omitted, no custom headers
        const response = await fetch(check.url, {
          method: "GET",
          credentials: "omit",
          cache: "no-store"
        });

        const elapsed = Math.round(performance.now() - startTime);
        const contentType = response.headers.get("content-type") || "unknown";
        const rawText = await response.text();

        statusBadge.className = response.ok ? "badge badge-green" : "badge badge-amber";
        statusBadge.textContent = `${response.status} ${response.statusText || ""}`.trim();
        durationEl.textContent = `${elapsed} ms`;
        typeEl.textContent = contentType;

        // Pretty-print JSON if valid, otherwise display plain text safely
        let formatted = rawText;
        if (contentType.includes("application/json")) {
          try {
            formatted = JSON.stringify(JSON.parse(rawText), null, 2);
          } catch (jsonErr) {
            formatted = rawText;
          }
        }

        const MAX_CHARS = 15000;
        if (formatted.length > MAX_CHARS) {
          formatted = formatted.slice(0, MAX_CHARS) + "\n\n... [Response truncated at 15,000 characters]";
        }

        bodyPre.textContent = formatted || "(Empty response body)";
      } catch (networkErr) {
        const elapsed = Math.round(performance.now() - startTime);
        statusBadge.className = "badge badge-danger";
        statusBadge.textContent = "Blocked / Unreachable";
        durationEl.textContent = `${elapsed} ms`;
        typeEl.textContent = "—";

        alertBox.className = "notice-banner notice-warning";
        alertBox.textContent =
          "Browser could not read a response. This commonly means the target server does not send CORS headers (Access-Control-Allow-Origin) for browser requests—it does NOT prove the server is offline. Check your network connection or test an endpoint that explicitly permits browser CORS.";
        alertBox.hidden = false;
        bodyPre.textContent = `Fetch error: ${networkErr.message || "NetworkError"}`;
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = "Send GET Request";
      }
    });
  }

  /* --------------------------------------------------------------------------
     8. Mini-Games (Memory Matrix & Reflex Target)
     -------------------------------------------------------------------------- */
  function initMemoryMatrix() {
    const gridEl = document.getElementById("matrix-grid");
    const scoreEl = document.getElementById("matrix-score");
    const bestEl = document.getElementById("matrix-best");
    const statusEl = document.getElementById("matrix-status");
    const levelBadge = document.getElementById("matrix-level-badge");
    const startBtn = document.getElementById("matrix-start-btn");
    const resetBtn = document.getElementById("matrix-reset-btn");

    let score = 0;
    let best = readStorage(STORAGE_KEYS.MATRIX_BEST, 0);
    let round = 1;
    let targetSet = new Set();
    let foundSet = new Set();
    let acceptingInput = false;
    let previewTimer = null;

    bestEl.textContent = String(best);

    // Build 16 tiles
    const tiles = [];
    for (let i = 0; i < 16; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "matrix-tile";
      btn.setAttribute("aria-label", `Matrix tile ${i + 1}`);
      btn.addEventListener("click", () => handleTileTap(i, btn));
      gridEl.appendChild(btn);
      tiles.push(btn);
    }

    function clearTileClasses() {
      tiles.forEach((t) => {
        t.classList.remove("lit", "correct", "wrong");
      });
    }

    function startRound() {
      clearTimeout(previewTimer);
      clearTileClasses();
      foundSet.clear();
      targetSet.clear();
      acceptingInput = false;

      const count = Math.min(3 + round, 9);
      while (targetSet.size < count) {
        targetSet.add(Math.floor(Math.random() * 16));
      }

      levelBadge.textContent = `Round ${round}`;
      statusEl.textContent = "Memorize pattern...";

      targetSet.forEach((idx) => tiles[idx].classList.add("lit"));

      previewTimer = setTimeout(() => {
        clearTileClasses();
        acceptingInput = true;
        statusEl.textContent = `Find ${targetSet.size} tiles`;
      }, 1100);
    }

    function handleTileTap(idx, btn) {
      if (!acceptingInput || foundSet.has(idx)) return;

      if (targetSet.has(idx)) {
        foundSet.add(idx);
        btn.classList.add("correct");
        score += 10;
        scoreEl.textContent = String(score);

        if (score > best) {
          best = score;
          bestEl.textContent = String(best);
          writeStorage(STORAGE_KEYS.MATRIX_BEST, best);
        }

        if (foundSet.size === targetSet.size) {
          acceptingInput = false;
          round += 1;
          statusEl.textContent = "Round cleared!";
          previewTimer = setTimeout(startRound, 750);
        }
      } else {
        acceptingInput = false;
        btn.classList.add("wrong");
        targetSet.forEach((tIdx) => tiles[tIdx].classList.add("lit"));
        statusEl.textContent = "Missed! Press Start to retry.";
        round = 1;
        score = 0;
        scoreEl.textContent = "0";
      }
    }

    startBtn.addEventListener("click", () => {
      score = 0;
      round = 1;
      scoreEl.textContent = "0";
      startRound();
    });

    resetBtn.addEventListener("click", () => {
      clearTimeout(previewTimer);
      acceptingInput = false;
      score = 0;
      round = 1;
      scoreEl.textContent = "0";
      levelBadge.textContent = "Round 1";
      statusEl.textContent = "Press Start to play";
      clearTileClasses();
    });
  }

  function initReflexTarget() {
    const arena = document.getElementById("reflex-arena");
    const target = document.getElementById("reflex-target");
    const promptText = document.getElementById("reflex-prompt");
    const scoreEl = document.getElementById("reflex-score");
    const bestEl = document.getElementById("reflex-best");
    const statusEl = document.getElementById("reflex-status");
    const timerBadge = document.getElementById("reflex-timer-badge");
    const startBtn = document.getElementById("reflex-start-btn");
    const resetBtn = document.getElementById("reflex-reset-btn");

    let hits = 0;
    let best = readStorage(STORAGE_KEYS.REFLEX_BEST, 0);
    let timeLeft = 15.0;
    let running = false;
    let intervalId = null;

    bestEl.textContent = String(best);

    function moveTarget() {
      const maxX = Math.max(10, arena.clientWidth - 62);
      const maxY = Math.max(10, arena.clientHeight - 62);
      const x = Math.floor(Math.random() * maxX);
      const y = Math.floor(Math.random() * maxY);
      target.style.left = `${x}px`;
      target.style.top = `${y}px`;
    }

    function stopGame(finished) {
      running = false;
      clearInterval(intervalId);
      target.hidden = true;
      promptText.hidden = false;
      promptText.textContent = finished ? `Time's up! Final score: ${hits}` : "Press Start Round";
      statusEl.textContent = finished ? "Finished" : "Ready";
      startBtn.disabled = false;
    }

    target.addEventListener("click", () => {
      if (!running) return;
      hits += 1;
      scoreEl.textContent = String(hits);
      if (hits > best) {
        best = hits;
        bestEl.textContent = String(best);
        writeStorage(STORAGE_KEYS.REFLEX_BEST, best);
      }
      moveTarget();
    });

    startBtn.addEventListener("click", () => {
      if (running) return;
      hits = 0;
      timeLeft = 15.0;
      running = true;
      scoreEl.textContent = "0";
      timerBadge.textContent = "15.0s";
      statusEl.textContent = "Active!";
      promptText.hidden = true;
      target.hidden = false;
      startBtn.disabled = true;
      moveTarget();

      intervalId = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 0.1);
        timerBadge.textContent = `${timeLeft.toFixed(1)}s`;
        if (timeLeft <= 0) {
          stopGame(true);
        }
      }, 100);
    });

    resetBtn.addEventListener("click", () => {
      stopGame(false);
      hits = 0;
      timeLeft = 15.0;
      scoreEl.textContent = "0";
      timerBadge.textContent = "15.0s";
    });
  }

  /* --------------------------------------------------------------------------
     9. Utilities (Text Counter & Focus Timer)
     -------------------------------------------------------------------------- */
  function initTextCounter() {
    const input = document.getElementById("counter-input");
    const wordsEl = document.getElementById("stat-words");
    const charsEl = document.getElementById("stat-chars");
    const noSpaceEl = document.getElementById("stat-chars-nospace");
    const linesEl = document.getElementById("stat-lines");

    function updateMetrics() {
      const val = input.value;
      const trimmed = val.trim();
      const words = trimmed ? trimmed.split(/\s+/).length : 0;
      const chars = val.length;
      const noSpace = val.replace(/\s/g, "").length;
      const lines = val.length === 0 ? 0 : val.split(/\r\n|\r|\n/).length;

      wordsEl.textContent = String(words);
      charsEl.textContent = String(chars);
      noSpaceEl.textContent = String(noSpace);
      linesEl.textContent = String(lines);
    }

    input.addEventListener("input", updateMetrics);
    document.getElementById("counter-clear-btn").addEventListener("click", () => {
      input.value = "";
      updateMetrics();
      input.focus();
    });
  }

  function initFocusTimer() {
    const display = document.getElementById("timer-display");
    const msgEl = document.getElementById("timer-message");
    const modeBadge = document.getElementById("timer-mode-badge");
    const startBtn = document.getElementById("timer-start-btn");
    const pauseBtn = document.getElementById("timer-pause-btn");
    const resetBtn = document.getElementById("timer-reset-btn");
    const presetBtns = document.querySelectorAll(".timer-presets .chip-btn");

    let defaultSeconds = 25 * 60;
    let remainingSeconds = defaultSeconds;
    let intervalId = null;

    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function renderDisplay() {
      display.textContent = formatTime(remainingSeconds);
    }

    function pauseTimer() {
      clearInterval(intervalId);
      intervalId = null;
      startBtn.disabled = false;
      pauseBtn.disabled = true;
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        pauseTimer();
        presetBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const mins = Number(btn.dataset.minutes) || 25;
        defaultSeconds = mins * 60;
        remainingSeconds = defaultSeconds;
        modeBadge.textContent = btn.dataset.label || "Focus Session";
        msgEl.textContent = "Ready to start.";
        renderDisplay();
      });
    });

    startBtn.addEventListener("click", () => {
      if (intervalId) return;
      if (remainingSeconds <= 0) remainingSeconds = defaultSeconds;
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      msgEl.textContent = "Session in progress...";

      intervalId = setInterval(() => {
        remainingSeconds -= 1;
        renderDisplay();
        if (remainingSeconds <= 0) {
          pauseTimer();
          msgEl.textContent = "Session complete!";
          showToast("Focus timer finished!");
        }
      }, 1000);
    });

    pauseBtn.addEventListener("click", () => {
      pauseTimer();
      msgEl.textContent = "Timer paused.";
    });

    resetBtn.addEventListener("click", () => {
      pauseTimer();
      remainingSeconds = defaultSeconds;
      renderDisplay();
      msgEl.textContent = "Timer reset.";
    });
  }

  /* --------------------------------------------------------------------------
     10. Settings & Initialization
     -------------------------------------------------------------------------- */
  function initSettings() {
    const clearBtn = document.getElementById("clear-data-btn");
    const feedback = document.getElementById("clear-data-feedback");

    clearBtn.addEventListener("click", () => {
      Object.values(STORAGE_KEYS).forEach((key) => {
        try {
          localStorage.removeItem(key);
        } catch (err) {
          // Ignore storage access errors
        }
      });

      state.snippets = [];
      resetSnippetEditor();
      updateOverviewSnippetCount();
      applyTheme("dark");
      document.getElementById("matrix-best").textContent = "0";
      document.getElementById("reflex-best").textContent = "0";

      feedback.textContent = "All local workspace snippets, high scores, and preferences on this browser have been cleared.";
      showToast("Local workspace data cleared.");
    });

    // Clipboard modal bindings
    document.getElementById("clipboard-modal-close").addEventListener("click", closeClipboardModal);
    document.getElementById("clipboard-modal-done").addEventListener("click", closeClipboardModal);
    document.getElementById("clipboard-select-all").addEventListener("click", () => {
      const box = document.getElementById("clipboard-fallback-text");
      box.focus();
      box.select();
    });
  }

  // Boot application
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initAIAssistant();
    initScriptStudio();
    initBookmarklets();
    initWebLab();
    initMemoryMatrix();
    initReflexTarget();
    initTextCounter();
    initFocusTimer();
    initSettings();
  });
})();
