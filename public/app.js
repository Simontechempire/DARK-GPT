// ===== DARK GPT v5.0 - APP.JS =====
// Founder: FACELESS TECH | Dark Nova Labs

let currentStyle = "normal";
let currentModel = "pixtral-12b";
let TYPING_SPEED = 12; // 5 fast, 12 normal, 30 slow, 0 instant
let msgCount = 0;
let startTime = Date.now();
let currentChat = [];
let isTyping = false;

const messagesEl = document.getElementById("messages");
const inputEl = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const welcomeEl = document.getElementById("welcomeScreen");
const chatArea = document.getElementById("chatArea");
const searchingBar = document.getElementById("searchingBar");

// ===== PERSONA =====
function setPersona(style, btn) {
  currentStyle = style;
  document.querySelectorAll(".persona-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  log(`> persona switched: ${style.toUpperCase()}`);
  const title = document.getElementById("currentPersona");
  if (title) title.textContent = style.toUpperCase() + " MODE";
}

// ===== TYPING SPEED =====
function setTypingSpeed(v, btn) {
  TYPING_SPEED = v;
  document.querySelectorAll(".typing-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  log(`> typing speed: ${v === 0 ? "INSTANT" : v}`);
}

// ===== MODEL =====
document.querySelectorAll(".model-option").forEach(opt => {
  opt.addEventListener("click", () => {
    document.querySelectorAll(".model-option").forEach(o => o.classList.remove("active"));
    opt.classList.add("active");
    currentModel = opt.dataset.model;
    const label = document.getElementById("currentModel");
    if (label) label.textContent = opt.querySelector("b").textContent;
    document.getElementById("modelMenu").classList.add("hidden");
    const core = document.getElementById("coreStatus");
    if (core) core.textContent = "PIXTRAL 12B";
    log(`> core switched: ${currentModel.toUpperCase()}`);
  });
});

document.getElementById("modelBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("modelMenu").classList.toggle("hidden");
});
document.addEventListener("click", () => {
  document.getElementById("modelMenu")?.classList.add("hidden");
});

// ===== LOG =====
function log(text) {
  const el = document.getElementById("sysLog");
  if (!el) return;
  el.innerHTML += `<br>${text}`;
  el.scrollTop = el.scrollHeight;
}

// ===== QUICK ASK =====
function quickAsk(text) {
  inputEl.value = text;
  inputEl.dispatchEvent(new Event("input"));
  send();
}

// ===== EXPORT =====
function exportChat() {
  if (!currentChat.length) return alert("No chat to export");
  const text = currentChat.map(m => `${m.role === "ai" ? "DARK GPT" : "YOU"}: ${m.text}`).join("\n\n");
  const blob = new Blob([text], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `dark-gpt-${Date.now()}.txt`;
  a.click();
  log("> chat exported");
}

// ===== UI HELPERS =====
function hideWelcome() {
  if (welcomeEl) welcomeEl.style.display = "none";
}

function scrollDown() {
  if (chatArea) chatArea.scrollTop = chatArea.scrollHeight;
}

function addUserMsg(text) {
  hideWelcome();
  const div = document.createElement("div");
  div.className = "msg user";
  div.innerHTML = `<div class="msg-head"><span class="avatar">U</span><b>FACELESS TECH</b></div><div class="msg-body"></div>`;
  div.querySelector(".msg-body").textContent = text;
  messagesEl.appendChild(div);
  scrollDown();
  return div;
}

// Create AI bubble with typing passing
function createAIMsg() {
  hideWelcome();
  const div = document.createElement("div");
  div.className = "msg ai";
  div.innerHTML = `
    <div class="msg-head">
      <img src="https://i.postimg.cc/WbjmGDWZ/file-000000000d7c82109befb98d54d6fd82.png" class="msg-pfp" alt="Nova">
      <b>DARK GPT</b>
      <span class="msg-time">${new Date().toLocaleTimeString()}</span>
    </div>
    <div class="msg-body"><span class="typed"></span><span class="typing-cursor">▌</span></div>
  `;
  messagesEl.appendChild(div);
  scrollDown();
  return div;
}

// ===== SEND - SSE STREAMING + TYPING PASSING =====
async function send() {
  const text = inputEl.value.trim();
  if (!text || isTyping) return;

  addUserMsg(text);
  currentChat.push({ role: "user", text });
  inputEl.value = "";
  inputEl.style.height = "auto";
  if (sendBtn) sendBtn.classList.add("hidden");

  if (searchingBar) searchingBar.classList.remove("hidden");

  const start = performance.now();
  const aiDiv = createAIMsg();
  const typedEl = aiDiv.querySelector(".typed");
  const cursor = aiDiv.querySelector(".typing-cursor");
  isTyping = true;

  let fullText = "";
  let queue = "";
  let typingDone = false;

  // Typing Passing Engine - types from queue
  const typingInterval = setInterval(() => {
    if (queue.length > 0) {
      if (TYPING_SPEED === 0) {
        fullText += queue;
        queue = "";
      } else {
        const chunk = queue.slice(0, 2);
        queue = queue.slice(2);
        fullText += chunk;
      }
      typedEl.textContent = fullText;
      scrollDown();
    } else if (typingDone) {
      clearInterval(typingInterval);
      if (cursor) cursor.remove();
      isTyping = false;
      currentChat.push({ role: "ai", text: fullText });
      if (window.saveChat) window.saveChat(currentChat);
    }
  }, TYPING_SPEED === 0 ? 10 : TYPING_SPEED);

  log(`> executing [${currentModel}] [${currentStyle}]...`);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: currentModel,
        style: currentStyle,
        messages: currentChat
      })
    });

    if (searchingBar) searchingBar.classList.add("hidden");

    if (!res.ok) {
      let detail = "AI request failed (" + res.status + ").";
      try {
        const errorData = await res.json();
        if (errorData && errorData.error) detail = errorData.error;
      } catch {}
      throw new Error(detail);
    }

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
          if (j.error) {
            queue += "\n⚠️ " + j.error;
          } else if (j.text) {
            queue += j.text;
          }
        } catch {}
      }
    }

    const ms = Math.round(performance.now() - start);
    const lat = document.getElementById("latency");
    if (lat) lat.textContent = ms + " ms";
    log(`> response received [${ms}ms]`);
    typingDone = true;

    // Wait for typing to finish
    await new Promise(r => {
      const check = setInterval(() => {
        if (!isTyping) { clearInterval(check); r(); }
      }, 100);
    });

    // Add action bar
    const tpl = document.getElementById("actionBarTemplate");
    if (tpl) {
      const bar = tpl.content.cloneNode(true);
      aiDiv.appendChild(bar);
      // Wire copy button
      const copyBtn = aiDiv.querySelector('[data-action="copy"]');
      if (copyBtn) copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(fullText);
        copyBtn.style.color = "#00ff88";
      });
      // Wire retry
      const retryBtn = aiDiv.querySelector('[data-action="retry"]');
      if (retryBtn) retryBtn.addEventListener("click", () => {
        inputEl.value = text;
        send();
      });
    }

  } catch (e) {
    if (searchingBar) searchingBar.classList.add("hidden");
    queue += "⚠️ " + (e && e.message ? e.message : "DARK GPT could not complete the request.");
    typingDone = true;
    log("> request error: " + (e && e.message ? e.message : "unknown error"));
  }
}

