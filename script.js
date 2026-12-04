"use strict";

// 区画の割合（合計100）は、ルーレットの面積と当選確率の両方に使います。
const prizeColors = ["#f77d79", "#ffbd69", "#ffe38a", "#8ed7b5", "#86c9ed", "#c5a5e5", "#ed9ec5", "#b9d985", "#8acfc7", "#e7a991"];
const prizes = [
  { name: "1等賞", weight: 4, color: "#f77d79" },
  { name: "2等賞", weight: 8, color: "#ffbd69" },
  { name: "3等賞", weight: 12, color: "#ffe38a" },
  { name: "4等賞", weight: 18, color: "#8ed7b5" },
  { name: "5等賞", weight: 24, color: "#86c9ed" },
  { name: "6等賞", weight: 34, color: "#c5a5e5" }
];
let sectors = [];
const storageKey = "english-lucky-wheel-prizes";
const canvas = document.getElementById("wheelCanvas");
const context = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const settingsButton = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const settingsForm = document.getElementById("settingsForm");
const settingsError = document.getElementById("settingsError");
const resultOverlay = document.getElementById("resultOverlay");
const characterImage = document.getElementById("characterImage");
const speechBubble = document.getElementById("speechBubble");
const instruction = document.getElementById("instruction");
const backgroundMusic = document.getElementById("backgroundMusic");
const bgmButton = document.getElementById("bgmButton");
const buttonSound = document.getElementById("buttonSound");
const resultSound = document.getElementById("resultSound");
const audioStatus = document.getElementById("audioStatus");
const fullCircle = Math.PI * 2;
const totalWeight = 100;
let angle = 0;
let state = "ready";
let previousTime = null;
let stopStart = 0;
let stopAngle = 0;
let stopDistance = 0;
const spinSpeed = 0.008;
let stopDuration = 0;
let bgmStarting = false;
let bgmUserPaused = false;
let bgmRequest = 0;
let resultSoundReady;

function reportAudioError(name, error) {
  audioStatus.dataset.failed = name;
  audioStatus.textContent = `${name}を再生できませんでした。音声ファイルと端末の音量を確認してください。`;
  console.error(`${name}を再生できませんでした。`, error);
}

function startBackgroundMusic() {
  if (!backgroundMusic.paused || bgmStarting) return;
  bgmStarting = true;
  const request = ++bgmRequest;
  backgroundMusic.play().catch((error) => {
    if (request === bgmRequest || error.name !== "AbortError") {
      reportAudioError("BGM", error);
    }
  }).finally(() => {
    if (request === bgmRequest) bgmStarting = false;
  });
}

function prepareResultSound() {
  if (resultSoundReady) return;
  resultSound.muted = true;
  resultSoundReady = resultSound.play().then(() => {
    resultSound.pause();
    resultSound.currentTime = 0;
    resultSound.muted = false;
  }).catch((error) => {
    resultSound.muted = false;
    reportAudioError("結果音", error);
  });
}

function playSound(sound, name) {
  sound.pause();
  sound.currentTime = 0;
  sound.play().catch((error) => reportAudioError(name, error));
}

function enableAudio(event) {
  if (!bgmUserPaused && !bgmButton.contains(event.target)) startBackgroundMusic();
  prepareResultSound();
}

document.addEventListener("pointerdown", enableAudio);
document.addEventListener("keydown", enableAudio);
bgmButton.addEventListener("click", () => {
  if (!backgroundMusic.paused || bgmStarting) {
    bgmUserPaused = true;
    bgmRequest += 1;
    bgmStarting = false;
    backgroundMusic.pause();
  } else {
    bgmUserPaused = false;
    startBackgroundMusic();
  }
});
function updateBgmButton() {
  bgmButton.textContent = backgroundMusic.paused ? "♪BGMを再生" : "♪BGMを停止";
}
backgroundMusic.addEventListener("play", updateBgmButton);
backgroundMusic.addEventListener("pause", updateBgmButton);
updateBgmButton();
[["BGM", backgroundMusic], ["ボタン音", buttonSound], ["結果音", resultSound]].forEach(([name, sound]) => {
  sound.addEventListener("error", () => reportAudioError(name, sound.error));
  sound.addEventListener("playing", () => {
    if (!sound.muted && audioStatus.dataset.failed === name) {
      audioStatus.textContent = "";
      delete audioStatus.dataset.failed;
    }
  });
  if (sound.error) reportAudioError(name, sound.error);
});

