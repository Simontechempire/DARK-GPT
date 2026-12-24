const settingsList = document.getElementById("settingsList");
const backBtn = document.getElementById("backBtn");
const pageTitle = document.getElementById("pageTitle");
const detailPages = document.querySelectorAll(".settings-detail");
let currentPage = null;
function showList() {
  currentPage = null;
  detailPages.forEach(p => p.classList.add("hidden"));
  if (settingsList) settingsList.classList.remove("hidden");
  if (pageTitle) pageTitle.textContent = "Settings";
}
function openPage(name) {
  currentPage = name;
  if (settingsList) settingsList.classList.add("hidden");
  detailPages.forEach(p => p.classList.add("hidden"));
  const page = document.getElementById(name + "Page");
  if (page) page.classList.remove("hidden");
  if (pageTitle) {
    const titles = { voice: "Voice", appearance: "Appearance", theme: "Theme", model: "Model", history: "History", language: "Language", about: "About" };
    pageTitle.textContent = titles[name] || "Settings";
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll(".setting-row").forEach(row => {
  row.addEventListener("click", () => {
    openPage(row.dataset.page);
  });
});
if (backBtn) {
  backBtn.addEventListener("click", () => {
    if (currentPage) {
      showList();
    } else {
      window.location.href = "/";
    }
  });
}
function renderVoices() {
  const box = document.getElementById("voiceOptions") || document.getElementById("voiceList");
  if (!box) return;
  const list = window.DARK_NOVA_VOICES || [
    { id: "Bix", label: "Bix", desc: "Smooth and calm" },
    { id: "Sira", label: "Sira", desc: "Clear and soft" },
    { id: "Lexa", label: "Lexa", desc: "Friendly and warm" },
    { id: "Gio", label: "Gio", desc: "Smart and natural" },
    { id: "Vex", label: "Vex", desc: "Deep and cool" },
    { id: "Nova", label: "Nova", desc: "Dark Nova original" },
    { id: "Luna", label: "Luna", desc: "Soft female - calm" },
    { id: "Aria", label: "Aria", desc: "Trending TikTok voice" },
    { id: "Echo", label: "Echo", desc: "Deep male - bold" },
    { id: "Zara", label: "Zara", desc: "Trending AI voice" },
    { id: "Male", label: "Male", desc: "Classic male voice" },
    { id: "Female", label: "Female", desc: "Classic female voice" }
  ];
  const saved = localStorage.getItem("dark_nova_voice") || "Bix";
  box.innerHTML = "";
  list.forEach(v => {
    const btn = document.createElement("button");
    btn.className = "voice-btn option-btn" + (v.id === saved ? " active" : "");
    btn.dataset.voice = v.id;
    const left = document.createElement("span");
    left.innerHTML = "<b>" + v.label + "</b><small>" + v.desc + "</small>";
    const check = document.createElement("span");
    check.className = "check";
    check.textContent = v.id === saved ? "✓" : "";
    btn.appendChild(left);
    btn.appendChild(check);
    btn.addEventListener("click", () => {
      document.querySelectorAll(".voice-btn, .option-btn").forEach(b => {
        b.classList.remove("active");
        const c = b.querySelector(".check");
        if (c) c.textContent = "";
      });
      btn.classList.add("active");
      check.textContent = "✓";
      localStorage.setItem("dark_nova_voice", v.id);
      if (window.playVoicePreview) window.playVoicePreview(v.id);
      else if (window.speakWithVoice) window.speakWithVoice("Hello, I am Dark Nova. This is " + v.id + " voice.", v.id);
    });
    box.appendChild(btn);
  });
}
document.querySelectorAll(".speed-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    localStorage.setItem("dark_nova_rate", btn.dataset.rate);
  });
});
const savedRate = localStorage.getItem("dark_nova_rate") || "1";
document.querySelectorAll(".speed-btn").forEach(b => {
  b.classList.toggle("active", b.dataset.rate === savedRate);
});
const savedTheme = localStorage.getItem("dark_nova_appearance") || localStorage.getItem("dark_nova_theme") || "dark";
document.querySelectorAll("[data-theme]").forEach(b => {
  const v = b.dataset.theme === "auto" ? "system" : b.dataset.theme;
  const s = savedTheme === "auto" ? "system" : savedTheme;
  b.classList.toggle("active", v === s);
});
document.querySelectorAll("[data-theme]").forEach(btn => {
  btn.addEventListener("click", () => {
    const v = btn.dataset.theme === "auto" ? "system" : btn.dataset.theme;
    if (window.applyAppearance) window.applyAppearance(v);
    else if (window.applyTheme) window.applyTheme(v);
    document.querySelectorAll("[data-theme]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});
document.querySelectorAll(".appearance-color").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".appearance-color").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    if (window.applyUserColor) window.applyUserColor(btn.dataset.color);
    localStorage.setItem("dark_nova_user_color", btn.dataset.color);
  });
});
const savedColor = localStorage.getItem("dark_nova_user_color") || "#ffffff";
document.querySelectorAll(".appearance-color").forEach(b => {
  b.classList.toggle("selected", b.dataset.color === savedColor);
});
const modelSummary = document.getElementById("modelSummary");
function modelName(model) { return model === "groq" ? "Groq Fast" : model === "gemini" ? "Gemini Smart" : "DARK GPT Auto"; }
if (modelSummary) modelSummary.textContent = modelName(savedModel);
document.querySelectorAll("[data-model]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-model]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    localStorage.setItem("dark_nova_model", btn.dataset.model);
    if (modelSummary) modelSummary.textContent = modelName(btn.dataset.model);
  });
});
const savedModel = localStorage.getItem("dark_nova_model") || "auto";
document.querySelectorAll("[data-model]").forEach(b => {
  b.classList.toggle("active", b.dataset.model === savedModel);
});
document.querySelectorAll("[data-lang]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-lang]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    localStorage.setItem("dark_nova_lang", btn.dataset.lang);
  });
});
const savedLang = localStorage.getItem("dark_nova_lang") || "auto";
document.querySelectorAll("[data-lang]").forEach(b => {
  b.classList.toggle("active", b.dataset.lang === savedLang);
});
const autoToggle = document.getElementById("autoSpeakToggle");
const autoDot = document.getElementById("autoSpeakDot");
if (autoToggle && autoDot) {
  if (localStorage.getItem("dark_nova_auto_speak") === "on") autoDot.classList.add("on");
  autoToggle.addEventListener("click", () => {
    const isOn = autoDot.classList.toggle("on");
    localStorage.setItem("dark_nova_auto_speak", isOn ? "on" : "off");
    if (isOn && window.speakWithVoice) window.speakWithVoice("Auto speak is on. I will read my answers out loud.", localStorage.getItem("dark_nova_voice") || "Bix");
  });
}
const testBtn = document.getElementById("testVoiceBtn");
if (testBtn) {
  testBtn.addEventListener("click", () => {
    const v = localStorage.getItem("dark_nova_voice") || "Bix";
    if (window.playVoicePreview) window.playVoicePreview(v);
    else if (window.speakWithVoice) window.speakWithVoice("Hello, I am Dark Nova. This is a voice test.", v);
  });
}
const clearBtn = document.getElementById("clearHistoryBtn");
if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    const div = document.createElement("div");
    div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center;z-index:100";
    div.innerHTML = '<div style="background:#212121;width:100%;max-width:500px;border-radius:24px 24px 0 0;padding:24px 20px 32px"><h3 style="font-size:18px;margin-bottom:8px">Clear all history?</h3><p style="font-size:14px;color:#d1d1d1;line-height:1.5">This cannot be undone.</p><button id="yesClear" style="width:100%;padding:13px;border-radius:999px;background:#ff4444;color:white;font-weight:600;margin-top:20px">Yes, Clear</button><button id="noClear" style="width:100%;padding:13px;border-radius:999px;background:#2f2f2f;color:white;margin-top:8px">Cancel</button></div>';
    document.body.appendChild(div);
    document.getElementById("noClear").onclick = () => div.remove();
    div.onclick = (e) => { if (e.target === div) div.remove(); };
    document.getElementById("yesClear").onclick = () => {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) keys.push(k); }
      keys.forEach(k => { if (k.startsWith("dark_nova_chats") || k.startsWith("dark_nova_history") || k.startsWith("dark_nova_progress_") || k === "dark_nova_last_chat_id") localStorage.removeItem(k); });
      localStorage.removeItem("dark_nova_chats");
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("dark_nova_progress_") || key === "dark_nova_chats" || key === "dark_nova_history_v1" || key === "dark_nova_last_chat_id")) keys.push(key);
      }
      keys.forEach(key => localStorage.removeItem(key));
      const count = document.getElementById("historyCount");
      if (count) count.textContent = "0 chats saved on this device.";
      div.remove();
      if (window.showToast) window.showToast("History cleared");
    };
  });
}
const stopVoiceBtn = document.getElementById("stopVoiceBtn");
if (stopVoiceBtn) stopVoiceBtn.addEventListener("click", () => {
  if (window.stopVoice) window.stopVoice();
  else if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});
const historyCount = document.getElementById("historyCount");
if (historyCount) {
  try { const chats = JSON.parse(localStorage.getItem("dark_nova_chats") || "[]"); historyCount.textContent = (Array.isArray(chats) ? chats.length : 0) + " chats saved on this device."; }
  catch { historyCount.textContent = "0 chats saved on this device."; }
}
renderVoices();
showList();
