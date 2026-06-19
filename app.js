"use strict";

/* =========================================================
   はなそうボード — AAC コミュニケーションボード
   ロジック（このファイル）と 中身（board データ）を分離。
   保存先は localStorage。エクスポート/インポートでJSON共有可。
   ========================================================= */

const STORAGE_KEY = "aac-board:v1";

// ---- 状態 ----
let board = loadBoard();
let activeCat = board.categories[0]?.id ?? null;
let editMode = false;
let sentence = []; // 文を作る用のカード配列
const synth = window.speechSynthesis;
let voices = [];

// ---- 要素 ----
const $ = (sel) => document.querySelector(sel);
const el = {
  title: $("#boardTitle"),
  tabs: $("#categoryTabs"),
  grid: $("#grid"),
  sentenceBar: $("#sentenceBar"),
  sentenceItems: $("#sentenceItems"),
  sentenceToggle: $("#sentenceToggle"),
  modeToggle: $("#modeToggle"),
  menuBtn: $("#menuBtn"),
  menuDialog: $("#menuDialog"),
  cardDialog: $("#cardDialog"),
};

/* ===== 保存・読み込み ===== */
function loadBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return structuredClone(window.DEFAULT_BOARD);
}
function saveBoard() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
  } catch (e) {
    alert("ほぞんできませんでした: " + e.message);
  }
}
function uid() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ===== 音声 ===== */
function loadVoices() {
  voices = synth ? synth.getVoices() : [];
}
function pickVoice() {
  if (!voices.length) return null;
  const wanted = board.settings.voiceURI;
  if (wanted) {
    const v = voices.find((v) => v.voiceURI === wanted);
    if (v) return v;
  }
  return voices.find((v) => /ja|JP/i.test(v.lang)) || voices[0];
}
function speak(text) {
  if (!synth || !text) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = (v && v.lang) || "ja-JP";
  u.rate = board.settings.rate ?? 1;
  u.pitch = board.settings.pitch ?? 1;
  synth.speak(u);
}

/* ===== 描画 ===== */
function applySettings() {
  document.documentElement.style.setProperty("--cols", board.settings.columns ?? 4);
  el.title.textContent = board.title || "はなそうボード";
  document.title = (board.title || "はなそうボード") + " — AAC";
  // 文モード
  const on = !!board.settings.sentenceMode;
  el.sentenceBar.hidden = !on;
  el.sentenceToggle.setAttribute("aria-pressed", String(on));
}

function renderTabs() {
  el.tabs.innerHTML = "";
  board.categories.forEach((cat) => {
    const b = document.createElement("button");
    b.className = "tab";
    b.textContent = cat.name;
    b.setAttribute("aria-selected", String(cat.id === activeCat));
    b.addEventListener("click", () => {
      activeCat = cat.id;
      render();
    });
    if (editMode) {
      b.addEventListener("dblclick", () => renameCategory(cat));
      b.title = "ダブルタップで名前へんこう";
    }
    el.tabs.appendChild(b);
  });
  if (editMode) {
    const add = document.createElement("button");
    add.className = "tab tab--add";
    add.textContent = "＋ カテゴリ";
    add.addEventListener("click", addCategory);
    el.tabs.appendChild(add);
  }
}

function currentCategory() {
  return board.categories.find((c) => c.id === activeCat) || board.categories[0];
}

function renderGrid() {
  el.grid.innerHTML = "";
  const cat = currentCategory();
  if (!cat) return;
  cat.cards.forEach((card, idx) => {
    el.grid.appendChild(buildCard(card, cat, idx));
  });
  // ＋ ついか カード（編集モードのみ表示はCSS制御）
  const add = document.createElement("button");
  add.className = "card card--add";
  add.innerHTML = `<span class="card__emoji">＋</span><span class="card__label">ついか</span>`;
  add.addEventListener("click", () => openCardDialog(null, cat));
  el.grid.appendChild(add);
}