function updateSectors() {
  const arranged = [];
  prizes.forEach((prize, index) => {
    const pieces = prize.weight < 15 ? 1 : prize.weight < 25 ? 2 : 3;
    for (let part = 0; part < pieces; part += 1) {
      arranged.push({
        prize,
        weight: prize.weight / pieces,
        position: (part + (index + 0.5) / prizes.length) / pieces
      });
    }
  });
  arranged.sort((a, b) => a.position - b.position);
  sectors = arranged;
  canvas.setAttribute("aria-label", `${prizes.length}つの景品があるルーレット`);
}

function drawWheel() {
  const center = canvas.width / 2;
  const radius = center - 4;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(center, center);
  context.rotate(angle);
  let start = -Math.PI / 2;
  sectors.forEach(({ prize, weight }) => {
    const slice = fullCircle * weight / totalWeight;
    const middle = start + slice / 2;
    const isFirstPrize = prize === prizes[0];
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, start, start + slice);
    context.closePath();
    if (isFirstPrize) {
      const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
      gradient.addColorStop(0, "#ff8193");
      gradient.addColorStop(0.65, "#e92e4e");
      gradient.addColorStop(1, "#ff6d42");
      context.fillStyle = gradient;
    } else {
      context.fillStyle = prize.color;
    }
    context.fill();
    if (isFirstPrize) {
      context.save();
      context.clip();
      context.strokeStyle = "#ffd34e";
      context.lineWidth = 12;
      context.stroke();
      context.restore();
    } else {
      context.strokeStyle = "#fffdf4";
      context.lineWidth = 5;
      context.stroke();
    }
    context.save();
    context.rotate(middle);
    context.translate(radius * 0.69, 0);
    if (Math.cos(middle) < 0) context.rotate(Math.PI);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = isFirstPrize ? "#fff6ae" : "#fff";
    const fontSize = Math.max(1, Math.min(31, Math.floor(radius * 0.69 * slice * 0.75)));
    context.font = `900 ${fontSize}px "Meiryo", sans-serif`;
    context.shadowColor = isFirstPrize ? "#8c1838" : "#715e5e66";
    context.shadowBlur = isFirstPrize ? 5 : 3;
    context.fillText(prize.name, 0, 0, radius * (isFirstPrize ? 0.42 : 0.52));
    context.restore();
    if (isFirstPrize) {
      context.save();
      context.clip();
      context.rotate(middle);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#ffe66e";
      context.shadowColor = "#a42636";
      context.shadowBlur = 4;
      [0.3, 0.94].forEach((distance) => {
        const starSize = Math.min(26, Math.floor(radius * distance * slice * 0.65));
        if (starSize >= 6) {
          context.font = `900 ${starSize}px sans-serif`;
          context.fillText("★", radius * distance, 0);
        }
      });
      context.restore();
    }
    start += slice;
  });
  context.restore();
}

function currentPrize() {
  const position = ((-angle % fullCircle) + fullCircle) % fullCircle;
  let boundary = 0;
  const sector = sectors.find(({ weight }) => {
    boundary += fullCircle * weight / totalWeight;
    return position < boundary;
  }) || sectors[sectors.length - 1];
  return sector.prize;
}

function animate(time) {
  if (state === "spinning") {
    if (previousTime !== null) angle += (time - previousTime) * spinSpeed;
    previousTime = time;
  } else if (state === "stopping") {
    const progress = Math.min((time - stopStart) / stopDuration, 1);
    angle = stopAngle + stopDistance * (1 - Math.pow(1 - progress, 2));
    if (progress === 1) {
      state = "result";
      drawWheel();
      showResult();
      return;
    }
  } else {
    return;
  }
  drawWheel();
  requestAnimationFrame(animate);
}

function showResult() {
  characterImage.classList.remove("effort", "stopping");
  speechBubble.textContent = "Congratulations!";
  const prize = currentPrize();
  const rank = prizes.indexOf(prize);
  const ordinals = ["first", "second", "third", "fourth", "fifth", "sixth"];
  const defaultName = /^([1-9]\d*)等賞$/.exec(prize.name);
  let englishName = prize.name;
  if (defaultName) {
    const number = Number(defaultName[1]);
    const suffix = number % 100 >= 11 && number % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[number % 10] || "th");
    englishName = `${ordinals[number - 1] || `${number}${suffix}`} prize`;
  }
  const rankText = String(rank + 1).replace(/\d/g, (digit) => "０１２３４５６７８９"[Number(digit)]);
  document.getElementById("resultRank").textContent = `☆★☆${rankText}等賞☆★☆`;
  document.getElementById("englishMessage").textContent = `I got ${englishName}!`;
  document.getElementById("japaneseMessage").textContent = `（私は${prize.name}をもらいました）`;
  resultOverlay.classList.remove("hidden");
  if (resultSoundReady) {
    resultSoundReady.then(() => playSound(resultSound, "結果音"));
  } else {
    playSound(resultSound, "結果音");
  }
  fitResultMessage();
  document.getElementById("receiveButton").focus();
}

