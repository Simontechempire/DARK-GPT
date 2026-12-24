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
      window.location.href = "../index.html";
    }
  });
}

function renderVoices() {
  const box = document.getElementById("voiceOptions");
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
    btn.className = "voice-btn" + (v.id === saved ? " active" : "");
    btn.dataset.voice = v.id;
    const left = document.createElement("span");
    left.innerHTML = "<b>" + v.label + "</b><small>" + v.desc + "</small>";
    const check = document.createElement("span");
    check.className = "check";
    check.textContent = v.id === saved ? "✓" : "";
    btn.appendChild(left);
    btn.appendChild(check);
    btn.addEventListener("click", () => {
      document.querySelectorAll(".voice-btn").forEach(b => {
        b.classList.remove("active");
        const c = b.querySelector(".check");
        if (c) c.textContent = "";
      });
      btn.classList.add("active");
      check.textContent = "✓";
      localStorage.setItem("dark_nova_voice", v.id);
      if (window.playVoicePreview) window.playVoicePreview(v.id);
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

document.querySelectorAll("[data-model]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-model]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    localStorage.setItem("dark_nova_model", btn.dataset.model);
  });
});

const savedModel = localStorage.getItem("dark_nova_model") || "gemini";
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
  });
}

const testBtn = document.getElementById("testVoiceBtn");
if (testBtn) {
  testBtn.addEventListener("click", () => {
    const v = localStorage.getItem("dark_nova_voice") || "Bix";
    if (window.playVoicePreview) window.playVoicePreview(v);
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
      localStorage.removeItem("dark_nova_history_v1");
      div.remove();
    };
  });
}

renderVoices();
showList();
