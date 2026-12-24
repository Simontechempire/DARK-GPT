const IMAGE_PHRASES = {
  ask: [
    "I can create that for you. Want me to continue?",
    "Got it. I can make that picture for you. Continue?",
    "I can do that. Should I create it now?"
  ],
  userYes: [
    "Yes, create it.",
    "Yes, go ahead.",
    "Yes, continue."
  ],
  userNo: [
    "No, stop for now, thanks.",
    "No, do not create it now.",
    "No, let us stop here."
  ],
  cannotEdit: [
    "I can see your photo. I cannot edit uploaded photos yet, but I can describe it for you, or create a new picture inspired by it.",
    "I can see it clearly. I cannot change uploaded photos yet, but I can tell you what is in it, or make a new one like it."
  ],
  error: [
    "Image failed to create. Please try again with a simpler description.",
    "Sorry, that image did not load. Try again."
  ]
};
function randomPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function makePill(type, text) {
  const s = document.createElement("span");
  s.className = "dn-pill dn-pill-" + type;
  s.textContent = text;
  return s;
}
window.DN_Pill = makePill;
function isImageRequest(text) {
  const t = text.toLowerCase();
  return t.includes("create image") || t.includes("make image") || t.includes("generate image") || t.includes("make a pic") || t.includes("create a pic") || t.includes("draw") || t.includes("birthday pic") || t.includes("make me a picture") || t.includes("create a picture") || t.includes("generate a picture") || t.includes("make a photo") || t.includes("create a photo") || t.includes("design a picture") || t.includes("draw me") || t.includes("image of") || t.includes("picture of");
}
window.DN_isImageRequest = isImageRequest;
function isPhotoEditRequest(text) {
  const t = text.toLowerCase();
  return t.includes("[photo:") && (t.includes("edit") || t.includes("change") || t.includes("remove") || t.includes("make me") || t.includes("turn me"));
}
window.DN_isPhotoEditRequest = isPhotoEditRequest;
function showImageConsent(container, originalPrompt) {
  if (isPhotoEditRequest(originalPrompt)) {
    const wrap = document.createElement("div");
    wrap.className = "dn-image-consent";
    const msg = document.createElement("div");
    msg.className = "dn-consent-text";
    msg.textContent = randomPick(IMAGE_PHRASES.cannotEdit);
    wrap.appendChild(msg);
    container.appendChild(wrap);
    return;
  }
  const wrap = document.createElement("div");
  wrap.className = "dn-image-consent";
  const pill = makePill("waiting", "Waiting");
  const msg = document.createElement("div");
  msg.className = "dn-consent-text";
  msg.appendChild(pill);
  msg.appendChild(document.createTextNode(" " + randomPick(IMAGE_PHRASES.ask)));
  wrap.appendChild(msg);
  const poll = document.createElement("div");
  poll.className = "dn-poll";
  let selected = null;
  const yesRow = document.createElement("button");
  yesRow.className = "dn-poll-row";
  yesRow.innerHTML = "<span>Yes, continue</span><span class=\"dn-poll-dot\"></span>";
  const noRow = document.createElement("button");
  noRow.className = "dn-poll-row";
  noRow.innerHTML = "<span>No, stop</span><span class=\"dn-poll-dot\"></span>";
  const sendBtn = document.createElement("button");
  sendBtn.className = "dn-poll-send";
  sendBtn.textContent = "Send";
  sendBtn.style.display = "none";
  function select(which) {
    selected = which;
    yesRow.classList.toggle("selected", which === "yes");
    noRow.classList.toggle("selected", which === "no");
    sendBtn.style.display = "block";
  }
  yesRow.onclick = () => select("yes");
  noRow.onclick = () => select("no");
  sendBtn.onclick = () => {
    poll.remove();
    const userMsgText = selected === "yes" ? randomPick(IMAGE_PHRASES.userYes) : randomPick(IMAGE_PHRASES.userNo);
    addUserMessage(userMsgText);
    if (selected === "yes") {
      startImageGeneration(container, originalPrompt);
    } else {
      addAIMessage("Okay, no problem. I stopped. I am here when you need me.");
    }
  };
  poll.appendChild(yesRow);
  poll.appendChild(noRow);
  poll.appendChild(sendBtn);
  wrap.appendChild(poll);
  container.appendChild(wrap);
}
async function startImageGeneration(container, prompt) {
  const box = document.createElement("div");
  box.className = "dn-image-box";
  const pill = makePill("working", "Working");
  box.appendChild(pill);
  const grid = document.createElement("div");
  grid.className = "dn-dot-grid";
  for (let i = 0; i < 120; i++) {
    const d = document.createElement("span");
    d.className = "dn-dot";
    d.style.setProperty("--i", i % 12);
    grid.appendChild(d);
  }
  box.appendChild(grid);
  container.appendChild(box);
  const nameMatch = prompt.match(/name is (\w+)|my name is (\w+)|name (\w+)/i);
  const name = nameMatch ? (nameMatch[1] || nameMatch[2] || nameMatch[3]) : "";
  let cleanPrompt = prompt.replace(/add my name|put my name|my birthday|my name/gi, "").trim();
  if (!cleanPrompt) cleanPrompt = prompt;
  cleanPrompt = cleanPrompt + ", no text, no words, no letters, high quality, detailed";
  const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(cleanPrompt) + "?width=1024&height=1024&nologo=true&seed=" + Date.now();
  const img = new Image();
  img.className = "dn-gen-image";
  img.alt = "Generated image";
  img.onload = () => {
    grid.remove();
    pill.textContent = "Done";
    pill.className = "dn-pill dn-pill-done";
    box.appendChild(img);
    requestAnimationFrame(() => img.classList.add("reveal"));
    if (name) {
      const overlay = document.createElement("div");
      overlay.className = "dn-name-overlay";
      overlay.textContent = name;
      box.appendChild(overlay);
    }
    const actions = document.createElement("div");
    actions.className = "dn-image-actions";
    const dl = document.createElement("a");
    dl.className = "dn-image-btn";
    dl.textContent = "Download";
    dl.href = url;
    dl.download = "dark-nova-image.jpg";
    dl.target = "_blank";
    dl.rel = "noopener";
    const retry = document.createElement("button");
    retry.className = "dn-image-btn";
    retry.textContent = "Retry";
    retry.onclick = () => {
      box.remove();
      startImageGeneration(container, prompt);
    };
    actions.appendChild(dl);
    actions.appendChild(retry);
    box.appendChild(actions);
  };
  img.onerror = () => {
    grid.remove();
    pill.textContent = "Error";
    pill.className = "dn-pill dn-pill-error";
    const t = document.createElement("div");
    t.textContent = randomPick(IMAGE_PHRASES.error);
    box.appendChild(t);
    const retry = document.createElement("button");
    retry.className = "dn-image-btn";
    retry.textContent = "Try again";
    retry.onclick = () => {
      box.remove();
      startImageGeneration(container, prompt);
    };
    box.appendChild(retry);
  };
  img.src = url;
}
window.DN_showImageConsent = showImageConsent;
window.DN_startImage = startImageGeneration;