function fitResultMessage() {
  const message = document.getElementById("englishMessage");
  message.style.fontSize = "";
  let size = parseFloat(getComputedStyle(message).fontSize);
  while (message.scrollWidth > message.clientWidth && size > 1) {
    size -= 1;
    message.style.fontSize = `${size}px`;
  }
}

window.addEventListener("resize", () => {
  if (!resultOverlay.classList.contains("hidden")) fitResultMessage();
});

startButton.addEventListener("click", () => {
  if (state !== "ready") return;
  playSound(buttonSound, "ボタン音");
  state = "spinning";
  previousTime = null;
  startButton.disabled = true;
  stopButton.disabled = false;
  settingsButton.disabled = true;
  document.querySelectorAll('input[name="character"]').forEach((input) => { input.disabled = true; });
  characterImage.classList.add("effort", "spinning");
  speechBubble.textContent = "Here we go!";
  instruction.textContent = "好きなタイミングで STOP を押してね！";
  requestAnimationFrame(animate);
});

stopButton.addEventListener("click", () => {
  if (state !== "spinning") return;
  playSound(buttonSound, "ボタン音");
  state = "stopping";
  stopButton.disabled = true;
  stopStart = performance.now();
  stopAngle = angle;
  stopDistance = fullCircle * (2 + Math.random());
  stopDuration = 2 * stopDistance / spinSpeed;
  characterImage.classList.replace("spinning", "stopping");
  speechBubble.textContent = "One, two... stop!";
  instruction.textContent = "もうすぐ止まるよ！";
});

document.getElementById("receiveButton").addEventListener("click", () => {
  resultOverlay.classList.add("hidden");
  angle = 0;
  state = "ready";
  drawWheel();
  startButton.disabled = false;
  settingsButton.disabled = false;
  document.querySelectorAll('input[name="character"]').forEach((input) => { input.disabled = false; });
  speechBubble.textContent = "Ready? Let's go!";
  instruction.textContent = "START を押して、ルーレットをまわそう！";
  startButton.focus();
});

document.querySelectorAll('input[name="character"]').forEach((input) => {
  input.addEventListener("change", () => {
    const isGirl = input.value === "girl";
    characterImage.classList.toggle("girl", isGirl);
    characterImage.setAttribute("aria-label", `ルーレットを回すお手伝いの${isGirl ? "女の子" : "男の子"}`);
  });
});

const prizeEditor = document.getElementById("prizeEditor");

function validPrizeSettings(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  let total = 0;
  for (const item of items) {
    if (!item || typeof item.name !== "string" || !item.name.trim() || item.name.length > 30 ||
        typeof item.weight !== "number" || !Number.isFinite(item.weight) ||
        item.weight < 0.01 || item.weight > 100) return false;
    const hundredths = item.weight * 100;
    if (Math.abs(hundredths - Math.round(hundredths)) > 1e-8) return false;
    total += Math.round(hundredths);
  }
  return total === 10000;
}

function applyPrizeSettings(items) {
  prizes.splice(0, prizes.length, ...items.map((item, index) => ({
    name: item.name.trim(),
    weight: item.weight,
    color: prizeColors[index % prizeColors.length]
  })));
  updateSectors();
}

function updatePrizeEditor() {
  const rows = [...prizeEditor.querySelectorAll(".prize-row")];
  let total = 0;
  rows.forEach((row, index) => {
    row.querySelector(".prize-rank").textContent = `${index + 1}等`;
    row.querySelector(".prize-name").setAttribute("aria-label", `${index + 1}等の景品名`);
    row.querySelector(".prize-weight").setAttribute("aria-label", `${index + 1}等の当選確率`);
    const removeButton = row.querySelector(".remove-prize-button");
    removeButton.setAttribute("aria-label", `${index + 1}等を削除`);
    removeButton.disabled = rows.length === 1;
    const value = Number(row.querySelector(".prize-weight").value);
    if (Number.isFinite(value)) total += value;
  });
  document.getElementById("probabilityTotal").textContent = `合計 ${Math.round(total * 100) / 100}%`;
}