// ===== INPUT EVENTS =====
if (inputEl) {
  inputEl.addEventListener("input", () => {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 150) + "px";
    if (sendBtn) {
      if (inputEl.value.trim()) sendBtn.classList.remove("hidden");
      else sendBtn.classList.add("hidden");
    }
  });
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
}
if (sendBtn) sendBtn.addEventListener("click", send);

// ===== VOICE =====
document.getElementById("micBtn")?.addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert("Voice not supported");
  const rec = new SR();
  rec.lang = "en-US";
  rec.onresult = e => { inputEl.value = e.results[0][0].transcript; send(); };
  rec.start();
  log("> voice listening...");
});

// ===== CLOCK + STATS =====
setInterval(() => {
  const clock = document.getElementById("clock");
  if (clock) clock.textContent = new Date().toLocaleTimeString();
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const up = document.getElementById("uptime");
  if (up) up.textContent = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
}, 1000);

// ===== MATRIX RAIN =====
const canvas = document.getElementById("matrix");
if (canvas) {
  const ctx = canvas.getContext("2d");
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  resize();
  addEventListener("resize", resize);
  const chars = "01DARKDARK GPT<>/$#@STORMX";
  let drops = Array(Math.floor(innerWidth / 16)).fill(0);
  setInterval(() => {
    ctx.fillStyle = "rgba(3,8,4,0.1)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#00ff88";
    ctx.font = "14px monospace";
    drops.forEach((y, i) => {
      const t = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(t, i * 16, y * 16);
      if (y * 16 > canvas.height && Math.random() > 0.98) drops[i] = 0;
      drops[i]++;
    });
  }, 50);
}

// ===== NEW CHAT =====
function startNewChat() {
  messagesEl.innerHTML = "";
  currentChat = [];
  if (welcomeEl) welcomeEl.style.display = "";
  log("> new chat started");
}
document.getElementById("newChatBtn")?.addEventListener("click", startNewChat);
document.getElementById("newChatTopBtn")?.addEventListener("click", startNewChat);

// Expose for history.js
window.novaSend = send;
window.novaStartNewChat = startNewChat;
window.novaLoadChat = (msgs) => {
  currentChat = msgs;
  messagesEl.innerHTML = "";
  hideWelcome();
  msgs.forEach(m => {
    if (m.role === "user") addUserMsg(m.text);
    else {
      const d = createAIMsg();
      d.querySelector(".typed").textContent = m.text;
      d.querySelector(".typing-cursor")?.remove();
    }
  });
};

console.log("🌑 DARK GPT v5.0 loaded - FACELESS TECH");
