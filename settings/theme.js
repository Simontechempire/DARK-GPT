function getSavedAppearance() {
  return localStorage.getItem("dark_nova_appearance") || localStorage.getItem("dark_nova_theme") || "dark";
}
function resolveAppearance(mode) {
  if (mode === "auto" || mode === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode === "light" ? "light" : "dark";
}
function applyAppearance(mode) {
  const m = mode || getSavedAppearance();
  const real = resolveAppearance(m);
  document.body.dataset.theme = real;
  document.documentElement.dataset.theme = real;
  document.body.dataset.appearance = m;
  document.documentElement.dataset.appearance = m;
  const root = document.documentElement;
  if (real === "light") {
    root.style.setProperty("--bg", "#ffffff");
    root.style.setProperty("--surface", "#f0f4f9");
    root.style.setProperty("--surface-2", "#e4e8ec");
    root.style.setProperty("--text", "#1f1f1f");
    root.style.setProperty("--muted", "#5f6368");
    root.style.setProperty("--border", "#dadce0");
    root.style.setProperty("--bubble-user", "#f0f4f9");
    root.style.setProperty("--bubble-ai", "transparent");
    root.style.setProperty("--code-bg", "#f8f9fa");
    root.style.setProperty("--code-text", "#1f1f1f");
    document.body.style.background = "#ffffff";
    document.body.style.color = "#1f1f1f";
  } else {
    root.style.setProperty("--bg", "#131314");
    root.style.setProperty("--surface", "#1e1f20");
    root.style.setProperty("--surface-2", "#2e2f30");
    root.style.setProperty("--text", "#ffffff");
    root.style.setProperty("--muted", "#9aa0a6");
    root.style.setProperty("--border", "#2e2f30");
    root.style.setProperty("--bubble-user", "#1e1f20");
    root.style.setProperty("--bubble-ai", "transparent");
    root.style.setProperty("--code-bg", "#0d0d0d");
    root.style.setProperty("--code-text", "#e3e3e3");
    document.body.style.background = "#131314";
    document.body.style.color = "#ffffff";
  }
  localStorage.setItem("dark_nova_appearance", m);
  localStorage.setItem("dark_nova_theme", m);
  document.querySelectorAll("[data-theme]").forEach(b => {
    const v = b.dataset.theme === "auto" ? "system" : b.dataset.theme;
    b.classList.toggle("active", v === m || (m === "auto" && v === "system") || (m === "system" && v === "system"));
  });
  return real;
}
function applyUserColor(color) {
  const c = color || localStorage.getItem("dark_nova_user_color") || localStorage.getItem("dark_nova_appearance_color") || localStorage.getItem("dark_nova_text_color") || "#ffffff";
  document.documentElement.style.setProperty("--user-text-color", c);
  localStorage.setItem("dark_nova_user_color", c);
  localStorage.setItem("dark_nova_appearance_color", c);
  localStorage.setItem("dark_nova_text_color", c);
  document.querySelectorAll(".appearance-color").forEach(b => b.classList.toggle("selected", b.dataset.color === c));
  return c;
}
function applyTheme(theme) { return applyAppearance(theme); }
window.applyTheme = applyTheme;
window.applyAppearance = applyAppearance;
window.applyUserColor = applyUserColor;
window.getSavedAppearance = getSavedAppearance;
document.addEventListener("DOMContentLoaded", () => {
  applyAppearance();
  applyUserColor();
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      const saved = getSavedAppearance();
      if (saved === "auto" || saved === "system") applyAppearance(saved);
    });
  }
  let pickedColor = localStorage.getItem("dark_nova_user_color") || "#ffffff";
  document.querySelectorAll(".appearance-color").forEach(btn => {
    if (btn.dataset.color === pickedColor) btn.classList.add("selected");
    btn.addEventListener("click", () => {
      pickedColor = btn.dataset.color;
      document.querySelectorAll(".appearance-color").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      applyUserColor(pickedColor);
    });
  });
  const saveBtn = document.getElementById("appearanceSaveBtn");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      applyUserColor(pickedColor);
      const old = saveBtn.textContent;
      saveBtn.textContent = "Saved";
      setTimeout(() => { saveBtn.textContent = old; }, 1500);
    });
  }
  document.querySelectorAll("[data-theme]").forEach(btn => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.theme;
      const final = v === "auto" ? "system" : v;
      applyAppearance(final);
    });
  });
});