function buildCard(card, cat, idx) {
  const div = document.createElement("button");
  div.className = "card";
  div.style.setProperty("--card-bg", card.color || "#fff");
  div.dataset.id = card.id;
  div.innerHTML = `
    <span class="card__emoji">${escapeHtml(card.emoji || "")}</span>
    <span class="card__label">${escapeHtml(card.label || "")}</span>
    <button class="card__edit" title="へんしゅう">✏️</button>
    <button class="card__move card__move--left" title="ひだりへ">◀</button>
    <button class="card__move card__move--right" title="みぎへ">▶</button>
  `;
  // タップ = しゃべる or 文に追加
  div.addEventListener("click", (e) => {
    if (editMode) return; // 編集中は本体タップ無効
    flashSpeaking(div);
    const text = card.say || card.label;
    if (board.settings.sentenceMode) {
      sentence.push(card);
      renderSentence();
      speak(text);
    } else {
      speak(text);
    }
  });
  // 編集ボタン
  div.querySelector(".card__edit").addEventListener("click", (e) => {
    e.stopPropagation();
    openCardDialog(card, cat);
  });
  div.querySelector(".card__move--left").addEventListener("click", (e) => {
    e.stopPropagation();
    moveCard(cat, idx, -1);
  });
  div.querySelector(".card__move--right").addEventListener("click", (e) => {
    e.stopPropagation();
    moveCard(cat, idx, +1);
  });
  return div;
}

function flashSpeaking(div) {
  div.classList.add("is-speaking");
  setTimeout(() => div.classList.remove("is-speaking"), 600);
}

function renderSentence() {
  el.sentenceItems.innerHTML = "";
  if (!sentence.length) {
    el.sentenceItems.innerHTML = `<span class="sentence__empty">カードをおすと ここに ならびます</span>`;
    return;
  }
  sentence.forEach((card) => {
    const chip = document.createElement("span");
    chip.className = "sentence__chip";
    chip.innerHTML = `<span class="emoji">${escapeHtml(card.emoji || "")}</span>${escapeHtml(card.label || "")}`;
    el.sentenceItems.appendChild(chip);
  });
}

function render() {
  applySettings();
  renderTabs();
  renderGrid();
  renderSentence();
}

/* ===== 編集アクション ===== */
function moveCard(cat, idx, dir) {
  const j = idx + dir;
  if (j < 0 || j >= cat.cards.length) return;
  [cat.cards[idx], cat.cards[j]] = [cat.cards[j], cat.cards[idx]];
  saveBoard();
  renderGrid();
}

function openCardDialog(card, cat) {
  const isNew = !card;
  $("#cardDialogTitle").textContent = isNew ? "カードをついか" : "カードをへんしゅう";
  $("#cardId").value = card?.id || "";
  $("#cardLabel").value = card?.label || "";
  $("#cardEmoji").value = card?.emoji || "";
  $("#cardSay").value = card?.say || "";
  $("#cardColor").value = card?.color || "#ffffff";
  $("#cardDelete").hidden = isNew;
  el.cardDialog._cat = cat;
  el.cardDialog.showModal();
}

function addCategory() {
  const name = prompt("あたらしいカテゴリの名前");
  if (!name) return;
  const cat = { id: uid(), name: name.trim(), cards: [] };
  board.categories.push(cat);
  activeCat = cat.id;
  saveBoard();
  render();
}
function renameCategory(cat) {
  const name = prompt("カテゴリの名前", cat.name);
  if (name == null) return;
  const t = name.trim();
  if (!t) {
    if (board.categories.length <= 1) return alert("カテゴリは1つ以上ひつようです");
    if (confirm(`カテゴリ「${cat.name}」をけしますか？`)) {
      board.categories = board.categories.filter((c) => c.id !== cat.id);
      activeCat = board.categories[0].id;
    }
  } else {
    cat.name = t;
  }
  saveBoard();
  render();
}

/* ===== ダイアログのボタン（明示的な click で確実に処理） ===== */
// 入力欄で Enter → 保存（フォーム送信で勝手に閉じない）
el.cardDialog.querySelector("form").addEventListener("submit", (e) => {
  e.preventDefault();
  $("#cardSave").click();
});
$("#cardCancel").addEventListener("click", () => el.cardDialog.close());
$("#cardSave").addEventListener("click", () => {
  const cat = el.cardDialog._cat;
  const id = $("#cardId").value;
  const data = {
    label: $("#cardLabel").value.trim(),
    emoji: $("#cardEmoji").value.trim(),
    say: $("#cardSay").value.trim(),
    color: $("#cardColor").value,
  };
  if (!data.label) {
    $("#cardLabel").focus();
    return;
  }
  if (id) {
    const card = cat.cards.find((c) => c.id === id);
    Object.assign(card, data);
  } else {
    cat.cards.push({ id: uid(), ...data });
  }
  saveBoard();
  renderGrid();
  el.cardDialog.close();
});
$("#cardDelete").addEventListener("click", () => {
  const cat = el.cardDialog._cat;
  const id = $("#cardId").value;
  if (id && confirm("このカードをけしますか？")) {
    cat.cards = cat.cards.filter((c) => c.id !== id);
    saveBoard();
    renderGrid();
  }
  el.cardDialog.close("cancel");
});
$("#cardPreview").addEventListener("click", () => {
  speak($("#cardSay").value.trim() || $("#cardLabel").value.trim());
});

