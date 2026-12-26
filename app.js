/* ==========================================================================
   App Logic – Ôn Thi Essay 13 Topics (Tiếng Anh Thương Mại 2.1)
   100% content verbatim from window.STUDY_DATA (Essay_13_Topics_Theo_ChatGPT_Chuan_Goc.docx)
   Enhanced with Cognitive UX: 3-Level Recall (M-E-E-R / Cloze / Scaffold),
   30s Quick Sheet, Vocab↔Text Highlight, Cross-Topic Bridges, 3-State Mastery,
   and Smart Writing Checklist.
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.STUDY_DATA;
  if (!DATA || !DATA.topics) {
    document.getElementById("mainContent").innerHTML =
      '<div class="card"><h3>Không tải được data.js!</h3></div>';
    return;
  }

  const STORAGE_KEYS = {
    masteredLegacy: "ta21_mastered_topics_v1",
    topicStatus: "ta21_topic_status_v2", // { [id]: 'none' | 'review' | 'mastered' }
    drafts: "ta21_writing_drafts_v1",
    knownVocab: "ta21_known_vocab_v1",
  };

  const ROLE_META = {
    main: { label: "Luận điểm", emoji: "💗" },
    explain: { label: "Luận cứ", emoji: "💜" },
    example: { label: "Ví dụ", emoji: "🍑" },
    result: { label: "Kết quả", emoji: "🍀" },
  };

  // Cross-Topic Idea Bridges (giúp ghép đề nhanh khi gặp đề lai giữa 2 topic)
  const TOPIC_BRIDGES = {
    1: [
      { id: 2, reason: "Chung cụm: practical skills, internships, career prospects" },
      { id: 4, reason: "Liên quan đến: facilities, student services, tuition" },
    ],
    2: [
      { id: 1, reason: "Gắn trực tiếp với chất lượng đại học & chương trình thực tập" },
      { id: 7, reason: "Bổ trợ kỹ năng số (digital skills) tăng employability" },
    ],
    3: [
      { id: 4, reason: "Cùng nói về high tuition fees, low-income families & accessibility" },
      { id: 1, reason: "Cùng dùng ý danh tiếng đại học & chất lượng đào tạo" },
    ],
    4: [
      { id: 3, reason: "Cùng thảo luận 2 mặt & rào cản học phí với sinh viên khó khăn" },
      { id: 1, reason: "Cùng nói về modern facilities & learning environment" },
    ],
    5: [
      { id: 10, reason: "Cùng dùng cụm: work overtime, mental well-being, work-related stress" },
      { id: 6, reason: "Liên quan lựa chọn công việc: lương cao vs mục tiêu nghề nghiệp" },
    ],
    6: [
      { id: 5, reason: "Cùng thuộc nhóm quyết định nghề nghiệp & lương thưởng" },
      { id: 11, reason: "Cùng dùng ý: working abroad, cultural awareness, communication skills" },
    ],
    7: [
      { id: 9, reason: "Ghép 2 topic này khi gặp đề 'Good and bad sides of IT at work'" },
      { id: 8, reason: "Cùng dùng ý: automate repetitive tasks, productivity, digital skills" },
    ],
    8: [
      { id: 7, reason: "Mượn ý lợi ích công nghệ & kỹ năng số để phát triển Body 1" },
      { id: 9, reason: "Mở rộng mặt trái khi con người phụ thuộc vào công nghệ" },
    ],
    9: [
      { id: 7, reason: "Ghép mặt tích cực (Topic 7) + mặt tiêu cực (Topic 9) cho đề 2 mặt IT" },
      { id: 12, reason: "Cùng dùng cụm: sensitive information, data breaches/leaks, reputational damage" },
      { id: 10, reason: "Cùng nói về work-related stress & áp lực ngoài giờ làm" },
    ],
    10: [
      { id: 5, reason: "Cùng nói về long working hours, work-life balance & mental well-being" },
      { id: 9, reason: "Kết nối áp lực kết nối 24/7 làm mờ ranh giới công việc – đời tư" },
    ],
    11: [
      { id: 6, reason: "Cùng dùng ý: cultural awareness, cơ hội làm việc ở nước ngoài" },
      { id: 13, reason: "Giao tiếp kinh doanh quốc tế & mở rộng mạng lưới đối tác" },
    ],
    12: [
      { id: 9, reason: "Cùng dùng cụm: sensitive data, data leaks/breaches, financial & reputational damage" },
      { id: 7, reason: "Tiếp cận và xử lý thông tin nhanh nhờ công nghệ" },
    ],
    13: [
      { id: 6, reason: "Cùng dùng cụm: professional relationships, expand professional networks" },
      { id: 11, reason: "Giao tiếp đa văn hóa và hợp tác với đối tác quốc tế" },
    ],
  };

  const STARTER_CHIPS = {
    intro: [
      "In today's modern world,",
      "Choosing ... is an important decision because",
      "There is an ongoing debate about whether",
      "Although ..., I believe that",
      "In my opinion,",
    ],
    body1: [
      "First of all,",
      "On the one hand,",
      "In addition,",
      "Furthermore,",
      "For example,",
      "As a result,",
    ],
    body2: [
      "Another important factor is",
      "On the other hand,",
      "However,",
      "Moreover,",
      "For instance,",
      "Therefore,",
    ],
    conclusion: [
      "In conclusion,",
      "Although ..., ",
      "However, ... should",
      "Therefore, it is important to",
    ],
  };

  // Safe localStorage helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore */
    }
  }

  // Load & migrate 3-state topic status
  function loadTopicStatus() {
    const saved = loadJSON(STORAGE_KEYS.topicStatus, null);
    if (saved && typeof saved === "object") return saved;
    const legacy = loadJSON(STORAGE_KEYS.masteredLegacy, []);
    const map = {};
    legacy.forEach((id) => {
      map[String(id)] = "mastered";
    });
    return map;
  }

  // Application State
  const state = {
    activeTab: "learn",
    topicId: 1,
    searchQuery: "",
    statusFilter: "all", // 'all' | 'review' | 'mastered'
    topicStatus: loadTopicStatus(),
    drafts: loadJSON(STORAGE_KEYS.drafts, {}),
    knownVocab: new Set(loadJSON(STORAGE_KEYS.knownVocab, [])),
    // Learn tab cognitive modes
    recallLevel: 1, // 1 = M-E-E-R Color, 2 = Cloze Blanks (Collocations), 3 = Scaffolded Clues
    quickSheetMode: false, // 30-second compact review sheet
    revealedCloze: new Set(),
    revealedClues: new Set(),
    // Writing studio state
    selectedPromptText: "",
    activeField: "body1",
    showModelCompare: false,
    celebratedWordGoal: false,
    timerSeconds: 35 * 60,
    timerRunning: false,
    timerHandle: null,
    // Drill state
    drillMode: "scramble",
    drillBody: "body1",
    scramblePool: [],
    scramblePlaced: [],
    scrambleChecked: false,
    speedPromptIdx: 0,
    speedRevealed: false,
    speedList: [],
    // Flashcard state
    fcDeck: "all",
    fcMode: "cards",
    fcCards: [],
    fcIndex: 0,
    fcFlipped: false,
    quizStreak: 0,
    quizCurrent: null,
    quizAnswered: null,
  };

  DATA.topics.forEach((t) => {
    t.prompts.forEach((p) => {
      state.speedList.push({ topicId: t.id, prompt: p });
    });
  });

  // DOM refs
  const elTopicNav = document.getElementById("topicNavList");
  const elMain = document.getElementById("mainContent");
  const elSearch = document.getElementById("topicSearchInput");
  const elSearchClear = document.getElementById("topicSearchClear");
  const elMasteredText = document.getElementById("masteredCountText");
  const elMasteredBar = document.getElementById("masteredProgressBar");
  const elStatusFilterRow = document.getElementById("statusFilterRow");
  const elSidebar = document.getElementById("sidebar");
  const elBackdrop = document.getElementById("sidebarBackdrop");
  const elMobileMenuBtn = document.getElementById("mobileMenuBtn");
  const elToast = document.getElementById("cuteToast");
  const elToastText = document.getElementById("cuteToastText");

  let toastTimer = null;
  function showToast(msg) {
    elToastText.textContent = msg;
    elToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.remove("show"), 2200);
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function countWords(text) {
    const m = String(text || "").trim().match(/[A-Za-z0-9''-]+/g);
    return m ? m.length : 0;
  }

  function getTopic(id = state.topicId) {
    return DATA.topics.find((t) => t.id === Number(id)) || DATA.topics[0];
  }

  function getStatus(id) {
    return state.topicStatus[String(id)] || "none";
  }

  function cycleTopicStatus(id) {
    const cur = getStatus(id);
    const next = cur === "none" ? "review" : cur === "review" ? "mastered" : "none";
    if (next === "none") delete state.topicStatus[String(id)];
    else state.topicStatus[String(id)] = next;
    saveJSON(STORAGE_KEYS.topicStatus, state.topicStatus);
    const labels = {
      none: `Topic ${id}: Chưa học`,
      review: `Topic ${id}: Đánh dấu cần ôn lại`,
      mastered: `Topic ${id}: Đã thuộc`,
    };
    showToast(labels[next]);
    renderSidebar();
    renderMain();
  }

  function setTopicStatus(id, next) {
    if (next === "none") delete state.topicStatus[String(id)];
    else state.topicStatus[String(id)] = next;
    saveJSON(STORAGE_KEYS.topicStatus, state.topicStatus);
    renderSidebar();
    renderMain();
  }

  function speakEnglish(text) {
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt chưa hỗ trợ đọc giọng nói.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  }

  function copyText(text, label = "Đã copy vào clipboard.") {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }
  function fallbackCopy(text, label) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    showToast(label);
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderLogicNodes(logicStr) {
    const parts = logicStr.split(/\s*(→|↔)\s*/);
    return parts
      .map((part) => {
        if (part === "→" || part === "↔") {
          return `<span class="logic-arrow">${part}</span>`;
        }
        return `<span class="logic-node">${esc(part)}</span>`;
      })
      .join("");
  }

  function initPetals() {
    const layer = document.getElementById("petalsLayer");
    if (!layer) return;
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.style.left = `${Math.random() * 100}%`;
      p.style.width = `${10 + Math.random() * 8}px`;
      p.style.height = p.style.width;
      p.style.animationDuration = `${11 + Math.random() * 12}s`;
      p.style.animationDelay = `${-Math.random() * 18}s`;
      layer.appendChild(p);
    }
  }

  // Build regex matcher for a Body's vocabulary (longest phrases first, allowing simple plural/verb inflections)
  function buildVocabPatterns(vocabList) {
    return vocabList
      .slice()
      .sort((a, b) => b.en.length - a.en.length)
      .map((v, idx) => {
        // Match exact phrase or light suffix (s/es/ing) on last word when safe
        const clean = v.en.trim();
        const key = clean.toLowerCase();
        const pattern = new RegExp(`\\b(${escRegex(clean)}(?:s|es)?)\\b`, "i");
        return { ...v, idx, key, pattern };
      });
  }

  // Annotate sentence text with either inline vocab tooltips (Level 1) or interactive Cloze blanks (Level 2)
  function annotateSentence(sentenceText, vocabList, mode, prefixId) {
    const patterns = buildVocabPatterns(vocabList);
    // Find non-overlapping matches
    const matches = [];
    patterns.forEach((vp) => {
      const regex = new RegExp(vp.pattern.source, "gi");
      let m;
      while ((m = regex.exec(sentenceText)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        const overlaps = matches.some((ex) => !(end <= ex.start || start >= ex.end));
        if (!overlaps) {
          matches.push({ start, end, text: m[0], vocab: vp });
        }
      }
    });
    matches.sort((a, b) => a.start - b.start);

    if (!matches.length) return esc(sentenceText);

    let out = "";
    let cursor = 0;
    matches.forEach((m, i) => {
      out += esc(sentenceText.slice(cursor, m.start));
      if (mode === "cloze") {
        const blankId = `${prefixId}_c${i}_${m.start}`;
        const isRev = state.revealedCloze.has(blankId);
        out += `<button type="button" class="cloze-blank ${isRev ? "revealed" : ""}" data-cloze-id="${blankId}" title="Bấm để lật cụm tiếng Anh">${isRev ? esc(m.text) : `[ ${esc(m.vocab.vi)} ]`}</button>`;
      } else {
        out += `<span class="vocab-hit" data-vocab-key="${esc(m.vocab.key)}" data-vi="${esc(m.vocab.vi)}">${esc(m.text)}</span>`;
      }
      cursor = m.end;
    });
    out += esc(sentenceText.slice(cursor));
    return out;
  }

  function getSentenceStarterClue(sentenceText) {
    const words = sentenceText.trim().split(/\s+/);
    const keep = Math.min(3, Math.max(2, Math.floor(words.length / 4)));
    return words.slice(0, keep).join(" ") + " ...";
  }

  // =========================================================================
  // SIDEBAR RENDERING & 3-STATE FILTER
  // =========================================================================
  function updateProgressUI() {
    let masteredCount = 0;
    let reviewCount = 0;
    DATA.topics.forEach((t) => {
      const st = getStatus(t.id);
      if (st === "mastered") masteredCount += 1;
      else if (st === "review") reviewCount += 1;
    });
    elMasteredText.textContent = `${masteredCount} / ${DATA.topics.length} đã thuộc`;
    elMasteredBar.style.width = `${Math.round((masteredCount / DATA.topics.length) * 100)}%`;

    if (elStatusFilterRow) {
      elStatusFilterRow.querySelectorAll(".filter-pill").forEach((btn) => {
        const f = btn.dataset.filter;
        btn.classList.toggle("active", state.statusFilter === f);
        if (f === "all") btn.textContent = `Tất cả (${DATA.topics.length})`;
        if (f === "review") btn.textContent = `Cần ôn (${DATA.topics.length - masteredCount})`;
        if (f === "mastered") btn.textContent = `Thuộc (${masteredCount})`;
      });
    }
  }

  function renderSidebar() {
    const q = state.searchQuery.trim().toLowerCase();
    elSearchClear.classList.toggle("show", q.length > 0);

    let html = "";
    DATA.groups.forEach((g) => {
      const groupTopics = DATA.topics.filter((t) => {
        if (t.group !== g.id) return false;
        const st = getStatus(t.id);
        if (state.statusFilter === "mastered" && st !== "mastered") return false;
        if (state.statusFilter === "review" && st === "mastered") return false;
        if (!q) return true;
        const hay = [
          t.titleRaw,
          t.titleVi,
          ...t.prompts,
          t.body1.logic,
          t.body2.logic,
          t.conclusion.formula,
          ...t.body1.vocab.map((v) => `${v.en} ${v.vi}`),
          ...t.body2.vocab.map((v) => `${v.en} ${v.vi}`),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });

      if (!groupTopics.length) return;

      html += `<div class="nav-group-label">${g.emoji} ${esc(g.name)} (${g.range})</div>`;
      groupTopics.forEach((t) => {
        const isActive = t.id === state.topicId;
        const st = getStatus(t.id);
        const cls = st === "mastered" ? "mastered" : st === "review" ? "reviewing" : "";
        const badgeIcon = st === "mastered" ? "✓" : st === "review" ? "!" : t.id;
        const rightMark = st === "mastered" ? "💗" : st === "review" ? "🟡" : "";
        html += `
          <button type="button" class="topic-item ${isActive ? "active" : ""} ${cls}" data-topic-id="${t.id}">
            <span class="topic-num-pill">${badgeIcon}</span>
            <span class="topic-item-text">
              <div class="topic-item-en">${esc(t.titleEn)}</div>
              <div class="topic-item-vi">${esc(t.titleVi)}</div>
            </span>
            <span class="topic-done-heart">${rightMark}</span>
          </button>`;
      });
    });

    if (!html) {
      html = `<div style="padding:18px;text-align:center;color:var(--ink-muted);font-size:13px;">Không có topic phù hợp bộ lọc hiện tại.</div>`;
    }
    elTopicNav.innerHTML = html;

    elTopicNav.querySelectorAll(".topic-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectTopic(Number(btn.dataset.topicId));
        closeMobileSidebar();
      });
    });

    updateProgressUI();
  }

  function selectTopic(id) {
    state.topicId = id;
    const t = getTopic(id);
    state.selectedPromptText = t.prompts[0] || "";
    state.celebratedWordGoal = false;
    state.revealedCloze.clear();
    state.revealedClues.clear();
    if (state.activeTab === "drill" && state.drillMode === "scramble") {
      initScramble();
    }
    renderSidebar();
    renderMain();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".mode-tab").forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (tab === "write" && !state.selectedPromptText) {
      state.selectedPromptText = getTopic().prompts[0] || "";
    }
    if (tab === "drill" && state.drillMode === "scramble" && state.scramblePool.length === 0) {
      initScramble();
    }
    if (tab === "flashcards" && state.fcCards.length === 0) {
      buildFlashcardDeck();
    }
    renderMain();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // =========================================================================
  // TAB 1: LEARN 13 TOPICS (3-LEVEL RECALL + 30S MODE + VOCAB LINK + BRIDGES)
  // =========================================================================
  function renderBodyWritingByLevel(bodyObj, bodyKey) {
    if (state.recallLevel === 3) {
      // Level 3: Scaffolded clues (only role badge + first 2-3 words, click to reveal sentence)
      return bodyObj.sentences
        .map((s, idx) => {
          const clueId = `${state.topicId}_${bodyKey}_s${idx}`;
          const shown = state.revealedClues.has(clueId);
          const meta = ROLE_META[s.role] || ROLE_META.explain;
          return `
            <div class="recall-clue-line ${shown ? "shown" : ""}" data-clue-id="${clueId}">
              <span class="meer-pill ${s.role}" style="flex-shrink:0;">${meta.emoji} ${meta.label}</span>
              ${
                shown
                  ? `<span>${esc(s.text)}</span>`
                  : `<span class="recall-clue-starter">${esc(getSentenceStarterClue(s.text))}</span> <span class="recall-clue-mask">(bấm để kiểm tra câu)</span>`
              }
            </div>`;
        })
        .join("");
    }

    const mode = state.recallLevel === 2 ? "cloze" : "highlight";
    return `<p class="writing-text">${bodyObj.sentences
      .map((s, idx) => {
        const meta = ROLE_META[s.role] || ROLE_META.explain;
        const inner = annotateSentence(s.text, bodyObj.vocab, mode, `${state.topicId}_${bodyKey}_s${idx}`);
        return `<span class="sent-span role-${s.role}"><span class="sent-badge">${meta.emoji} ${meta.label}</span>${inner}</span>`;
      })
      .join(" ")}</p>`;
  }

  function renderBodyCard(t, num, bodyObj, bodyKey) {
    const wc = countWords(bodyObj.writing);
    const vocabHtml = bodyObj.vocab
      .map(
        (v) => `
      <div class="vocab-card linked" data-link-vocab="${esc(v.en.toLowerCase())}" title="Bấm để làm sáng từ này trong đoạn Writing phía trên">
        <div>
          <div class="vocab-en">${esc(v.en)}</div>
          <div class="vocab-vi">${esc(v.vi)}</div>
        </div>
        <button type="button" class="vocab-speak" data-speak="${esc(v.en)}" title="Nghe phát âm">🔊</button>
      </div>`
      )
      .join("");

    const structHtml =
      bodyObj.structures && bodyObj.structures.length
        ? `
      <div style="margin-top:14px;">
        <h4 style="margin:0 0 8px;font-family:var(--font-display);font-size:13.5px;color:var(--pink-600);">✨ Cấu trúc dễ áp dụng</h4>
        <div class="starter-chips">
          ${bodyObj.structures
            .map(
              (st) =>
                `<button type="button" class="insert-chip" data-copy="${esc(st)}" title="Bấm để copy">${esc(st)}</button>`
            )
            .join("")}
        </div>
      </div>`
        : "";

    const levelTag =
      state.recallLevel === 1
        ? `Writing mẫu (${wc} từ) • Di chuột lên từ gạch chấm để xem nghĩa`
        : state.recallLevel === 2
        ? `Cấp 2: Bấm vào ô [ nghĩa tiếng Việt ] để kiểm tra từ khóa`
        : `Cấp 3: Tự nói lại cả câu từ khung dẫn, bấm từng dòng để kiểm tra`;

    return `
      <section class="card" id="card_${bodyKey}">
        <div class="card-header">
          <h3 class="card-title">🌸 ${num}. ${esc(bodyObj.title)}</h3>
          <button type="button" class="btn btn-sm" data-goto-scramble="${bodyKey}">
            🧩 Luyện ghép câu đoạn này
          </button>
        </div>

        <div class="logic-flow" aria-label="Chuỗi logic luận điểm">
          <span style="font-size:12px;font-weight:700;color:var(--ink-soft);margin-right:4px;">Luận điểm ${num === 3 ? "1" : "2"}:</span>
          ${renderLogicNodes(bodyObj.logic)}
        </div>

        <div class="body-split">
          <div class="idea-panel">
            <h4>💡 Ý triển khai luận cứ:</h4>
            <ul class="idea-list">
              ${bodyObj.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}
            </ul>
            ${bodyObj.example ? `<div class="idea-example"><strong>🍑 ${esc(bodyObj.example.split(":")[0])}:</strong>${esc(bodyObj.example.slice(bodyObj.example.indexOf(":") + 1))}</div>` : ""}
          </div>

          <div class="writing-box ${state.recallLevel === 1 ? "meer-on" : ""}">
            <div class="writing-box-head">
              <span class="writing-tag">✍️ ${levelTag}</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-sm" data-speak="${esc(bodyObj.writing)}" title="Nghe đọc tiếng Anh">🔊 Nghe</button>
                <button type="button" class="btn btn-sm" data-copy="${esc(bodyObj.writing)}">📋 Copy</button>
              </div>
            </div>
            ${renderBodyWritingByLevel(bodyObj, bodyKey)}
          </div>
        </div>

        <div>
          <h4 style="margin:0 0 6px;font-family:var(--font-display);font-size:13.5px;color:var(--pink-600);">🎀 Từ vựng nên học (${bodyObj.vocab.length} cụm • bấm vào thẻ để tìm vị trí trong bài)</h4>
          <div class="vocab-grid">${vocabHtml}</div>
        </div>
        ${structHtml}
      </section>
    `;
  }

  function renderQuickSheetView(t) {
    const orig = t.originalOutline;
    return `
      <section class="card" style="background:linear-gradient(180deg,#ffffff 0%,#fff9fc 100%);">
        <div class="card-header">
          <h3 class="card-title">⚡ Tóm Tắt 30 Giây – Toàn Bộ Khung Topic ${t.id} Trên 1 Màn Hình</h3>
          <button type="button" class="btn btn-sm" id="btnExitQuickSheet">📖 Quay lại chế độ đầy đủ</button>
        </div>

        <div style="margin-bottom:12px;">
          <strong style="font-family:var(--font-display);font-size:13px;color:var(--pink-600);">🎯 Các dạng đề:</strong>
          <div class="prompts-grid" style="margin-top:6px;">
            ${t.prompts.map((p) => `<button type="button" class="prompt-chip" style="padding:6px 11px;font-size:12.5px;" data-write-prompt="${esc(p)}">${esc(p)}</button>`).join("")}
          </div>
        </div>

        <div style="padding:11px 14px;background:#fff4f9;border-radius:14px;border:1px solid var(--pink-200);margin-bottom:12px;font-size:13.2px;">
          <strong style="color:var(--pink-600);">🎀 Mở bài:</strong> ${esc(t.intro.writing)}
        </div>

        <div class="quick-sheet-grid">
          <div class="quick-sheet-box">
            <h4>💗 ${esc(t.body1.title)}</h4>
            <div class="logic-flow" style="padding:7px 10px;margin-bottom:8px;">${renderLogicNodes(t.body1.logic)}</div>
            <ul class="idea-list" style="font-size:12.5px;">
              ${t.body1.points.map((p) => `<li>${esc(p)}</li>`).join("")}
            </ul>
            ${t.body1.example ? `<div class="idea-example" style="font-size:12.2px;">${esc(t.body1.example)}</div>` : ""}
            <div style="margin-top:8px;font-size:12px;color:var(--pink-600);">
              <strong>Từ khóa:</strong> ${t.body1.vocab.map((v) => esc(v.en)).join(" • ")}
            </div>
          </div>

          <div class="quick-sheet-box">
            <h4>💜 ${esc(t.body2.title)}</h4>
            <div class="logic-flow" style="padding:7px 10px;margin-bottom:8px;">${renderLogicNodes(t.body2.logic)}</div>
            <ul class="idea-list" style="font-size:12.5px;">
              ${t.body2.points.map((p) => `<li>${esc(p)}</li>`).join("")}
            </ul>
            ${t.body2.example ? `<div class="idea-example" style="font-size:12.2px;">${esc(t.body2.example)}</div>` : ""}
            <div style="margin-top:8px;font-size:12px;color:var(--pink-600);">
              <strong>Từ khóa:</strong> ${t.body2.vocab.map((v) => esc(v.en)).join(" • ")}
            </div>
          </div>
        </div>

        <div class="formula-banner">
          <strong>⭐ Công thức học thuộc:</strong>
          <p>${esc(t.conclusion.formula)}</p>
          ${orig && orig.starText ? `<p style="margin-top:5px;font-size:13px;color:var(--pink-600);">${esc(orig.starLabel)} ${esc(orig.starText)}</p>` : ""}
        </div>
      </section>
    `;
  }

  function renderLearnTab() {
    const t = getTopic();
    const st = getStatus(t.id);
    const fullEssay = [t.intro.writing, t.body1.writing, t.body2.writing, t.conclusion.writing].join("\n\n");
    const fullWc = countWords(fullEssay);
    const grp = DATA.groups.find((g) => g.id === t.group);

    const statusBtnClass = st === "mastered" ? "btn-sage" : st === "review" ? "btn-warn" : "btn-primary";
    const statusBtnLabel =
      st === "mastered" ? "🟢 Đã thuộc (bấm để đổi)" : st === "review" ? "🟡 Cần ôn lại (bấm → Đã thuộc)" : "⚪ Chưa học (bấm để đánh dấu)";

    const bridges = TOPIC_BRIDGES[t.id] || [];
    const bridgeHtml = bridges.length
      ? `
      <section class="card" style="padding:16px 20px;">
        <h3 class="card-title" style="font-size:15px;">🔗 Liên kết ý với các Topic liên quan (dùng khi gặp đề kết hợp)</h3>
        <div class="bridge-row">
          ${bridges
            .map((br) => {
              const target = getTopic(br.id);
              return `
                <button type="button" class="bridge-chip" data-jump-topic="${br.id}">
                  <strong>Topic ${target.id}: ${esc(target.titleEn)}</strong><br/>
                  <span>${esc(br.reason)}</span>
                </button>`;
            })
            .join("")}
        </div>
      </section>`
      : "";

    const orig = t.originalOutline;
    const origHtml = orig
      ? `
      <details class="orig-drawer">
        <summary>
          <span>📄 Xem Dàn Ý Gốc 3 Luận Điểm (Phần II file Word – ${esc(orig.title)})</span>
          <span style="font-size:12px;">Bấm mở / đóng ▾</span>
        </summary>
        <div class="orig-drawer-body">
          <div style="margin-bottom:10px;">
            <strong style="color:var(--pink-600);font-size:13px;">Đề gốc:</strong>
            <div style="font-size:13px;margin-top:3px;">${orig.prompts.map((p) => `• ${esc(p)}`).join("<br/>")}</div>
          </div>
          <div style="margin-bottom:10px;">
            <strong style="color:var(--pink-600);font-size:13px;">Introduction gốc:</strong>
            <div style="font-size:13px;margin-top:3px;">${orig.intro.map((p) => `• ${esc(p)}`).join("<br/>")}</div>
          </div>
          <div class="orig-ld-grid">
            ${orig.lds
              .map(
                (ld) => `
              <div class="orig-ld-card">
                <h5>${esc(ld.heading)}</h5>
                <ul>${ld.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ul>
              </div>`
              )
              .join("")}
          </div>
          <div style="margin-top:8px;font-size:13px;">
            <strong style="color:var(--pink-600);">Conclusion gốc:</strong> ${orig.conclusion.map(esc).join(" ")}
          </div>
          ${
            orig.starLabel
              ? `<div class="formula-banner" style="margin-top:10px;"><strong>${esc(orig.starLabel)}</strong><p>${esc(orig.starText)}</p></div>`
              : ""
          }
        </div>
      </details>`
      : "";

    elMain.innerHTML = `
      <!-- Topic Hero Banner -->
      <section class="topic-hero">
        <div class="topic-hero-main">
          <div class="hero-kicker">${grp.emoji} ${esc(grp.name)} • Topic ${t.id} / 13 • Trọn bài gốc ${fullWc} từ</div>
          <h2>${esc(t.titleRaw)}</h2>
          <p class="topic-hero-vi">🌸 ${esc(t.titleVi)}</p>
          <div class="hero-actions">
            <button type="button" class="btn ${statusBtnClass}" id="btnCycleStatus">${statusBtnLabel}</button>
            <button type="button" class="btn" id="btnPracticeWriteTopic">✍️ Luyện viết Topic ${t.id}</button>
            <button type="button" class="btn" data-copy="${esc(fullEssay)}">📋 Copy trọn bài 4 đoạn</button>
          </div>
        </div>
        <div class="hero-polaroid">
          <img src="assets/mascot.jpg" alt="Ảnh trang trí" />
          <span>Topic ${t.id} / 13 🌸</span>
        </div>
      </section>

      <!-- Cognitive Study Toolbar: 3-Level Recall + 30s Quick Sheet -->
      <div class="study-toolbar">
        <div class="study-toolbar-row">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-family:var(--font-display);font-weight:700;font-size:12.5px;color:var(--ink);">🧠 Chế độ học chủ động:</span>
            <div class="segmented-control" role="group" aria-label="Cấp độ ghi nhớ">
              <button type="button" class="seg-btn ${!state.quickSheetMode && state.recallLevel === 1 ? "active" : ""}" data-recall-level="1">
                Cấp 1: Đọc màu M–E–E–R
              </button>
              <button type="button" class="seg-btn ${!state.quickSheetMode && state.recallLevel === 2 ? "active" : ""}" data-recall-level="2">
                Cấp 2: Điền từ khóa (Cloze)
              </button>
              <button type="button" class="seg-btn ${!state.quickSheetMode && state.recallLevel === 3 ? "active" : ""}" data-recall-level="3">
                Cấp 3: Tự nhẩm từng câu
              </button>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${state.quickSheetMode ? "btn-primary" : ""}" id="btnToggleQuickSheet">
              ${state.quickSheetMode ? "⚡ Đang xem Tóm tắt 30s" : "⚡ Tóm tắt 30 giây"}
            </button>
            ${
              !state.quickSheetMode && state.recallLevel === 2
                ? `<button type="button" class="btn btn-sm" id="btnRevealAllCloze">👁️ Lật / Ẩn tất cả ô</button>`
                : ""
            }
            ${
              !state.quickSheetMode && state.recallLevel === 3
                ? `<button type="button" class="btn btn-sm" id="btnRevealAllClues">👁️ Hiện / Ẩn tất cả câu</button>`
                : ""
            }
          </div>
        </div>

        <div class="meer-legend">
          <span class="meer-pill main">💗 Luận điểm</span>
          <span class="meer-pill explain">💜 Luận cứ / Giải thích</span>
          <span class="meer-pill example">🍑 Ví dụ</span>
          <span class="meer-pill result">🍀 Kết quả</span>
          <span class="kbd-hint" style="margin-left:auto;">
            Phím tắt: <span class="kbd-key">1</span><span class="kbd-key">2</span><span class="kbd-key">3</span> đổi cấp • <span class="kbd-key">←</span><span class="kbd-key">→</span> chuyển topic
          </span>
        </div>
      </div>

      ${
        state.quickSheetMode
          ? renderQuickSheetView(t)
          : `
        <!-- 1. Prompts -->
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">🎯 1. Các dạng đề có thể gặp</h3>
            <span style="font-size:12px;color:var(--ink-muted);">Bấm vào bất kỳ đề nào để mở Phòng Luyện Viết ngay</span>
          </div>
          <div class="prompts-grid">
            ${t.prompts
              .map(
                (p) => `
              <button type="button" class="prompt-chip" data-write-prompt="${esc(p)}">
                <span>${esc(p)}</span>
                <span class="try-tag">Viết thử →</span>
              </button>`
              )
              .join("")}
          </div>
        </section>

        <!-- 2. Introduction -->
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">🎀 2. Introduction – Mở bài chung</h3>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm" data-speak="${esc(t.intro.writing)}">🔊 Nghe</button>
              <button type="button" class="btn btn-sm" data-copy="${esc(t.intro.writing)}">📋 Copy</button>
            </div>
          </div>
          <div class="writing-box">
            <p class="writing-text">${esc(t.intro.writing)}</p>
          </div>
          ${
            t.intro.adaptations && t.intro.adaptations.length
              ? `
            <div style="margin-top:12px;padding:12px 14px;background:#fff8fb;border-radius:14px;border:1px solid var(--pink-200);">
              <strong style="font-family:var(--font-display);font-size:13px;color:var(--pink-600);">🔄 Cách thay đổi theo đề:</strong>
              <ul class="idea-list" style="margin-top:6px;">
                ${t.intro.adaptations.map((a) => `<li>${esc(a)}</li>`).join("")}
              </ul>
            </div>`
              : ""
          }
        </section>

        <!-- 3. Body 1 & 4. Body 2 -->
        ${renderBodyCard(t, 3, t.body1, "body1")}
        ${renderBodyCard(t, 4, t.body2, "body2")}

        <!-- 5. Conclusion -->
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">🍀 5. Conclusion – Kết bài & Công thức học thuộc</h3>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm" data-speak="${esc(t.conclusion.writing)}">🔊 Nghe</button>
              <button type="button" class="btn btn-sm" data-copy="${esc(t.conclusion.writing)}">📋 Copy</button>
            </div>
          </div>
          <div class="writing-box">
            <p class="writing-text">${esc(t.conclusion.writing)}</p>
          </div>
          ${
            t.conclusion.formula
              ? `<div class="formula-banner"><strong>⭐ Công thức học thuộc nhanh:</strong><p>${esc(t.conclusion.formula)}</p></div>`
              : ""
          }
        </section>

        <!-- Collapsible Original 3-LD Outline (Part II of Word file) -->
        ${origHtml}
      `
      }

      <!-- Cross-Topic Idea Bridges -->
      ${bridgeHtml}

      <!-- Bottom Prev/Next Nav -->
      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:8px;">
        <button type="button" class="btn" id="btnPrevTopic" ${t.id <= 1 ? "disabled style='opacity:0.45'" : ""}>← Topic trước</button>
        <button type="button" class="btn btn-primary" id="btnNextTopic" ${t.id >= 13 ? "disabled style='opacity:0.45'" : ""}>Topic tiếp theo →</button>
      </div>
    `;

    // Bind Learn Tab Events
    document.getElementById("btnCycleStatus").addEventListener("click", () => cycleTopicStatus(t.id));
    document.getElementById("btnPracticeWriteTopic").addEventListener("click", () => {
      state.selectedPromptText = t.prompts[0] || "";
      switchTab("write");
    });

    elMain.querySelectorAll("[data-recall-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quickSheetMode = false;
        state.recallLevel = Number(btn.dataset.recallLevel);
        renderLearnTab();
      });
    });

    document.getElementById("btnToggleQuickSheet").addEventListener("click", () => {
      state.quickSheetMode = !state.quickSheetMode;
      renderLearnTab();
    });
    const exitQuick = document.getElementById("btnExitQuickSheet");
    if (exitQuick) {
      exitQuick.addEventListener("click", () => {
        state.quickSheetMode = false;
        renderLearnTab();
      });
    }

    // Level 2 Cloze Blank clicks
    elMain.querySelectorAll("[data-cloze-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.clozeId;
        if (state.revealedCloze.has(cid)) state.revealedCloze.delete(cid);
        else state.revealedCloze.add(cid);
        renderLearnTab();
      });
    });
    const revAllCloze = document.getElementById("btnRevealAllCloze");
    if (revAllCloze) {
      revAllCloze.addEventListener("click", () => {
        const allIds = Array.from(elMain.querySelectorAll("[data-cloze-id]")).map((b) => b.dataset.clozeId);
        const allShown = allIds.length > 0 && allIds.every((id) => state.revealedCloze.has(id));
        if (allShown) allIds.forEach((id) => state.revealedCloze.delete(id));
        else allIds.forEach((id) => state.revealedCloze.add(id));
        renderLearnTab();
      });
    }

    // Level 3 Clue Line clicks
    elMain.querySelectorAll("[data-clue-id]").forEach((line) => {
      line.addEventListener("click", () => {
        const id = line.dataset.clueId;
        if (state.revealedClues.has(id)) state.revealedClues.delete(id);
        else state.revealedClues.add(id);
        renderLearnTab();
      });
    });
    const revAllClues = document.getElementById("btnRevealAllClues");
    if (revAllClues) {
      revAllClues.addEventListener("click", () => {
        const allIds = Array.from(elMain.querySelectorAll("[data-clue-id]")).map((el) => el.dataset.clueId);
        const allShown = allIds.length > 0 && allIds.every((id) => state.revealedClues.has(id));
        if (allShown) allIds.forEach((id) => state.revealedClues.delete(id));
        else allIds.forEach((id) => state.revealedClues.add(id));
        renderLearnTab();
      });
    }

    // Interactive Vocab Card ↔ Writing Paragraph pulse highlight
    elMain.querySelectorAll("[data-link-vocab]").forEach((card) => {
      card.addEventListener("click", () => {
        const vKey = card.dataset.linkVocab;
        elMain.querySelectorAll(".vocab-card.active-link").forEach((c) => c.classList.remove("active-link"));
        elMain.querySelectorAll(".vocab-hit.pulse").forEach((h) => h.classList.remove("pulse"));
        card.classList.add("active-link");
        const hits = elMain.querySelectorAll(`.vocab-hit[data-vocab-key="${CSS.escape(vKey)}"]`);
        if (hits.length > 0) {
          hits.forEach((h) => h.classList.add("pulse"));
          hits[0].scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => hits.forEach((h) => h.classList.remove("pulse")), 2600);
        } else {
          showToast(`Cụm "${vKey}" có thể dùng mở rộng thêm trong đoạn viết.`);
        }
      });
    });

    elMain.querySelectorAll("[data-write-prompt]").forEach((b) => {
      b.addEventListener("click", () => {
        state.selectedPromptText = b.dataset.writePrompt;
        switchTab("write");
      });
    });
    elMain.querySelectorAll("[data-goto-scramble]").forEach((b) => {
      b.addEventListener("click", () => {
        state.drillMode = "scramble";
        state.drillBody = b.dataset.gotoScramble;
        initScramble();
        switchTab("drill");
      });
    });
    elMain.querySelectorAll("[data-jump-topic]").forEach((b) => {
      b.addEventListener("click", () => selectTopic(Number(b.dataset.jumpTopic)));
    });

    const prevBtn = document.getElementById("btnPrevTopic");
    const nextBtn = document.getElementById("btnNextTopic");
    if (prevBtn && t.id > 1) prevBtn.addEventListener("click", () => selectTopic(t.id - 1));
    if (nextBtn && t.id < 13) nextBtn.addEventListener("click", () => selectTopic(t.id + 1));

    bindGlobalActionButtons();
  }

  // =========================================================================
  // TAB 2: SMART WRITING STUDIO (LIVE CHECKLIST + AUTO-TRACKED COLLOCATIONS)
  // =========================================================================
  function getDraft(topicId) {
    return state.drafts[topicId] || { intro: "", body1: "", body2: "", conclusion: "" };
  }
  function saveDraft(topicId, draft) {
    state.drafts[topicId] = draft;
    saveJSON(STORAGE_KEYS.drafts, state.drafts);
  }
  function formatTimer(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function evaluateDraftChecks(draft, allVocab) {
    const wIntro = countWords(draft.intro);
    const wB1 = countWords(draft.body1);
    const wB2 = countWords(draft.body2);
    const wConc = countWords(draft.conclusion);
    const tot = wIntro + wB1 + wB2 + wConc;
    const joinedLower = `${draft.intro} ${draft.body1} ${draft.body2} ${draft.conclusion}`.toLowerCase();

    const hasIntro = wIntro >= 25;
    const hasB1Ex = wB1 >= 55 && /(for example|for instance|such as)/i.test(draft.body1);
    const hasB2Res = wB2 >= 55 && /(therefore|as a result|consequently|in the long term)/i.test(draft.body2);
    const hasConc = wConc >= 20 && /(in conclusion|to sum up|overall)/i.test(draft.conclusion);
    const inRange = tot >= 250 && tot <= 350;

    const usedSet = new Set();
    allVocab.forEach((v) => {
      if (joinedLower.includes(v.en.toLowerCase())) {
        usedSet.add(v.en.toLowerCase());
      }
    });

    return { wIntro, wB1, wB2, wConc, tot, hasIntro, hasB1Ex, hasB2Res, hasConc, inRange, usedSet };
  }

  function renderWriteTab() {
    const t = getTopic();
    const draft = getDraft(t.id);
    if (!state.selectedPromptText || !t.prompts.includes(state.selectedPromptText)) {
      state.selectedPromptText = t.prompts[0] || "";
    }

    const allVocab = [...t.body1.vocab, ...t.body2.vocab];
    const allStructs = [...(t.body1.structures || []), ...(t.body2.structures || [])];
    const ck = evaluateDraftChecks(draft, allVocab);
    const pct = Math.min(100, Math.round((ck.tot / 300) * 100));
    const wcClass = ck.inRange ? "good" : ck.tot > 350 ? "high" : "low";
    const wcLabel = ck.inRange
      ? "Đạt chuẩn 250–350 từ"
      : ck.tot > 350
      ? "Hơi dài (>350 từ)"
      : `Cần thêm ~${Math.max(0, 250 - ck.tot)} từ`;

    elMain.innerHTML = `
      <div class="studio-topbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <select class="pink-select" id="studioTopicSelect" aria-label="Chọn topic">
            ${DATA.topics.map((x) => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>Topic ${x.id}: ${esc(x.titleEn)}</option>`).join("")}
          </select>
          <div class="timer-pill">
            <span>⏱️</span>
            <span id="timerDisplay">${formatTimer(state.timerSeconds)}</span>
            <button type="button" class="btn btn-sm" id="btnTimerToggle">${state.timerRunning ? "⏸️" : "▶️"}</button>
            <button type="button" class="btn btn-sm" id="btnTimerReset" title="Đặt lại 35 phút">↺</button>
          </div>
        </div>

        <div class="wc-meter">
          <div class="wc-meter-head">
            <span>Tổng số từ: <strong id="totalWcNum">${ck.tot}</strong> / 250–350</span>
            <span class="wc-status ${wcClass}" id="totalWcStatus">${wcLabel}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="totalWcBar" style="width:${pct}%"></div>
          </div>
        </div>
      </div>

      <!-- Live Smart Exam Structure Checklist -->
      <div class="check-strip" id="liveCheckStrip">
        <span class="check-badge ${ck.hasIntro ? "pass" : ""}" id="ck_intro">${ck.hasIntro ? "✓" : "○"} Mở bài (≥25 từ)</span>
        <span class="check-badge ${ck.hasB1Ex ? "pass" : ""}" id="ck_b1">${ck.hasB1Ex ? "✓" : "○"} Body 1 (≥55 từ + Ví dụ)</span>
        <span class="check-badge ${ck.hasB2Res ? "pass" : ""}" id="ck_b2">${ck.hasB2Res ? "✓" : "○"} Body 2 (≥55 từ + Kết quả)</span>
        <span class="check-badge ${ck.hasConc ? "pass" : ""}" id="ck_conc">${ck.hasConc ? "✓" : "○"} Kết bài (In conclusion...)</span>
        <span class="check-badge ${ck.inRange ? "pass" : ""}" id="ck_range">${ck.inRange ? "✓" : "○"} Độ dài 250–350 từ</span>
      </div>

      <!-- Prompt Selection Bar -->
      <div class="card" style="padding:14px 18px;">
        <div style="font-family:var(--font-display);font-weight:700;font-size:13px;color:var(--pink-600);margin-bottom:8px;">
          🎯 Đề đang luyện viết (bấm đổi đề khác của Topic ${t.id}):
        </div>
        <div class="prompts-grid">
          ${t.prompts
            .map(
              (p) => `
            <button type="button" class="prompt-chip ${p === state.selectedPromptText ? "btn-primary" : ""}" style="${p === state.selectedPromptText ? "background:linear-gradient(135deg,#ec4899,#fb7185);color:#fff;border-color:transparent;" : ""}" data-select-prompt="${esc(p)}">
              ${esc(p)}
            </button>`
            )
            .join("")}
        </div>
      </div>

      <div class="studio-layout">
        <div>
          ${[
            { key: "intro", title: "🎀 1. Introduction – Mở bài chung", hint: "Mục tiêu ~35–55 từ: Nêu bối cảnh + 2 hướng triển khai.", wc: ck.wIntro, val: draft.intro },
            { key: "body1", title: `💗 2. ${t.body1.title}`, hint: "Mục tiêu ~75–110 từ: Luận điểm → Giải thích → Ví dụ (For example...) → Kết quả.", wc: ck.wB1, val: draft.body1 },
            { key: "body2", title: `💜 3. ${t.body2.title}`, hint: "Mục tiêu ~75–110 từ: Luận điểm → Giải thích → Ví dụ → Kết quả (Therefore/As a result...).", wc: ck.wB2, val: draft.body2 },
            { key: "conclusion", title: "🍀 4. Conclusion – Kết bài", hint: "Mục tiêu ~30–50 từ: Bắt đầu bằng In conclusion, tóm gọn 2 Body + khuyến nghị.", wc: ck.wConc, val: draft.conclusion },
          ]
            .map(
              (sec) => `
            <div class="studio-box">
              <div class="studio-box-head">
                <span class="studio-box-title">${esc(sec.title)}</span>
                <span class="studio-box-wc" id="wc_${sec.key}">${sec.wc} từ</span>
              </div>
              <div style="font-size:12px;color:var(--ink-muted);margin-bottom:7px;">${sec.hint}</div>
              <div class="starter-chips">
                ${STARTER_CHIPS[sec.key]
                  .map(
                    (st) =>
                      `<button type="button" class="starter-chip" data-insert-field="${sec.key}" data-insert-text="${esc(st)}">+ ${esc(st)}</button>`
                  )
                  .join("")}
              </div>
              <textarea class="studio-textarea" id="ta_${sec.key}" data-field="${sec.key}" placeholder="Gõ đoạn ${sec.key} của bạn tại đây (tự động lưu)...">${esc(sec.val)}</textarea>
            </div>`
            )
            .join("")}

          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
            <button type="button" class="btn btn-primary" id="btnCopyFullDraft">📋 Copy toàn bộ bài viết</button>
            <button type="button" class="btn" id="btnToggleCompare">
              ${state.showModelCompare ? "🙈 Ẩn bài mẫu file Word" : "👀 Đối chiếu với Bài Mẫu file Word"}
            </button>
            <button type="button" class="btn" id="btnClearDraft">🗑️ Xóa nháp Topic ${t.id}</button>
          </div>

          ${
            state.showModelCompare
              ? `
            <div class="card" style="background:#fff9fc;border-color:var(--pink-400);">
              <div class="card-header">
                <h3 class="card-title">👀 Bài Mẫu Nguyên Văn Trong File Word (Topic ${t.id})</h3>
                <button type="button" class="btn btn-sm" data-copy="${esc([t.intro.writing, t.body1.writing, t.body2.writing, t.conclusion.writing].join("\n\n"))}">📋 Copy bài mẫu</button>
              </div>
              <p style="font-size:13.5px;margin:0 0 10px;"><strong>[Introduction]</strong> ${esc(t.intro.writing)}</p>
              <p style="font-size:13.5px;margin:0 0 10px;"><strong>[Body 1]</strong> ${esc(t.body1.writing)}</p>
              <p style="font-size:13.5px;margin:0 0 10px;"><strong>[Body 2]</strong> ${esc(t.body2.writing)}</p>
              <p style="font-size:13.5px;margin:0;"><strong>[Conclusion]</strong> ${esc(t.conclusion.writing)}</p>
            </div>`
              : ""
          }
        </div>

        <!-- RIGHT: Sticky Argument & Live Auto-Tracked Collocation Panel -->
        <aside class="studio-helper">
          <div class="card" style="padding:16px 18px;">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
              <img src="assets/mascot.jpg" alt="" class="toast-avatar" style="width:42px;height:42px;" />
              <div>
                <div style="font-family:var(--font-display);font-weight:700;font-size:14.5px;color:var(--pink-600);">Sổ Tay Luận Điểm – Từ Vựng</div>
                <div style="font-size:11.5px;color:var(--ink-muted);">
                  Đã dùng: <strong id="usedVocabCount" style="color:var(--sage-tx);">${ck.usedSet.size} / ${allVocab.length}</strong> từ vựng của Topic
                </div>
              </div>
            </div>

            <div style="margin-bottom:12px;">
              <div style="font-family:var(--font-display);font-weight:700;font-size:12.5px;color:var(--meer-main-tx);margin-bottom:4px;">💗 Body 1: ${esc(t.body1.logic)}</div>
              <ul class="idea-list" style="font-size:12.3px;">
                ${t.body1.points.map((p) => `<li>${esc(p)}</li>`).join("")}
                ${t.body1.example ? `<li><strong>${esc(t.body1.example)}</strong></li>` : ""}
              </ul>
            </div>

            <div style="margin-bottom:12px;">
              <div style="font-family:var(--font-display);font-weight:700;font-size:12.5px;color:var(--meer-exp-tx);margin-bottom:4px;">💜 Body 2: ${esc(t.body2.logic)}</div>
              <ul class="idea-list" style="font-size:12.3px;">
                ${t.body2.points.map((p) => `<li>${esc(p)}</li>`).join("")}
                ${t.body2.example ? `<li><strong>${esc(t.body2.example)}</strong></li>` : ""}
              </ul>
            </div>

            ${
              t.originalOutline && t.originalOutline.starText
                ? `<div class="formula-banner" style="margin:0 0 12px;padding:10px 12px;"><strong>${esc(t.originalOutline.starLabel)}</strong><p style="font-size:12.5px;">${esc(t.originalOutline.starText)}</p></div>`
                : ""
            }

            <div>
              <div style="font-family:var(--font-display);font-weight:700;font-size:12.5px;color:var(--pink-600);margin-bottom:6px;">✨ Bấm chèn nhanh (tự đổi xanh ✓ khi đã dùng):</div>
              <div id="studioVocabChips">
                ${allVocab
                  .map(
                    (v) =>
                      `<button type="button" class="insert-chip ${ck.usedSet.has(v.en.toLowerCase()) ? "used" : ""}" data-insert-active="${esc(v.en)}" data-vkey="${esc(v.en.toLowerCase())}" title="${esc(v.vi)}">${esc(v.en)}</button>`
                  )
                  .join("")}
              </div>
            </div>

            ${
              allStructs.length
                ? `<div style="margin-top:10px;">
                    <div style="font-family:var(--font-display);font-weight:700;font-size:12.5px;color:var(--pink-600);margin-bottom:6px;">🧩 Cấu trúc:</div>
                    <div>${allStructs.map((s) => `<button type="button" class="insert-chip" data-insert-active="${esc(s)}">+ ${esc(s)}</button>`).join("")}</div>
                  </div>`
                : ""
            }
          </div>
        </aside>
      </div>
    `;

    document.getElementById("studioTopicSelect").addEventListener("change", (e) => {
      selectTopic(Number(e.target.value));
    });
    elMain.querySelectorAll("[data-select-prompt]").forEach((b) => {
      b.addEventListener("click", () => {
        state.selectedPromptText = b.dataset.selectPrompt;
        renderWriteTab();
      });
    });

    function insertIntoTextarea(fieldKey, snippet) {
      const ta = document.getElementById(`ta_${fieldKey}`);
      if (!ta) return;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      const before = ta.value.slice(0, start);
      const after = ta.value.slice(end);
      const padLeft = before.length > 0 && !/\s$/.test(before) ? " " : "";
      const padRight = after.length === 0 || !/^\s/.test(after) ? " " : "";
      ta.value = before + padLeft + snippet + padRight + after;
      const newPos = (before + padLeft + snippet + padRight).length;
      ta.focus();
      ta.setSelectionRange(newPos, newPos);
      ta.dispatchEvent(new Event("input"));
    }

    function updateBadge(id, passed, label) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("pass", passed);
      el.textContent = `${passed ? "✓" : "○"} ${label}`;
    }

    elMain.querySelectorAll(".studio-textarea").forEach((ta) => {
      ta.addEventListener("focus", () => {
        state.activeField = ta.dataset.field;
      });
      ta.addEventListener("input", () => {
        const cur = getDraft(t.id);
        cur[ta.dataset.field] = ta.value;
        saveDraft(t.id, cur);

        const live = evaluateDraftChecks(cur, allVocab);
        document.getElementById(`wc_${ta.dataset.field}`).textContent = `${countWords(ta.value)} từ`;
        document.getElementById("totalWcNum").textContent = String(live.tot);
        document.getElementById("totalWcBar").style.width = `${Math.min(100, Math.round((live.tot / 300) * 100))}%`;

        const stEl = document.getElementById("totalWcStatus");
        if (live.inRange) {
          stEl.className = "wc-status good";
          stEl.textContent = "Đạt chuẩn 250–350 từ";
          if (!state.celebratedWordGoal) {
            state.celebratedWordGoal = true;
            showToast("Đã đạt độ dài 250–350 từ.");
          }
        } else if (live.tot > 350) {
          stEl.className = "wc-status high";
          stEl.textContent = "Hơi dài (>350 từ)";
        } else {
          stEl.className = "wc-status low";
          stEl.textContent = `Cần thêm ~${250 - live.tot} từ`;
        }

        // Update Live Structure Checklist & Used Collocation Chips
        updateBadge("ck_intro", live.hasIntro, "Mở bài (≥25 từ)");
        updateBadge("ck_b1", live.hasB1Ex, "Body 1 (≥55 từ + Ví dụ)");
        updateBadge("ck_b2", live.hasB2Res, "Body 2 (≥55 từ + Kết quả)");
        updateBadge("ck_conc", live.hasConc, "Kết bài (In conclusion...)");
        updateBadge("ck_range", live.inRange, "Độ dài 250–350 từ");

        const usedCountEl = document.getElementById("usedVocabCount");
        if (usedCountEl) usedCountEl.textContent = `${live.usedSet.size} / ${allVocab.length}`;
        document.querySelectorAll("#studioVocabChips [data-vkey]").forEach((chip) => {
          chip.classList.toggle("used", live.usedSet.has(chip.dataset.vkey));
        });
      });
    });

    elMain.querySelectorAll("[data-insert-field]").forEach((b) => {
      b.addEventListener("click", () => {
        state.activeField = b.dataset.insertField;
        insertIntoTextarea(b.dataset.insertField, b.dataset.insertText);
      });
    });
    elMain.querySelectorAll("[data-insert-active]").forEach((b) => {
      b.addEventListener("click", () => {
        insertIntoTextarea(state.activeField || "body1", b.dataset.insertActive);
      });
    });

    document.getElementById("btnCopyFullDraft").addEventListener("click", () => {
      const cur = getDraft(t.id);
      const joined = [cur.intro, cur.body1, cur.body2, cur.conclusion].filter((x) => x.trim()).join("\n\n");
      if (!joined) {
        showToast("Chưa có nội dung để copy.");
        return;
      }
      copyText(joined, "Đã copy toàn bộ bài Essay.");
    });
    document.getElementById("btnToggleCompare").addEventListener("click", () => {
      state.showModelCompare = !state.showModelCompare;
      renderWriteTab();
    });
    document.getElementById("btnClearDraft").addEventListener("click", () => {
      saveDraft(t.id, { intro: "", body1: "", body2: "", conclusion: "" });
      state.celebratedWordGoal = false;
      showToast(`Đã xóa nháp Topic ${t.id}`);
      renderWriteTab();
    });

    document.getElementById("btnTimerToggle").addEventListener("click", () => {
      if (state.timerRunning) {
        clearInterval(state.timerHandle);
        state.timerRunning = false;
      } else {
        state.timerRunning = true;
        state.timerHandle = setInterval(() => {
          if (state.timerSeconds > 0) {
            state.timerSeconds -= 1;
            const d = document.getElementById("timerDisplay");
            if (d) d.textContent = formatTimer(state.timerSeconds);
          } else {
            clearInterval(state.timerHandle);
            state.timerRunning = false;
            showToast("Hết 35 phút.");
          }
        }, 1000);
      }
      renderWriteTab();
    });
    document.getElementById("btnTimerReset").addEventListener("click", () => {
      clearInterval(state.timerHandle);
      state.timerRunning = false;
      state.timerSeconds = 35 * 60;
      renderWriteTab();
    });

    bindGlobalActionButtons();
  }

  // =========================================================================
  // TAB 3: ARGUMENT BUILDER DRILL
  // =========================================================================
  function initScramble() {
    const t = getTopic();
    const b = t[state.drillBody];
    const orig = b.sentences.map((s, idx) => ({ ...s, origIdx: idx }));
    let shuffled = shuffleArray(orig);
    if (shuffled.length > 1 && shuffled.every((x, i) => x.origIdx === i)) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    state.scramblePool = shuffled;
    state.scramblePlaced = new Array(orig.length).fill(null);
    state.scrambleChecked = false;
  }

  function renderDrillTab() {
    const t = getTopic();
    let bodyHtml = "";

    if (state.drillMode === "scramble") {
      if (state.scramblePool.length === 0) initScramble();
      const b = t[state.drillBody];
      const usedSet = new Set(state.scramblePlaced.filter(Boolean).map((x) => x.origIdx));
      const allFilled = state.scramblePlaced.every(Boolean);

      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🧩 Luyện Sắp Xếp Câu Chuẩn M–E–E–R</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <select class="pink-select" id="drillTopicSel">
                ${DATA.topics.map((x) => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>Topic ${x.id}: ${esc(x.titleEn)}</option>`).join("")}
              </select>
              <button type="button" class="btn btn-sm ${state.drillBody === "body1" ? "btn-primary" : ""}" data-switch-body="body1">Body 1</button>
              <button type="button" class="btn btn-sm ${state.drillBody === "body2" ? "btn-primary" : ""}" data-switch-body="body2">Body 2</button>
              <button type="button" class="btn btn-sm" id="btnRandomScramble">🎲 Ngẫu nhiên</button>
            </div>
          </div>

          <div class="logic-flow">
            <span style="font-size:12px;font-weight:700;color:var(--ink-soft);">Gợi ý chuỗi logic:</span>
            ${renderLogicNodes(b.logic)}
          </div>

          <p style="font-size:13px;color:var(--ink-soft);margin:0 0 10px;">
            Bấm lần lượt các câu bị xáo trộn bên dưới để xếp thành đoạn <strong>${esc(b.title)}</strong> hoàn chỉnh (bấm vào ô đã điền để gỡ ra):
          </p>

          <div class="scramble-zone">
            ${state.scramblePlaced
              .map((item, slotIdx) => {
                const targetRole = b.sentences[slotIdx].role;
                const rm = ROLE_META[targetRole];
                let statusCls = "";
                if (state.scrambleChecked && item) {
                  statusCls = item.origIdx === slotIdx ? "correct" : "wrong";
                }
                return `
                  <div class="scramble-slot ${item ? "filled" : ""} ${statusCls}" data-unplace="${slotIdx}">
                    <span class="meer-pill ${targetRole}" style="flex-shrink:0;">Câu ${slotIdx + 1} • ${rm.emoji} ${rm.label}</span>
                    <span>${item ? esc(item.text) : '<em style="color:var(--ink-muted);">Bấm chọn câu phù hợp bên dưới...</em>'}</span>
                  </div>`;
              })
              .join("")}
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 16px;">
            <button type="button" class="btn btn-primary" id="btnCheckScramble" ${!allFilled ? "disabled style='opacity:0.5'" : ""}>✨ Kiểm tra thứ tự</button>
            <button type="button" class="btn" id="btnResetScramble">↺ Xếp lại từ đầu</button>
            <button type="button" class="btn" id="btnShowScrambleAns">👀 Xem đáp án đúng</button>
          </div>

          <h4 style="margin:0 0 8px;font-family:var(--font-display);font-size:13.5px;color:var(--pink-600);">Các câu đang bị xáo trộn:</h4>
          <div class="scramble-zone">
            ${state.scramblePool
              .map(
                (item, poolIdx) => `
              <button type="button" class="scramble-option" data-place-pool="${poolIdx}" ${usedSet.has(item.origIdx) ? "disabled" : ""}>
                ${esc(item.text)}
              </button>`
              )
              .join("")}
          </div>
        </div>
      `;
    } else {
      const item = state.speedList[state.speedPromptIdx % state.speedList.length];
      const matched = getTopic(item.topicId);
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">⚡ Luyện Phản Xạ: Đọc Đề → Bật Nhanh 2 Body (${state.speedList.length} đề gốc)</h3>
            <span class="fc-meta">Đề ${(state.speedPromptIdx % state.speedList.length) + 1} / ${state.speedList.length}</span>
          </div>

          <div class="speed-prompt-box">
            <span class="brand-badge">🎯 Gặp đề này trong phòng thi, bạn dùng Topic nào & 2 Body gì?</span>
            <h3>“${esc(item.prompt)}”</h3>
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
            <button type="button" class="btn btn-primary" id="btnToggleSpeedReveal">
              ${state.speedRevealed ? "🙈 Ẩn đáp án" : "🎀 Lật Đáp Án (Topic + 2 Body)"}
            </button>
            <button type="button" class="btn" id="btnNextSpeedPrompt">🎲 Đổi đề ngẫu nhiên khác</button>
            <button type="button" class="btn" id="btnWriteSpeedPrompt">✍️ Viết thử đề này</button>
          </div>

          ${
            state.speedRevealed
              ? `
            <div style="background:#fff9fc;border:1.5px solid var(--pink-300);border-radius:18px;padding:18px 20px;">
              <div style="font-family:var(--font-display);font-weight:700;font-size:16px;color:var(--pink-600);margin-bottom:4px;">
                ✅ ${esc(matched.titleRaw)} — ${esc(matched.titleVi)}
              </div>
              <p style="font-size:13.2px;margin:6px 0 12px;"><strong>Mở bài chung:</strong> ${esc(matched.intro.writing)}</p>
              <div class="body-split" style="margin-bottom:10px;">
                <div class="idea-panel">
                  <h4>💗 ${esc(matched.body1.title)}</h4>
                  <div style="font-size:12.5px;font-weight:700;color:var(--pink-600);margin-bottom:6px;">${esc(matched.body1.logic)}</div>
                  <ul class="idea-list">${matched.body1.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
                  ${matched.body1.example ? `<div class="idea-example">${esc(matched.body1.example)}</div>` : ""}
                </div>
                <div class="idea-panel">
                  <h4>💜 ${esc(matched.body2.title)}</h4>
                  <div style="font-size:12.5px;font-weight:700;color:var(--pink-600);margin-bottom:6px;">${esc(matched.body2.logic)}</div>
                  <ul class="idea-list">${matched.body2.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
                  ${matched.body2.example ? `<div class="idea-example">${esc(matched.body2.example)}</div>` : ""}
                </div>
              </div>
              <div class="formula-banner"><strong>⭐ Công thức học thuộc:</strong><p>${esc(matched.conclusion.formula)}</p></div>
            </div>`
              : ""
          }
        </div>
      `;
    }

    elMain.innerHTML = `
      <div class="submode-bar">
        <button type="button" class="btn ${state.drillMode === "scramble" ? "btn-primary" : ""}" data-drill-mode="scramble">
          🧩 Ghép thứ tự câu M–E–E–R
        </button>
        <button type="button" class="btn ${state.drillMode === "speed" ? "btn-primary" : ""}" data-drill-mode="speed">
          ⚡ Phản xạ Đọc Đề → Bật 2 Body (55 đề)
        </button>
      </div>
      ${bodyHtml}
    `;

    elMain.querySelectorAll("[data-drill-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        state.drillMode = b.dataset.drillMode;
        if (state.drillMode === "scramble") initScramble();
        else {
          state.speedPromptIdx = Math.floor(Math.random() * state.speedList.length);
          state.speedRevealed = false;
        }
        renderDrillTab();
      });
    });

    if (state.drillMode === "scramble") {
      document.getElementById("drillTopicSel").addEventListener("change", (e) => {
        state.topicId = Number(e.target.value);
        initScramble();
        renderSidebar();
        renderDrillTab();
      });
      elMain.querySelectorAll("[data-switch-body]").forEach((b) => {
        b.addEventListener("click", () => {
          state.drillBody = b.dataset.switchBody;
          initScramble();
          renderDrillTab();
        });
      });
      document.getElementById("btnRandomScramble").addEventListener("click", () => {
        state.topicId = 1 + Math.floor(Math.random() * 13);
        state.drillBody = Math.random() < 0.5 ? "body1" : "body2";
        initScramble();
        renderSidebar();
        renderDrillTab();
      });
      elMain.querySelectorAll("[data-place-pool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.scramblePool[Number(btn.dataset.placePool)];
          const emptyIdx = state.scramblePlaced.findIndex((x) => x === null);
          if (emptyIdx !== -1) {
            state.scramblePlaced[emptyIdx] = item;
            state.scrambleChecked = false;
            renderDrillTab();
          }
        });
      });
      elMain.querySelectorAll("[data-unplace]").forEach((slot) => {
        slot.addEventListener("click", () => {
          const idx = Number(slot.dataset.unplace);
          if (state.scramblePlaced[idx]) {
            state.scramblePlaced[idx] = null;
            state.scrambleChecked = false;
            renderDrillTab();
          }
        });
      });
      document.getElementById("btnCheckScramble").addEventListener("click", () => {
        state.scrambleChecked = true;
        const okCount = state.scramblePlaced.filter((x, i) => x && x.origIdx === i).length;
        if (okCount === state.scramblePlaced.length) {
          showToast("Đúng thứ tự 100% (M–E–E–R).");
        } else {
          showToast(`Đúng ${okCount}/${state.scramblePlaced.length} câu.`);
        }
        renderDrillTab();
      });
      document.getElementById("btnResetScramble").addEventListener("click", () => {
        state.scramblePlaced = new Array(state.scramblePool.length).fill(null);
        state.scrambleChecked = false;
        renderDrillTab();
      });
      document.getElementById("btnShowScrambleAns").addEventListener("click", () => {
        const b = getTopic()[state.drillBody];
        state.scramblePlaced = b.sentences.map((s, idx) => ({ ...s, origIdx: idx }));
        state.scrambleChecked = true;
        renderDrillTab();
      });
    } else {
      document.getElementById("btnToggleSpeedReveal").addEventListener("click", () => {
        state.speedRevealed = !state.speedRevealed;
        renderDrillTab();
      });
      document.getElementById("btnNextSpeedPrompt").addEventListener("click", () => {
        state.speedPromptIdx = Math.floor(Math.random() * state.speedList.length);
        state.speedRevealed = false;
        renderDrillTab();
      });
      document.getElementById("btnWriteSpeedPrompt").addEventListener("click", () => {
        const cur = state.speedList[state.speedPromptIdx % state.speedList.length];
        state.topicId = cur.topicId;
        state.selectedPromptText = cur.prompt;
        renderSidebar();
        switchTab("write");
      });
    }
  }

  // =========================================================================
  // TAB 4: 3D FLASHCARDS & MINI-QUIZ
  // =========================================================================
  function getAllVocabDeck(filter) {
    const cards = [];
    if (filter === "summary") {
      DATA.summaries.group2.phrases.forEach((p) => cards.push({ en: p.en, vi: p.vi, tag: "Tổng hợp Nhóm 2 (Topics 5–8)" }));
      DATA.summaries.group3.phrases.forEach((p) => cards.push({ en: p.en, vi: p.vi, tag: "15 cụm đáng học nhất (Topics 9–13)" }));
      return cards;
    }
    DATA.topics.forEach((t) => {
      if (filter !== "all" && String(t.id) !== String(filter)) return;
      t.body1.vocab.forEach((v) => cards.push({ en: v.en, vi: v.vi, tag: `Topic ${t.id} • Body 1` }));
      t.body2.vocab.forEach((v) => cards.push({ en: v.en, vi: v.vi, tag: `Topic ${t.id} • Body 2` }));
    });
    if (filter === "all") {
      DATA.summaries.group2.phrases.forEach((p) => cards.push({ en: p.en, vi: p.vi, tag: "Tổng hợp Nhóm 2" }));
      DATA.summaries.group3.phrases.forEach((p) => cards.push({ en: p.en, vi: p.vi, tag: "15 cụm đáng học nhất" }));
    }
    return cards;
  }

  function buildFlashcardDeck() {
    state.fcCards = getAllVocabDeck(state.fcDeck);
    state.fcIndex = 0;
    state.fcFlipped = false;
    nextVocabQuiz();
  }

  function nextVocabQuiz() {
    const pool = state.fcCards.length >= 4 ? state.fcCards : getAllVocabDeck("all");
    const target = pool[Math.floor(Math.random() * pool.length)];
    const wrongPool = shuffleArray(pool.filter((c) => c.vi !== target.vi)).slice(0, 3);
    state.quizCurrent = {
      card: target,
      options: shuffleArray([target, ...wrongPool]),
    };
    state.quizAnswered = null;
  }

  function renderFlashcardsTab() {
    if (!state.fcCards.length) buildFlashcardDeck();
    const card = state.fcCards[state.fcIndex % state.fcCards.length];
    const isKnown = state.knownVocab.has(card.en);

    let innerHtml = "";
    if (state.fcMode === "cards") {
      innerHtml = `
        <div class="flashcard-stage">
          <div class="flashcard-inner ${state.fcFlipped ? "flipped" : ""}" id="fcFlipBox">
            <div class="flashcard-face flashcard-front">
              <span class="fc-meta">${esc(card.tag)} • Thẻ ${state.fcIndex + 1} / ${state.fcCards.length}</span>
              <div class="fc-word">${esc(card.en)}</div>
              <div style="font-size:12.5px;color:var(--ink-muted);margin-top:8px;">Bấm vào thẻ hoặc nhấn phím Space để lật</div>
            </div>
            <div class="flashcard-face flashcard-back">
              <span class="fc-meta">${esc(card.en)}</span>
              <div class="fc-meaning">${esc(card.vi)}</div>
              <div style="font-size:12.5px;color:var(--pink-600);margin-top:8px;">Bấm lại để quay mặt trước</div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:14px;">
          <button type="button" class="btn" id="btnFcPrev">← Trước</button>
          <button type="button" class="btn" data-speak="${esc(card.en)}">🔊 Phát âm</button>
          <button type="button" class="btn ${isKnown ? "btn-sage" : "btn-primary"}" id="btnFcKnown">
            ${isKnown ? "✓ Đã nhớ từ này" : "💖 Đánh dấu đã nhớ"}
          </button>
          <button type="button" class="btn" id="btnFcShuffle">🔀 Trộn thẻ</button>
          <button type="button" class="btn" id="btnFcNext">Tiếp →</button>
        </div>
      `;
    } else {
      if (!state.quizCurrent) nextVocabQuiz();
      const q = state.quizCurrent;
      innerHtml = `
        <div style="max-width:620px;margin:10px auto;">
          <div class="speed-prompt-box" style="padding:22px 20px;">
            <span class="fc-meta">${esc(q.card.tag)} • Chuỗi đúng liên tiếp: 🔥 ${state.quizStreak}</span>
            <h3 style="font-size:24px;color:var(--pink-600);">${esc(q.card.en)}</h3>
            <button type="button" class="btn btn-sm" style="margin-top:10px;" data-speak="${esc(q.card.en)}">🔊 Nghe phát âm</button>
          </div>

          <div class="quiz-options">
            ${q.options
              .map((opt, idx) => {
                let cls = "";
                if (state.quizAnswered !== null) {
                  if (opt.vi === q.card.vi) cls = "ok";
                  else if (idx === state.quizAnswered) cls = "bad";
                }
                return `<button type="button" class="quiz-opt ${cls}" data-quiz-idx="${idx}" ${state.quizAnswered !== null ? "disabled" : ""}>${esc(opt.vi)}</button>`;
              })
              .join("")}
          </div>

          ${
            state.quizAnswered !== null
              ? `<div style="text-align:center;margin-top:16px;"><button type="button" class="btn btn-primary" id="btnNextQuiz">➡️ Câu tiếp theo</button></div>`
              : ""
          }
        </div>
      `;
    }

    elMain.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🃏 Ôn Từ Vựng & Collocations (${state.fcCards.length} cụm • Đã nhớ ${state.knownVocab.size})</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select class="pink-select" id="fcDeckSelect">
              <option value="all" ${state.fcDeck === "all" ? "selected" : ""}>Tất cả 13 Topics + Tổng hợp (221 cụm)</option>
              <option value="summary" ${state.fcDeck === "summary" ? "selected" : ""}>🔥 23 Cụm từ Tổng hợp đáng học nhất</option>
              ${DATA.topics.map((t) => `<option value="${t.id}" ${String(state.fcDeck) === String(t.id) ? "selected" : ""}>Topic ${t.id}: ${esc(t.titleEn)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm ${state.fcMode === "cards" ? "btn-primary" : ""}" data-fc-mode="cards">🃏 Lật thẻ 3D</button>
            <button type="button" class="btn btn-sm ${state.fcMode === "quiz" ? "btn-primary" : ""}" data-fc-mode="quiz">🎯 Trắc nghiệm nhanh</button>
          </div>
        </div>
        ${innerHtml}
      </div>
    `;

    document.getElementById("fcDeckSelect").addEventListener("change", (e) => {
      state.fcDeck = e.target.value;
      buildFlashcardDeck();
      renderFlashcardsTab();
    });
    elMain.querySelectorAll("[data-fc-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        state.fcMode = b.dataset.fcMode;
        if (state.fcMode === "quiz") nextVocabQuiz();
        renderFlashcardsTab();
      });
    });

    if (state.fcMode === "cards") {
      document.getElementById("fcFlipBox").addEventListener("click", () => {
        state.fcFlipped = !state.fcFlipped;
        document.getElementById("fcFlipBox").classList.toggle("flipped", state.fcFlipped);
      });
      document.getElementById("btnFcPrev").addEventListener("click", () => {
        state.fcIndex = (state.fcIndex - 1 + state.fcCards.length) % state.fcCards.length;
        state.fcFlipped = false;
        renderFlashcardsTab();
      });
      document.getElementById("btnFcNext").addEventListener("click", () => {
        state.fcIndex = (state.fcIndex + 1) % state.fcCards.length;
        state.fcFlipped = false;
        renderFlashcardsTab();
      });
      document.getElementById("btnFcShuffle").addEventListener("click", () => {
        state.fcCards = shuffleArray(state.fcCards);
        state.fcIndex = 0;
        state.fcFlipped = false;
        showToast("Đã trộn ngẫu nhiên bộ thẻ.");
        renderFlashcardsTab();
      });
      document.getElementById("btnFcKnown").addEventListener("click", () => {
        if (state.knownVocab.has(card.en)) state.knownVocab.delete(card.en);
        else {
          state.knownVocab.add(card.en);
          showToast(`Đã đánh dấu thuộc: "${card.en}"`);
        }
        saveJSON(STORAGE_KEYS.knownVocab, Array.from(state.knownVocab));
        renderFlashcardsTab();
      });
    } else {
      elMain.querySelectorAll("[data-quiz-idx]").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = Number(b.dataset.quizIdx);
          state.quizAnswered = idx;
          if (state.quizCurrent.options[idx].vi === state.quizCurrent.card.vi) {
            state.quizStreak += 1;
            showToast(`Chính xác! Chuỗi đúng: ${state.quizStreak}`);
          } else {
            state.quizStreak = 0;
            showToast(`Đáp án đúng là: ${state.quizCurrent.card.vi}`);
          }
          renderFlashcardsTab();
        });
      });
      const nxt = document.getElementById("btnNextQuiz");
      if (nxt) {
        nxt.addEventListener("click", () => {
          nextVocabQuiz();
          renderFlashcardsTab();
        });
      }
    }

    bindGlobalActionButtons();
  }

  // =========================================================================
  // TAB 5: SUMMARY (3 PHẦN TỔNG HỢP GỐC TỪ FILE WORD)
  // =========================================================================
  function renderSummaryTab() {
    const { group1, group2, group3 } = DATA.summaries;

    elMain.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🎀 Bản Đồ Ôn Nhanh 13 Chuỗi Logic</h3>
        </div>
        <table class="pink-table">
          <thead>
            <tr>
              <th style="width:28%">Topic</th>
              <th>Công thức học thuộc (Logic 2 Body)</th>
              <th style="width:14%">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${DATA.topics
              .map(
                (t) => `
              <tr>
                <td><strong>Topic ${t.id}. ${esc(t.titleEn)}</strong><br/><span style="font-size:11.5px;color:var(--ink-muted);">${esc(t.titleVi)}</span></td>
                <td>${esc(t.conclusion.formula)}</td>
                <td><button type="button" class="btn btn-sm" data-open-topic="${t.id}">Mở học →</button></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">🎓 ${esc(group1.title)}</h3></div>
        <p style="font-size:13.2px;color:var(--ink-soft);margin-top:0;">${esc(group1.note)}</p>
        <table class="pink-table" style="margin-bottom:14px;">
          <thead><tr><th>Topic</th><th>Body 1</th><th>Body 2</th></tr></thead>
          <tbody>
            ${group1.table.map((r) => `<tr><td><strong>${esc(r.topic)}</strong></td><td>${esc(r.body1)}</td><td>${esc(r.body2)}</td></tr>`).join("")}
          </tbody>
        </table>

        <h4 style="margin:0 0 8px;font-family:var(--font-display);color:var(--pink-600);">✨ Những cấu trúc dùng lại được ở cả 4 topic</h4>
        <div class="orig-ld-grid">
          ${group1.structures
            .map(
              (s) => `
            <div class="orig-ld-card">
              <h5>${esc(s.title)}</h5>
              <div style="font-weight:700;font-size:13px;color:var(--ink);margin-bottom:4px;">${esc(s.pattern)}</div>
              <div style="font-size:12.3px;color:var(--ink-soft);font-style:italic;">${esc(s.example)}</div>
            </div>`
            )
            .join("")}
        </div>
        <div class="formula-banner">
          <strong>⭐ Lưu ý khi đi thi:</strong>
          ${group1.tips.map((tip) => `<p style="margin-bottom:4px;font-weight:500;">${esc(tip)}</p>`).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">💼 ${esc(group2.title)}</h3></div>
        ${group2.chains
          .map(
            (c) => `<div class="logic-flow" style="margin-bottom:8px;"><strong style="font-size:12.5px;color:var(--ink);margin-right:6px;">${esc(c.topic)}:</strong>${renderLogicNodes(c.chain)}</div>`
          )
          .join("")}
        <h4 style="margin:12px 0 8px;font-family:var(--font-display);color:var(--pink-600);">🎀 10. Những cụm từ nên học thuộc cho cả 4 topic</h4>
        <div class="vocab-grid">
          ${group2.phrases
            .map(
              (v) => `
            <div class="vocab-card">
              <div><div class="vocab-en">${esc(v.en)}</div><div class="vocab-vi">${esc(v.vi)}</div></div>
              <button type="button" class="vocab-speak" data-speak="${esc(v.en)}">🔊</button>
            </div>`
            )
            .join("")}
        </div>
        <div class="formula-banner"><strong>⭐ Mẹo học:</strong><p style="font-weight:500;">${esc(group2.tip)}</p></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">🌏 ${esc(group3.title)}</h3></div>
        ${group3.chains
          .map(
            (c) => `<div class="logic-flow" style="margin-bottom:8px;"><strong style="font-size:12.5px;color:var(--ink);margin-right:6px;">${esc(c.topic)}:</strong>${renderLogicNodes(c.chain)}</div>`
          )
          .join("")}
        <h4 style="margin:12px 0 8px;font-family:var(--font-display);color:var(--pink-600);">🔥 15 cụm từ đáng học nhất</h4>
        <div class="vocab-grid">
          ${group3.phrases
            .map(
              (v) => `
            <div class="vocab-card">
              <div><div class="vocab-en">${esc(v.en)}</div><div class="vocab-vi">${esc(v.vi)}</div></div>
              <button type="button" class="vocab-speak" data-speak="${esc(v.en)}">🔊</button>
            </div>`
            )
            .join("")}
        </div>
        <div class="formula-banner">
          <strong>⭐ Mẹo ôn tập tổng thể:</strong>
          <p style="font-weight:500;">${esc(group3.tip)}</p>
          ${group3.formula ? `<p style="margin-top:6px;color:var(--pink-600);font-size:15px;">${esc(group3.formula)}</p>` : ""}
        </div>
      </div>
    `;

    elMain.querySelectorAll("[data-open-topic]").forEach((b) => {
      b.addEventListener("click", () => {
        state.topicId = Number(b.dataset.openTopic);
        renderSidebar();
        switchTab("learn");
      });
    });
    bindGlobalActionButtons();
  }

  function bindGlobalActionButtons() {
    elMain.querySelectorAll("[data-speak]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        speakEnglish(b.dataset.speak);
      });
    });
    elMain.querySelectorAll("[data-copy]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        copyText(b.dataset.copy);
      });
    });
  }

  function renderMain() {
    if (state.activeTab === "learn") renderLearnTab();
    else if (state.activeTab === "write") renderWriteTab();
    else if (state.activeTab === "drill") renderDrillTab();
    else if (state.activeTab === "flashcards") renderFlashcardsTab();
    else renderSummaryTab();
  }

  // Mobile sidebar
  function openMobileSidebar() {
    elSidebar.classList.add("open");
    elBackdrop.classList.add("show");
  }
  function closeMobileSidebar() {
    elSidebar.classList.remove("open");
    elBackdrop.classList.remove("show");
  }

  // Global Listeners
  elMobileMenuBtn.addEventListener("click", openMobileSidebar);
  elBackdrop.addEventListener("click", closeMobileSidebar);

  document.querySelectorAll(".mode-tab").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab));
  });

  if (elStatusFilterRow) {
    elStatusFilterRow.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.statusFilter = btn.dataset.filter;
        renderSidebar();
      });
    });
  }

  elSearch.addEventListener("input", () => {
    state.searchQuery = elSearch.value;
    renderSidebar();
  });
  elSearchClear.addEventListener("click", () => {
    elSearch.value = "";
    state.searchQuery = "";
    renderSidebar();
    elSearch.focus();
  });

  // Keyboard shortcuts for fast review (disabled inside inputs/textareas)
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (state.activeTab === "learn") {
      if (e.key === "1" || e.key === "2" || e.key === "3") {
        state.quickSheetMode = false;
        state.recallLevel = Number(e.key);
        renderLearnTab();
      } else if (e.key === "ArrowLeft" && state.topicId > 1) {
        selectTopic(state.topicId - 1);
      } else if (e.key === "ArrowRight" && state.topicId < 13) {
        selectTopic(state.topicId + 1);
      }
    } else if (state.activeTab === "flashcards" && state.fcMode === "cards") {
      if (e.code === "Space") {
        e.preventDefault();
        state.fcFlipped = !state.fcFlipped;
        const box = document.getElementById("fcFlipBox");
        if (box) box.classList.toggle("flipped", state.fcFlipped);
      } else if (e.key === "ArrowLeft") {
        state.fcIndex = (state.fcIndex - 1 + state.fcCards.length) % state.fcCards.length;
        state.fcFlipped = false;
        renderFlashcardsTab();
      } else if (e.key === "ArrowRight") {
        state.fcIndex = (state.fcIndex + 1) % state.fcCards.length;
        state.fcFlipped = false;
        renderFlashcardsTab();
      }
    }
  });

  // Boot
  initPetals();
  renderSidebar();
  renderMain();
})();
