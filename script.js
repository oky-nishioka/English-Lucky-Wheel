"use strict";

// 区画の割合（合計100）は、ルーレットの面積と当選確率の両方に使います。
const prizes = [
  { name: "1等賞", weight: 4, color: "#f77d79" },
  { name: "2等賞", weight: 8, color: "#ffbd69" },
  { name: "3等賞", weight: 12, color: "#ffe38a" },
  { name: "4等賞", weight: 18, color: "#8ed7b5" },
  { name: "5等賞", weight: 24, color: "#86c9ed" },
  { name: "6等賞", weight: 34, color: "#c5a5e5" }
];
const piecesPerPrize = [1, 1, 2, 2, 3, 3];
const wheelOrder = [5, 2, 4, 0, 3, 5, 4, 1, 2, 5, 3, 4];
const sectors = wheelOrder.map((index) => ({
  prize: prizes[index],
  weight: prizes[index].weight / piecesPerPrize[index]
}));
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
const fullCircle = Math.PI * 2;
const totalWeight = prizes.reduce((sum, prize) => sum + prize.weight, 0);
let angle = 0;
let state = "ready";
let previousTime = null;
let stopStart = 0;
let stopAngle = 0;
let stopDistance = 0;
const spinSpeed = 0.008;
let stopDuration = 0;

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
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, start, start + slice);
    context.closePath();
    context.fillStyle = prize.color;
    context.fill();
    context.strokeStyle = "#fffdf4";
    context.lineWidth = 5;
    context.stroke();
    context.save();
    context.rotate(middle);
    context.translate(radius * 0.69, 0);
    if (Math.cos(middle) < 0) context.rotate(Math.PI);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#fff";
    context.font = `900 ${weight <= 4 ? 25 : 31}px "Meiryo", sans-serif`;
    context.shadowColor = "#715e5e66";
    context.shadowBlur = 3;
    context.fillText(prize.name, 0, 0, radius * 0.52);
    context.restore();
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
  const defaultRank = ordinals.findIndex((_, index) => prize.name === `${index + 1}等賞`);
  const englishName = defaultRank === -1 ? prize.name : `${ordinals[defaultRank]} prize`;
  document.getElementById("resultRank").textContent = `☆★☆${"１２３４５６"[rank]}等賞☆★☆`;
  document.getElementById("englishMessage").textContent = `I got ${englishName}!`;
  document.getElementById("japaneseMessage").textContent = `（私は${prize.name}をもらいました）`;
  resultOverlay.classList.remove("hidden");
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

function openSettings() {
  const editor = document.getElementById("prizeEditor");
  editor.replaceChildren();
  prizes.forEach((prize, index) => {
    const row = document.createElement("label");
    row.className = "prize-row";
    const label = document.createElement("span");
    label.textContent = `${index + 1}等の名前`;
    const input = document.createElement("input");
    input.name = `prize${index}`;
    input.value = prize.name;
    input.required = true;
    input.maxLength = 30;
    const weight = document.createElement("output");
    weight.textContent = `${prize.weight / totalWeight * 100}%`;
    row.append(label, input, weight);
    editor.append(row);
  });
  settingsError.textContent = "";
  settingsModal.classList.remove("hidden");
  editor.querySelector("input").focus();
}

settingsButton.addEventListener("click", openSettings);
document.getElementById("closeSettings").addEventListener("click", () => {
  settingsModal.classList.add("hidden");
  settingsButton.focus();
});
settingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const names = prizes.map((_, index) => settingsForm.elements[`prize${index}`].value.trim());
  if (names.some((name) => !name)) {
    settingsError.textContent = "すべての景品名を入力してください。";
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(names));
  } catch (error) {
    settingsError.textContent = "保存できませんでした。ブラウザの保存設定を確認してください。";
    console.error("景品名を保存できませんでした。", error);
    return;
  }
  prizes.forEach((prize, index) => { prize.name = names[index]; });
  drawWheel();
  settingsModal.classList.add("hidden");
  settingsButton.focus();
});

document.getElementById("fullscreenBtn").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error("全画面表示を切り替えられませんでした。", error);
    alert("全画面表示を切り替えられませんでした。");
  }
});
document.addEventListener("fullscreenchange", () => {
  document.getElementById("fullscreenBtn").textContent = document.fullscreenElement ? "⛶ 全画面を終了" : "⛶ 全画面";
});

try {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) {
    const names = JSON.parse(saved);
    if (!Array.isArray(names) || names.length !== prizes.length || names.some((name) => typeof name !== "string" || !name.trim() || name.length > 30)) {
      throw new Error("保存された景品名の形式が正しくありません。");
    }
    prizes.forEach((prize, index) => { prize.name = names[index].trim(); });
  }
} catch (error) {
  console.error("保存された景品名を読み込めませんでした。", error);
  alert("保存された景品名を読み込めませんでした。初期の景品名を表示します。");
}
drawWheel();