function addPrizeRow(name, weight) {
  const row = document.createElement("div");
  row.className = "prize-row";
  const rank = document.createElement("span");
  rank.className = "prize-rank";
  const nameInput = document.createElement("input");
  nameInput.className = "prize-name";
  nameInput.value = name;
  nameInput.required = true;
  nameInput.maxLength = 30;
  const weightLabel = document.createElement("div");
  weightLabel.className = "probability-field";
  const weightInput = document.createElement("input");
  weightInput.className = "prize-weight";
  weightInput.type = "number";
  weightInput.min = "0.01";
  weightInput.max = "100";
  weightInput.step = "0.01";
  weightInput.required = true;
  weightInput.value = weight;
  const percent = document.createElement("span");
  percent.textContent = "%";
  weightLabel.append(weightInput, percent);
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "remove-prize-button";
  removeButton.textContent = "削除";
  removeButton.addEventListener("click", () => {
    row.remove();
    settingsError.textContent = "";
    updatePrizeEditor();
  });
  row.append(rank, nameInput, weightLabel, removeButton);
  prizeEditor.append(row);
  updatePrizeEditor();
  return nameInput;
}

function openSettings() {
  prizeEditor.replaceChildren();
  prizes.forEach((prize) => addPrizeRow(prize.name, String(prize.weight)));
  settingsError.textContent = "";
  settingsModal.classList.remove("hidden");
  prizeEditor.querySelector("input").focus();
}

settingsButton.addEventListener("click", openSettings);
document.getElementById("addPrize").addEventListener("click", () => {
  const rank = prizeEditor.querySelectorAll(".prize-row").length + 1;
  settingsError.textContent = "";
  addPrizeRow(`${rank}等賞`, "").focus();
});
prizeEditor.addEventListener("input", () => {
  settingsError.textContent = "";
  updatePrizeEditor();
});
document.getElementById("closeSettings").addEventListener("click", () => {
  settingsModal.classList.add("hidden");
  settingsButton.focus();
});
settingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const items = [...prizeEditor.querySelectorAll(".prize-row")].map((row) => ({
    name: row.querySelector(".prize-name").value.trim(),
    weight: Number(row.querySelector(".prize-weight").value)
  }));
  if (!validPrizeSettings(items)) {
    settingsError.textContent = "景品名を入力し、確率を0.01%以上、合計100%にしてください。";
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: 2, prizes: items }));
  } catch (error) {
    settingsError.textContent = "保存できませんでした。ブラウザの保存設定を確認してください。";
    console.error("景品名を保存できませんでした。", error);
    return;
  }
  applyPrizeSettings(items);
  drawWheel();
  settingsModal.classList.add("hidden");
  settingsButton.focus();
});

document.getElementById("fullscreenBtn").addEventListener("click", async () => {
  const standalone = navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  const unavailableMessage = standalone
    ? "ホーム画面から起動した場合、この環境では全画面ボタンを切り替えられません。切り替えるにはChromeで開いてください。"
    : "このブラウザーでは全画面表示を利用できません。\niPadでは、共有メニューから「ホーム画面に追加」し、ホーム画面のアイコンから開くと、ブラウザーの操作バーを非表示にできる場合があります。";
  if (!document.documentElement.requestFullscreen || !document.exitFullscreen) {
    alert(unavailableMessage);
    return;
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error("全画面表示を切り替えられませんでした。", error);
    alert(unavailableMessage);
  }
});
document.addEventListener("fullscreenchange", () => {
  document.getElementById("fullscreenBtn").textContent = document.fullscreenElement ? "⛶ 全画面を終了" : "⛶ 全画面";
});

try {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) {
    const data = JSON.parse(saved);
    let items;
    if (Array.isArray(data) && data.length === prizes.length) {
      items = data.map((name, index) => ({ name, weight: prizes[index].weight }));
    } else if (data && data.version === 2) {
      items = data.prizes;
    }
    if (!validPrizeSettings(items)) throw new Error("保存された景品設定の形式が正しくありません。");
    applyPrizeSettings(items);
  }
} catch (error) {
  console.error("保存された景品名を読み込めませんでした。", error);
  alert("保存された景品名を読み込めませんでした。初期の景品名を表示します。");
}
updateSectors();
drawWheel();
