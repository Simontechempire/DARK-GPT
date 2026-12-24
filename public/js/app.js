let currentChat = null;
let currentModel = localStorage.getItem("dark_nova_model") || "auto";
let isGenerating = false;
let abortCtrl = null;
let longPressTimer = null;
let editingIndex = -1;
let liveRec = null;
let micRec = null;
let micWaveTimer = null;
let micListening = false;
let currentFeedbackBubble = null;
let currentTranslateBubble = null;
let pendingImage = null;
let streamTimer = null;
let streamQueue = "";
let streamShown = "";
let streamBubble = null;
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const historyList = document.getElementById("historyList");
const searchHistory = document.getElementById("searchHistory");
const searchBox = document.getElementById("searchBox");
const searchTopBtn = document.getElementById("searchTopBtn");
const welcomeScreen = document.getElementById("welcomeScreen");
const messagesEl = document.getElementById("messages");
const chatArea = document.getElementById("chatArea");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const voiceBtn = document.getElementById("voiceBtn");
const micBtn = document.getElementById("micBtn");
const modelBtn = document.getElementById("modelBtn");
const modelMenu = document.getElementById("modelMenu");
const currentModelEl = document.getElementById("currentModel");
function modelLabel(model) { return model === "groq" ? "Groq Fast" : model === "gemini" ? "Gemini Smart" : "DARK GPT Auto"; }
if (currentModelEl) currentModelEl.textContent = modelLabel(currentModel);
const searchingBar = document.getElementById("searchingBar");
const liveScreen = document.getElementById("liveScreen");
const liveText = document.getElementById("liveText");
const editMenu = document.getElementById("editMenu");
const micBar = document.getElementById("micBar");
const micWave = document.getElementById("micWave");
const micText = document.getElementById("micText");
const editOverlay = document.getElementById("editOverlay");
const editInput = document.getElementById("editInput");
const mainEl = document.querySelector(".main");
const scrollDownBtn = document.getElementById("scrollDownBtn");
const seeAllBtn = document.getElementById("seeAllBtn");
const toastEl = document.getElementById("toast");
const feedbackBox = document.getElementById("feedbackBox");
const feedbackText = document.getElementById("feedbackText");
const feedbackSubmitBtn = document.getElementById("feedbackSubmitBtn");
const feedbackCancelBtn = document.getElementById("feedbackCancelBtn");
const translateMenu = document.getElementById("translateMenu");
function applyUserColor() {
  const c = localStorage.getItem("dark_nova_user_color") || localStorage.getItem("dark_nova_appearance_color") || localStorage.getItem("dark_nova_text_color") || "#ffffff";
  document.documentElement.style.setProperty("--user-text-color", c);
}
function showToast(text) {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.classList.remove("hidden");
  setTimeout(() => toastEl.classList.add("hidden"), 2500);
}
function isNearBottom() {
  if (!chatArea) return true;
  return chatArea.scrollHeight - chatArea.scrollTop - chatArea.clientHeight < 180;
}
function smoothScroll() {
  if (!chatArea) return;
  if (isGenerating && !isNearBottom()) return;
  chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: "smooth" });
}
function jumpToBottom() {
  if (!chatArea) return;
  chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: "auto" });
}
function updateScrollDownBtn() {
  if (!chatArea || !scrollDownBtn) return;
  const far = chatArea.scrollHeight - chatArea.scrollTop - chatArea.clientHeight;
  if (far > 120) scrollDownBtn.classList.remove("hidden");
  else scrollDownBtn.classList.add("hidden");
}
function isNewsQuestion(text) {
  const t = text.toLowerCase();
  return ["today", "latest", "news", "current", "2026", "who won", "price", "weather", "what happened", "recent", "live", "breaking"].some(w => t.includes(w));
}
function escapeHtml(s) {
  return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
window.copyCodeBlock = function(btn, codeText) {
  try { navigator.clipboard.writeText(codeText); } catch {}
  const original = btn.innerHTML;
  btn.innerHTML = '✓';
  btn.classList.add("copied");
  setTimeout(() => { btn.innerHTML = original; btn.classList.remove("copied"); }, 1200);
  showToast("Copied");
};
function pillFor(text) {
  const t = (text || "").toLowerCase();
  if (t.includes("error") || t.includes("fail") || t.includes("danger") || t.includes("wrong")) return "pill-danger";
  if (t.includes("warn")) return "pill-warn";
  if (t.includes("info")) return "pill-info";
  if (t.includes("success") || t.includes("ok") || t.includes("done") || t.includes("passed")) return "pill-ok";
  return "pill-gray";
}
function cleanPartialPill(text) {
  let t = text || "";
  const lastOpen = t.lastIndexOf("[pill:");
  if (lastOpen !== -1) {
    const after = t.slice(lastOpen);
    if (!after.includes("]")) t = t.slice(0, lastOpen);
  }
  const lastOpen2 = t.lastIndexOf("[pill");
  if (lastOpen2 !== -1) {
    const after2 = t.slice(lastOpen2);
    if (!after2.includes("]") && after2.length < 30) t = t.slice(0, lastOpen2);
  }
  const lastBold = t.lastIndexOf("**");
  if (lastBold !== -1) {
    const before = t.slice(0, lastBold);
    const count = (before.match(/\*\*/g) || []).length;
    if (count % 2 === 1) t = t.slice(0, lastBold);
  }
  return t;
}
function renderRich(text) {
  let clean = cleanPartialPill(text || "");
  let out = escapeHtml(clean);
  const blocks = [];
  out = out.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
    const id = blocks.length;
    blocks.push({ lang: (lang || "code").toLowerCase(), code: code });
    return "@@CODE" + id + "@@";
  });
  out = out.replace(/\[pill:(ok|success|green|error|danger|red|warn|warning|yellow|info|blue|gray)[\|:]([^\]]+)\]/gi, (m, kind, label) => {
    const k = kind.toLowerCase();
    let cls = "pill-gray";
    if (["ok","success","green"].includes(k)) cls = "pill-ok";
    if (["error","danger","red"].includes(k)) cls = "pill-danger";
    if (["warn","warning","yellow"].includes(k)) cls = "pill-warn";
    if (["info","blue"].includes(k)) cls = "pill-info";
    return '<span class="pill ' + cls + '">' + label.trim() + '</span>';
  });
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  out = out.replace(/\n/g, "<br>");
  out = out.replace(/@@CODE(\d+)@@/g, (m, id) => {
    const b = blocks[Number(id)];
    const safeCode = b.code.replace(/`/g, "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n");
    const copyIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
    return '<div class="code-block"><div class="code-head"><span class="code-lang">' + escapeHtml(b.lang) + '</span><button class="code-copy" aria-label="Copy code" onclick="copyCodeBlock(this, \'' + safeCode + '\')">' + copyIcon + '</button></div><pre><code>' + b.code + '</code></pre></div>';
  });
  return out;
}
function setAiBubbleText(bubble, text) {
  const wrap = bubble.querySelector(".ai-text-wrap");
  if (wrap) {
    wrap.innerHTML = renderRich(text);
    wrap.classList.remove("collapsed");
    const btn = bubble.querySelector(".read-more-btn");
    if (btn) btn.remove();
  } else {
    bubble.innerHTML = renderRich(text);
  }
}
function speakBixby(text) {
  const voiceId = localStorage.getItem("dark_nova_voice") || "Bixby";
  if (window.speakWithVoice) {
    window.speakWithVoice(text, voiceId);
    return;
  }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = parseFloat(localStorage.getItem("dark_nova_rate") || "1");
    speechSynthesis.speak(u);
  } catch {}
}
function closeSidebar() {
  if (!sidebar) return;
  sidebar.classList.remove("open");
  if (sidebarOverlay) sidebarOverlay.classList.add("hidden");
}
function openSidebar() {
  if (!sidebar) return;
  sidebar.classList.add("open");
  if (sidebarOverlay) sidebarOverlay.classList.remove("hidden");
}
function smartTitle(messages) {
  const all = (messages || []).map(m => m.text || "").join(" ");
  const stop = ["what","how","when","please","help","this","that","with","from","about","there","here","your","you","are","have","been","will","would","could","should","make","give","tell","know","like","just","then","than","into","over","under","code","html","file","fix","need","want"];
  const words = all.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter(w => w.length > 3 && !stop.includes(w) && !["hey","hello","hi","okay","ok"].includes(w));
  const count = {};
  words.forEach(w => count[w] = (count[w] || 0) + 1);
  const top5 = Object.entries(count).sort((a,b) => b[1]-a[1]).slice(0,5).map(x => x[0]);
  if (!top5.length) return "New Chat";
  return top5.slice(0,3).map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
}
function renameTitle(chat) {
  const nt = prompt("Rename chat:", chat.title || "");
  if (nt && nt.trim()) {
    chat.title = nt.trim();
    chat.manuallyRenamed = true;
    updateChat(chat);
    renderHistory(searchHistory ? searchHistory.value : "");
    showToast("Renamed");
  }
}
function maybeAutoTitle(chat) {
  if (!chat || chat.manuallyRenamed) return;
  if ((chat.messages || []).length < 4) return;
  const t = smartTitle(chat.messages);
  if (t && t !== "New Chat" && t !== chat.title) {
    chat.title = t;
    updateChat(chat);
  }
}
function renderHistory(filter) {
  if (!historyList) return;
  let list;
  if (filter !== undefined && filter !== "") {
    const q = filter.toLowerCase();
    const all = typeof getAllChats === "function" ? getAllChats() : [];
    list = all.filter(c => (c.title || "").toLowerCase().includes(q));
  } else if (typeof getVisibleChats === "function") list = getVisibleChats();
  else list = getAllChats();
  historyList.innerHTML = "";
  if (filter !== undefined && filter !== "") {
    if (seeAllBtn) seeAllBtn.classList.add("hidden");
  } else {
    if (seeAllBtn) {
      const all = getAllChats();
      if (all.length > 5) {
        seeAllBtn.classList.remove("hidden");
        seeAllBtn.textContent = isSeeAll() ? "SHOW LESS..." : "SEE ALL...";
        if (historyList) historyList.classList.toggle("collapsed", !isSeeAll());
      } else {
        seeAllBtn.classList.add("hidden");
        if (historyList) historyList.classList.remove("collapsed");
      }
    }
  }
  list.forEach(c => {
    const b = document.createElement("button");
    b.className = "history-item" + (currentChat && currentChat.id === c.id ? " active" : "");
    const s = document.createElement("span");
    s.textContent = c.title;
    const actions = document.createElement("span");
    actions.className = "history-actions";
    const r = document.createElement("span");
    r.className = "rename";
    r.textContent = "✎";
    r.title = "Rename";
    r.addEventListener("click", (e) => { e.stopPropagation(); renameTitle(c); });
    const d = document.createElement("span");
    d.className = "del";
    d.textContent = "×";
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteChat(c.id);
      if (currentChat && currentChat.id === c.id) startNewChat();
      renderHistory(searchHistory ? searchHistory.value : "");
    });
    actions.appendChild(r);
    actions.appendChild(d);
    b.appendChild(s);
    b.appendChild(actions);
    b.addEventListener("click", () => loadChat(c.id));
    historyList.appendChild(b);
  });
}
function loadChat(id) {
  const c = getChat(id);
  if (!c) return;
  currentChat = c;
  messagesEl.innerHTML = "";
  if (welcomeScreen) welcomeScreen.classList.add("hidden");
  if (mainEl) mainEl.classList.add("chatting");
  c.messages.forEach((m, idx) => {
    const bubble = addMessageToUI(m.role, m.text, idx);
    if (m.role === "ai" && bubble.parentElement) {
      bubble.parentElement.classList.add("finished");
      bubble.parentElement.classList.add("stable");
    }
  });
  renderHistory(searchHistory ? searchHistory.value : "");
  closeSidebar();
  smoothScroll();
}
function startNewChat() {
  currentChat = null;
  editingIndex = -1;
  pendingImage = null;
  messagesEl.innerHTML = "";
  if (welcomeScreen) welcomeScreen.classList.remove("hidden");
  if (mainEl) mainEl.classList.remove("chatting");
  renderHistory(searchHistory ? searchHistory.value : "");
  closeSidebar();
  if (document.activeElement) document.activeElement.blur();
  if (userInput) {
    userInput.value = "";
    resizeInput();
    updateInputButtons();
  }
}
function openEditOverlay(idx, text) {
  editingIndex = idx;
  if (editOverlay) editOverlay.classList.remove("hidden");
  if (editMenu) editMenu.classList.add("hidden");
  if (editInput) {
    editInput.value = text;
    editInput.focus();
  }
}
function closeEditOverlay() {
  if (editOverlay) editOverlay.classList.add("hidden");
  editingIndex = -1;
}
function showEditMenu(x, y, idx, text) {
  editingIndex = idx;
  if (editMenu) editMenu.classList.remove("hidden");
  const editBtn = document.getElementById("editBtn");
  if (editBtn) editBtn.onclick = () => { openEditOverlay(idx, text); };
  const copyBtn = document.getElementById("copyMsgBtn");
  if (copyBtn) copyBtn.onclick = () => {
    navigator.clipboard.writeText(text);
    if (editMenu) editMenu.classList.add("hidden");
  };
  const delBtn = document.getElementById("deleteMsgBtn");
  if (delBtn) delBtn.onclick = () => {
    if (!currentChat) return;
    currentChat.messages.splice(idx, 1);
    updateChat(currentChat);
    loadChat(currentChat.id);
    if (editMenu) editMenu.classList.add("hidden");
  };
}
function addMessageToUI(role, text, idx) {
  const wrap = document.createElement("div");
  wrap.className = "msg " + (role === "user" ? "user" : "ai");
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (role === "ai") {
    const textWrap = document.createElement("div");
    textWrap.className = "ai-text-wrap";
    textWrap.innerHTML = renderRich(text);
    bubble.appendChild(textWrap);
    bubble.addEventListener("click", (e) => { e.stopPropagation(); });
  } else {
    bubble.textContent = text;
    if ((text || "").length > 200) {
      bubble.classList.add("collapsed");
      const more = document.createElement("button");
      more.className = "read-more-btn";
      more.textContent = "Read more";
      more.addEventListener("click", () => {
        const closed = bubble.classList.contains("collapsed");
        bubble.classList.toggle("collapsed");
        more.textContent = closed ? "Show less" : "Read more";
      });
      wrap.appendChild(bubble);
      wrap.appendChild(more);
      messagesEl.appendChild(wrap);
      smoothScroll();
      updateScrollDownBtn();
      if (role === "user") attachUserPress(bubble, text, idx);
      return bubble;
    }
  }
  if (role === "user") {
    attachUserPress(bubble, text, idx);
    bubble.addEventListener("click", (e) => { e.stopPropagation(); });
  }
  wrap.appendChild(bubble);
  if (role === "ai") {
    const tpl = document.getElementById("actionBarTemplate");
    if (tpl) {
      const clone = tpl.content.cloneNode(true);
      clone.querySelectorAll(".action-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handleAction(btn.dataset.action, bubble, btn, wrap);
        });
      });
      clone.querySelectorAll("[data-more]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handleMore(btn.dataset.more, bubble, wrap);
        });
      });
      wrap.appendChild(clone);
    }
  }
  messagesEl.appendChild(wrap);
  smoothScroll();
  updateScrollDownBtn();
  return bubble;
}
function attachUserPress(bubble, text, idx) {
  let pressMoved = false;
  let pressFired = false;
  let startX = 0;
  let startY = 0;
  const cancelPress = () => { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } };
  const startPress = (e) => {
    pressMoved = false;
    pressFired = false;
    startX = e.clientX || 0;
    startY = e.clientY || 0;
    cancelPress();
    longPressTimer = setTimeout(() => {
      pressFired = true;
      showEditMenu(0, 0, idx, text);
    }, 600);
  };
  bubble.addEventListener("pointerdown", startPress);
  bubble.addEventListener("pointermove", (e) => {
    if (!longPressTimer) return;
    const dx = Math.abs((e.clientX || 0) - startX);
    const dy = Math.abs((e.clientY || 0) - startY);
    if (dx > 10 || dy > 10) { pressMoved = true; cancelPress(); }
  });
  bubble.addEventListener("pointerup", () => { cancelPress(); });
  bubble.addEventListener("pointerleave", () => { cancelPress(); });
  bubble.addEventListener("pointercancel", () => { cancelPress(); });
  bubble.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!pressFired) { cancelPress(); showEditMenu(0, 0, idx, text); } });
}
function addUserMessage(text) {
  if (!currentChat) currentChat = createChat(text);
  const idx = currentChat.messages.length;
  const bubble = addMessageToUI("user", text, idx);
  currentChat.messages.push({ role: "user", text });
  updateChat(currentChat);
  return bubble;
}
function addAIMessage(text) {
  if (!currentChat) currentChat = createChat(text);
  const idx = currentChat.messages.length;
  const bubble = addMessageToUI("ai", text, idx);
  currentChat.messages.push({ role: "ai", text });
  updateChat(currentChat);
  return bubble;
}
function openFeedback(bubble) {
  currentFeedbackBubble = bubble;
  if (feedbackBox) feedbackBox.classList.remove("hidden");
  if (feedbackText) {
    feedbackText.value = "";
    feedbackText.focus();
  }
  if (feedbackSubmitBtn) feedbackSubmitBtn.disabled = true;
  document.querySelectorAll(".feedback-reason").forEach(r => r.classList.remove("selected"));
}
function closeFeedback() {
  if (feedbackBox) feedbackBox.classList.add("hidden");
  currentFeedbackBubble = null;
}
function handleMore(type, bubble, wrap) {
  const text = bubble.textContent;
  if (type === "report") { openFeedback(bubble); }
  if (type === "delete") {
    if (!currentChat) return;
    const idx = currentChat.messages.findIndex(m => m.role === "ai" && m.text === text);
    if (idx >= 0) {
      currentChat.messages.splice(idx, 1);
      updateChat(currentChat);
    }
    if (wrap) wrap.remove();
    showToast("Response deleted");
  }
  if (type === "branch") {
    const oldText = text;
    startNewChat();
    if (userInput) {
      userInput.value = oldText;
      resizeInput();
      updateInputButtons();
      userInput.focus();
    }
  }
  if (type === "save") {
    try {
      const lib = JSON.parse(localStorage.getItem("dark_nova_library") || "[]");
      lib.unshift({ id: Date.now().toString(), text: text, createdAt: Date.now() });
      localStorage.setItem("dark_nova_library", JSON.stringify(lib));
    } catch {}
    showToast("Saved to Library");
  }
  if (type === "translate") {
    currentTranslateBubble = bubble;
    if (translateMenu) translateMenu.classList.remove("hidden");
  }
  document.querySelectorAll(".more-menu").forEach(m => m.classList.add("hidden"));
}
function handleAction(action, bubble, btn, wrap) {
  const text = bubble.textContent;
  if (action === "copy") {
    navigator.clipboard.writeText(text);
    btn.classList.add("active");
    setTimeout(() => btn.classList.remove("active"), 800);
    showToast("Copied");
  }
  if (action === "like") {
    btn.parentElement.querySelectorAll(".action-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    showToast("FEEDBACK SUBMITTED TO THE DARK GPT LABS");
  }
  if (action === "dislike") {
    btn.parentElement.querySelectorAll(".action-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    openFeedback(bubble);
  }
  if (action === "speak") { speakBixby(text); }
  if (action === "share") {
    if (navigator.share) navigator.share({ text });
    else { navigator.clipboard.writeText(text); showToast("Copied"); }
  }
  if (action === "retry") {
    if (!currentChat) return;
    const lastUser = currentChat.messages.filter(m => m.role === "user").pop();
    if (lastUser) {
      if (wrap) wrap.remove();
      const idx = currentChat.messages.findIndex(m => m.role === "ai" && m.text === text);
      if (idx >= 0) currentChat.messages.splice(idx, 1);
      sendMessage(lastUser.text, true);
    }
  }
  if (action === "more") {
    const menu = wrap.querySelector(".more-menu");
    if (menu) {
      const wasHidden = menu.classList.contains("hidden");
      document.querySelectorAll(".more-menu").forEach(m => m.classList.add("hidden"));
      if (wasHidden) menu.classList.remove("hidden");
    }
  }
}
function resizeInput() {
  if (!userInput) return;
  userInput.style.height = "auto";
  const max = 180;
  const next = Math.min(userInput.scrollHeight, max);
  userInput.style.height = next + "px";
}
function updateInputButtons() {
  if (!userInput) return;
  const hasText = userInput.value.trim().length > 0 || pendingImage;
  if (hasText) {
    if (voiceBtn) voiceBtn.classList.add("hidden");
    if (sendBtn) sendBtn.classList.remove("hidden");
  } else {
    if (voiceBtn) voiceBtn.classList.remove("hidden");
    if (sendBtn) sendBtn.classList.add("hidden");
  }
}
function setMicWave(loud) {
  if (!micWave) return;
  if (loud) micWave.classList.add("loud");
  else micWave.classList.remove("loud");
  micWave.querySelectorAll("span").forEach((s, i) => {
    if (!loud) s.style.height = "6px";
    else s.style.height = (8 + Math.random() * 24) + "px";
  });
}
function startMicBar() {
  if (!micBar) return;
  micBar.classList.remove("hidden");
  if (micText) micText.textContent = "Listening...";
  setMicWave(false);
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) { if (micText) micText.textContent = "Voice not supported"; return; }
  micRec = new Rec();
  micRec.lang = "en-US";
  micRec.continuous = false;
  micRec.interimResults = true;
  micListening = true;
  micRec.onresult = (e) => {
    const t = e.results[0][0].transcript;
    if (micText) micText.textContent = t;
    userInput.value = t;
    resizeInput();
    updateInputButtons();
    setMicWave(true);
  };
  micRec.onend = () => {
    setMicWave(false);
    if (userInput.value.trim()) {
      setTimeout(() => { closeMicBar(); sendMessage(); }, 400);
    }
  };
  micRec.onerror = () => { setMicWave(false); if (micText) micText.textContent = "Could not hear. Try again."; };
  try { micRec.start(); } catch {}
  if (micWaveTimer) clearInterval(micWaveTimer);
  micWaveTimer = setInterval(() => { if (micListening) setMicWave(Math.random() > 0.4); }, 200);
}
function closeMicBar() {
  if (micBar) micBar.classList.add("hidden");
  micListening = false;
  if (micWaveTimer) { clearInterval(micWaveTimer); micWaveTimer = null; }
  setMicWave(false);
  if (micRec) { try { micRec.stop(); } catch {} micRec = null; }
}
function startLiveVoice() {
  if (liveScreen) liveScreen.classList.remove("hidden");
  if (userInput) userInput.blur();
  if (liveText) liveText.textContent = "Listening...";
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) { if (liveText) liveText.textContent = "Voice not supported"; return; }
  liveRec = new Rec();
  liveRec.lang = "en-US";
  liveRec.continuous = false;
  liveRec.interimResults = true;
  liveRec.onresult = (e) => {
    const t = e.results[0][0].transcript;
    if (liveText) liveText.textContent = t;
    userInput.value = t;
    resizeInput();
    updateInputButtons();
  };
  liveRec.onend = () => {
    if (userInput.value.trim()) { setTimeout(() => { stopLiveVoice(); sendMessage(); }, 400); }
  };
  try { liveRec.start(); } catch {}
}
function stopLiveVoice() {
  if (liveScreen) liveScreen.classList.add("hidden");
  if (liveRec) { try { liveRec.stop(); } catch {} liveRec = null; }
}
function pickFile(accept, isPhoto) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  if (isPhoto) input.capture = "environment";
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        pendingImage = { name: file.name, data: reader.result };
        userInput.value = (userInput.value + " [Photo: " + file.name + "]").trim();
        resizeInput();
        updateInputButtons();
        showToast("Photo attached, ask what is in it");
      };
      reader.readAsDataURL(file);
    } else {
      userInput.value = (userInput.value + " [Attached: " + file.name + "]").trim();
      resizeInput();
      updateInputButtons();
    }
  };
  input.click();
}
function startSlowStream(bubble) {
  streamBubble = bubble;
  streamQueue = "";
  streamShown = "";
  if (streamTimer) clearInterval(streamTimer);
  streamTimer = setInterval(() => {
    if (streamShown.length >= streamQueue.length) return;
    streamShown = streamQueue.slice(0, streamShown.length + 1);
    setAiBubbleText(streamBubble, streamShown);
    if (isNearBottom() && chatArea) chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: "auto" });
  }, 28);
}
function finishSlowStream() {
  if (streamTimer) { clearInterval(streamTimer); streamTimer = null; }
  if (streamBubble && streamQueue) setAiBubbleText(streamBubble, streamQueue);
}
async function sendMessage(overrideText, isRetry) {
  const rawText = (overrideText || userInput.value).trim();
  if ((!rawText && !pendingImage) || isGenerating) return;
  let text = rawText;
  if (pendingImage && !text) text = "Describe and explain what is in this photo in detail.";
  if (pendingImage && !text.toLowerCase().includes("photo") && !text.toLowerCase().includes("image") && !text.toLowerCase().includes("picture")) {
    text = text + " [User attached a photo, describe and explain what is in it.]";
  }
  if (!currentChat) { currentChat = createChat(text); }
  if (welcomeScreen) welcomeScreen.classList.add("hidden");
  if (mainEl) mainEl.classList.add("chatting");
  if (!isRetry) {
    const idx = currentChat.messages.length;
    addMessageToUI("user", text, idx);
    currentChat.messages.push({ role: "user", text });
    userInput.value = "";
    resizeInput();
    updateInputButtons();
  }
  if (window.DN_isImageRequest && window.DN_isImageRequest(text)) {
    const aiBubble = addMessageToUI("ai", "", currentChat.messages.length);
    const wrap = aiBubble.parentElement || aiBubble;
    if (window.DN_showImageConsent) window.DN_showImageConsent(wrap, text);
    currentChat.messages.push({ role: "ai", text: "[Image request]" });
    updateChat(currentChat);
    renderHistory(searchHistory ? searchHistory.value : "");
    return;
  }
  if (!navigator.onLine) {
    const offlineBubble = addMessageToUI("ai", "No network connection. Please check your internet and try again.", currentChat.messages.length);
    if (offlineBubble.parentElement) {
      offlineBubble.parentElement.classList.add("finished");
      offlineBubble.parentElement.classList.add("stable");
    }
    currentChat.messages.push({ role: "ai", text: "No network connection. Please check your internet and try again." });
    updateChat(currentChat);
    renderHistory(searchHistory ? searchHistory.value : "");
    return;
  }
  jumpToBottom();
  const needsSearch = isNewsQuestion(text);
  if (needsSearch && searchingBar) searchingBar.classList.remove("hidden");
  const aiBubble = addMessageToUI("ai", "", currentChat.messages.length);
  const aiWrap = aiBubble.querySelector(".ai-text-wrap");
  if (aiWrap) aiWrap.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
  isGenerating = true;
  abortCtrl = new AbortController();
  let fullText = "";
  let firstToken = false;
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: currentModel, messages: currentChat.messages }),
      signal: abortCtrl.signal
    });
    if (!res.ok) {
      let detail = "";
      try { const payload = await res.json(); detail = payload.error || payload.message || ""; } catch {}
      throw new Error(detail || ("Server returned HTTP " + res.status + ". Check provider keys and server logs."));
    }
    if (!res.body) throw new Error("The server returned an empty response.");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith("data:")) continue;
        const data = t.slice(5).trim();
        if (!data) continue;
        try {
          const j = JSON.parse(data);
          if (j.error) { fullText = j.error; break; }
          if (j.text) {
            if (!firstToken) {
              firstToken = true;
              if (aiWrap) aiWrap.innerHTML = "";
              if (searchingBar) searchingBar.classList.add("hidden");
              startSlowStream(aiBubble);
            }
            fullText += j.text;
            streamQueue = fullText;
          }
        } catch {}
      }
      if (fullText && fullText.startsWith("DARK GPT")) break;
    }
  } catch (error) {
    if (fullText === "") fullText = error && error.name === "AbortError" ? "Request cancelled." : ((error && error.message) || "Connection failed. Check your internet connection and Render deployment.");
  }
  await new Promise(resolve => {
    const check = setInterval(() => {
      if (!streamTimer || streamShown.length >= fullText.length) { clearInterval(check); resolve(); }
    }, 50);
    setTimeout(() => { clearInterval(check); resolve(); }, 20000);
  });
  if (searchingBar) searchingBar.classList.add("hidden");
  finishSlowStream();
  setAiBubbleText(aiBubble, fullText);
  if (aiBubble.parentElement) {
    aiBubble.parentElement.classList.add("finished");
    aiBubble.parentElement.classList.add("stable");
  }
  currentChat.messages.push({ role: "ai", text: fullText });
  maybeAutoTitle(currentChat);
  updateChat(currentChat);
  renderHistory(searchHistory ? searchHistory.value : "");
  isGenerating = false;
  pendingImage = null;
  if (localStorage.getItem("dark_nova_auto_speak") === "on") speakBixby(fullText);
}
function setupKeyboardLift() {
  if (!userInput) return;
  const vv = window.visualViewport;
  if (vv) {
    const onResize = () => {
      const keyboardHeight = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--keyboard-height", keyboardHeight + "px");
      if (keyboardHeight > 80 && chatArea) {
        setTimeout(() => { chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: "smooth" }); }, 120);
      }
    };
    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
  }
  userInput.addEventListener("focus", () => {
    setTimeout(() => {
      if (chatArea) chatArea.scrollTo({ top: chatArea.scrollHeight, behavior: "smooth" });
      try { userInput.scrollIntoView({ block: "nearest" }); } catch {}
    }, 250);
  });
}
const newChatBtn = document.getElementById("newChatBtn");
if (newChatBtn) newChatBtn.addEventListener("click", startNewChat);
const newChatTopBtn = document.getElementById("newChatTopBtn");
if (newChatTopBtn) newChatTopBtn.addEventListener("click", startNewChat);
const newChatBottomBtn = document.getElementById("newChatBottomBtn");
if (newChatBottomBtn) newChatBottomBtn.addEventListener("click", startNewChat);
if (searchTopBtn) searchTopBtn.addEventListener("click", () => {
  if (!searchBox) return;
  searchBox.classList.toggle("hidden");
  if (!searchBox.classList.contains("hidden") && searchHistory) searchHistory.focus();
});
document.querySelectorAll("[data-feature]").forEach(btn => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.feature || "Feature";
    const label = name[0].toUpperCase() + name.slice(1);
    showToast(label + " coming soon - its own folder next");
  });
});
const collapseBtn = document.getElementById("collapseBtn");
if (collapseBtn) collapseBtn.addEventListener("click", () => {
  if (window.innerWidth <= 768) openSidebar();
  else if (sidebar) sidebar.classList.toggle("hidden");
});
const menuBtn = document.getElementById("menuBtn");
if (menuBtn) menuBtn.addEventListener("click", openSidebar);
if (sidebarOverlay) sidebarOverlay.addEventListener("click", closeSidebar);
const helpBtn = document.getElementById("helpBtn");
if (helpBtn) helpBtn.addEventListener("click", () => { window.location.href = "settings/settings.html"; });
const settingsBtn = document.getElementById("settingsBtn");
if (settingsBtn) settingsBtn.addEventListener("click", () => { window.location.href = "settings/settings.html"; });
const moreBtn = document.getElementById("moreBtn");
if (moreBtn) moreBtn.addEventListener("click", () => { window.location.href = "settings/settings.html"; });
const userAvatar = document.getElementById("userAvatar");
if (userAvatar) userAvatar.addEventListener("click", () => { window.location.href = "settings/settings.html"; });
const plusBtn = document.getElementById("plusBtn");
if (plusBtn) plusBtn.addEventListener("click", () => pickFile("image/*,.pdf,.txt", false));
let touchStartX = 0;
document.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
document.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (dx < -80 && sidebar && sidebar.classList.contains("open")) closeSidebar();
  if (dx > 80 && touchStartX < 30) openSidebar();
}, { passive: true });
if (micBtn) micBtn.addEventListener("click", startMicBar);
if (voiceBtn) voiceBtn.addEventListener("click", startLiveVoice);
const liveClose = document.getElementById("liveClose");
if (liveClose) liveClose.addEventListener("click", stopLiveVoice);
const liveStop = document.getElementById("liveStop");
if (liveStop) liveStop.addEventListener("click", stopLiveVoice);
const micPlus = document.getElementById("micPlusBtn");
if (micPlus) micPlus.addEventListener("click", () => pickFile("image/*,.pdf,.txt", false));
const micCam = document.getElementById("micCameraBtn");
if (micCam) micCam.addEventListener("click", () => pickFile("image/*", true));
const micToggle = document.getElementById("micToggleBtn");
if (micToggle) micToggle.addEventListener("click", () => {
  if (micListening) { micListening = false; if (micRec) { try { micRec.stop(); } catch {} } setMicWave(false); if (micText) micText.textContent = "Paused"; }
  else { startMicBar(); }
});
const micClose = document.getElementById("micCloseBtn");
if (micClose) micClose.addEventListener("click", closeMicBar);
const editCancel = document.getElementById("editCancelBtn");
if (editCancel) editCancel.addEventListener("click", closeEditOverlay);
const editSave = document.getElementById("editSaveBtn");
if (editSave) editSave.addEventListener("click", () => {
  const newText = editInput.value.trim();
  if (!newText || !currentChat || editingIndex < 0) { closeEditOverlay(); return; }
  currentChat.messages[editingIndex] = { role: "user", text: newText };
  currentChat.messages = currentChat.messages.slice(0, editingIndex + 1);
  updateChat(currentChat);
  closeEditOverlay();
  loadChat(currentChat.id);
  sendMessage(newText, true);
});
if (editOverlay) editOverlay.addEventListener("click", (e) => { if (e.target === editOverlay) closeEditOverlay(); });
if (modelBtn) modelBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (modelMenu) modelMenu.classList.toggle("hidden");
});
document.addEventListener("click", (e) => {
  if (modelMenu && !modelMenu.classList.contains("hidden") && !modelMenu.contains(e.target) && e.target !== modelBtn) modelMenu.classList.add("hidden");
  if (editMenu && !editMenu.classList.contains("hidden") && !editMenu.contains(e.target)) editMenu.classList.add("hidden");
  if (!e.target.closest(".more-menu") && !e.target.closest('[data-action="more"]')) {
    document.querySelectorAll(".more-menu").forEach(m => m.classList.add("hidden"));
  }
  if (translateMenu && !translateMenu.classList.contains("hidden") && !translateMenu.contains(e.target) && !e.target.closest('[data-more="translate"]')) translateMenu.classList.add("hidden");
});
if (modelMenu) modelMenu.querySelectorAll(".model-option").forEach(opt => {
  opt.addEventListener("click", (e) => {
    e.stopPropagation();
    currentModel = opt.dataset.model;
    localStorage.setItem("dark_nova_model", currentModel);
    if (currentModelEl) currentModelEl.textContent = modelLabel(currentModel);
    modelMenu.querySelectorAll(".model-option").forEach(o => o.classList.remove("active"));
    opt.classList.add("active");
    modelMenu.classList.add("hidden");
  });
});
if (sendBtn) sendBtn.addEventListener("click", () => sendMessage());
if (userInput) {
  userInput.addEventListener("input", () => {
    resizeInput();
    updateInputButtons();
  });
  userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      return;
    }
  });
}
if (chatArea) chatArea.addEventListener("scroll", updateScrollDownBtn, { passive: true });
if (scrollDownBtn) scrollDownBtn.addEventListener("click", jumpToBottom);
if (seeAllBtn) seeAllBtn.addEventListener("click", () => {
  if (typeof setSeeAll === "function") setSeeAll(!isSeeAll());
  renderHistory(searchHistory ? searchHistory.value : "");
});
if (feedbackText) feedbackText.addEventListener("input", () => {
  if (feedbackSubmitBtn) feedbackSubmitBtn.disabled = feedbackText.value.trim().length === 0;
});
document.querySelectorAll(".feedback-reason").forEach(r => {
  r.addEventListener("click", () => {
    document.querySelectorAll(".feedback-reason").forEach(x => x.classList.remove("selected"));
    r.classList.add("selected");
    if (feedbackText && !feedbackText.value) feedbackText.value = r.dataset.reason || "";
    if (feedbackSubmitBtn) feedbackSubmitBtn.disabled = false;
  });
});
if (feedbackCancelBtn) feedbackCancelBtn.addEventListener("click", closeFeedback);
if (feedbackSubmitBtn) feedbackSubmitBtn.addEventListener("click", () => {
  closeFeedback();
  showToast("FEEDBACK SUBMITTED TO THE DARK GPT LABS");
});
if (feedbackBox) feedbackBox.addEventListener("click", (e) => { if (e.target === feedbackBox) closeFeedback(); });
if (translateMenu) translateMenu.querySelectorAll("button").forEach(b => {
  b.addEventListener("click", () => {
    const lang = b.dataset.lang || b.textContent;
    if (currentTranslateBubble) {
      const original = currentTranslateBubble.textContent;
      currentTranslateBubble.textContent = "[" + lang + "] " + original;
      currentTranslateBubble.parentElement.classList.add("finished");
      currentTranslateBubble.parentElement.classList.add("stable");
      if (currentChat) {
        const idx = currentChat.messages.findIndex(m => m.role === "ai" && m.text === original);
        if (idx >= 0) currentChat.messages[idx].text = currentTranslateBubble.textContent;
        updateChat(currentChat);
      }
    }
    translateMenu.classList.add("hidden");
    showToast("Translated to " + lang);
  });
});
if (searchHistory) searchHistory.addEventListener("input", () => renderHistory(searchHistory.value));
if (currentModelEl) currentModelEl.textContent = currentModel === "groq" ? "Groq Fast" : "Gemini Smart";
if (window.applyTheme) window.applyTheme();
applyUserColor();
renderHistory();
updateInputButtons();
resizeInput();
setupKeyboardLift();