/* ===== ヘッダーのボタン ===== */
el.modeToggle.addEventListener("click", () => {
  editMode = !editMode;
  document.body.classList.toggle("edit", editMode);
  el.modeToggle.textContent = editMode ? "✅ かんりょう" : "🔒 へんしゅう";
  el.modeToggle.title = editMode ? "へんしゅうをおえる" : "へんしゅうモード";
  render();
});
el.sentenceToggle.addEventListener("click", () => {
  board.settings.sentenceMode = !board.settings.sentenceMode;
  if (!board.settings.sentenceMode) sentence = [];
  saveBoard();
  render();
});
$("#sentenceSpeak").addEventListener("click", () => {
  const text = sentence.map((c) => c.say || c.label).join("、");
  speak(text);
});
$("#sentenceBack").addEventListener("click", () => {
  sentence.pop();
  renderSentence();
});
$("#sentenceClear").addEventListener("click", () => {
  sentence = [];
  renderSentence();
});

/* ===== 設定メニュー ===== */
el.menuBtn.addEventListener("click", openMenu);
function openMenu() {
  $("#setTitle").value = board.title || "";
  $("#setRate").value = board.settings.rate ?? 1;
  $("#setPitch").value = board.settings.pitch ?? 1;
  $("#setCols").value = board.settings.columns ?? 4;
  updateMenuLabels();
  fillVoiceSelect();
  el.menuDialog.showModal();
}
function updateMenuLabels() {
  $("#rateVal").textContent = Number($("#setRate").value).toFixed(1);
  $("#pitchVal").textContent = Number($("#setPitch").value).toFixed(1);
  $("#colsVal").textContent = $("#setCols").value;
}
function fillVoiceSelect() {
  const sel = $("#setVoice");
  sel.innerHTML = "";
  const auto = document.createElement("option");
  auto.value = "";
  auto.textContent = "じどう（日本語）";
  sel.appendChild(auto);
  voices.forEach((v) => {
    const o = document.createElement("option");
    o.value = v.voiceURI;
    o.textContent = `${v.name} (${v.lang})`;
    sel.appendChild(o);
  });
  sel.value = board.settings.voiceURI || "";
}
["setRate", "setPitch", "setCols"].forEach((id) => {
  $("#" + id).addEventListener("input", () => {
    board.settings.rate = Number($("#setRate").value);
    board.settings.pitch = Number($("#setPitch").value);
    board.settings.columns = Number($("#setCols").value);
    updateMenuLabels();
    document.documentElement.style.setProperty("--cols", board.settings.columns);
    saveBoard();
  });
});
$("#setTitle").addEventListener("input", () => {
  board.title = $("#setTitle").value;
  el.title.textContent = board.title || "はなそうボード";
  saveBoard();
});
$("#setVoice").addEventListener("change", () => {
  board.settings.voiceURI = $("#setVoice").value;
  saveBoard();
  speak("こんにちは");
});

/* ===== エクスポート / インポート / リセット ===== */
$("#exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(board, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const safe = (board.title || "board").replace(/[^\w぀-ヿ一-龯-]+/g, "_");
  a.download = `${safe}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
$("#importBtn").addEventListener("click", () => $("#importFile").click());
$("#importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data.categories || !Array.isArray(data.categories)) throw new Error("形式がちがいます");
    board = data;
    activeCat = board.categories[0]?.id ?? null;
    sentence = [];
    saveBoard();
    render();
    el.menuDialog.close();
    alert("よみこみました！");
  } catch (err) {
    alert("よみこめませんでした: " + err.message);
  }
  e.target.value = "";
});
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("さいしょの状態にもどします。いまの内容はきえます。よろしいですか？")) return;
  board = structuredClone(window.DEFAULT_BOARD);
  activeCat = board.categories[0].id;
  sentence = [];
  saveBoard();
  render();
  el.menuDialog.close();
});

/* ===== ユーティリティ ===== */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ===== 初期化 ===== */
if (synth) {
  loadVoices();
  synth.addEventListener?.("voiceschanged", () => {
    loadVoices();
    if (el.menuDialog.open) fillVoiceSelect();
  });
}
render();

// Service Worker（オフライン対応）
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
