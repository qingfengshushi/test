const boardElement = document.querySelector("#board");
const scoreElement = document.querySelector("#score");
const bestScoreElement = document.querySelector("#bestScore");
const timeLeftElement = document.querySelector("#timeLeft");
const comboElement = document.querySelector("#combo");
const messageElement = document.querySelector("#message");
const gameOverElement = document.querySelector("#gameOver");
const finalScoreElement = document.querySelector("#finalScore");
const restartButton = document.querySelector("#restartButton");
const pauseButton = document.querySelector("#pauseButton");
const soundButton = document.querySelector("#soundButton");
const playAgainButton = document.querySelector("#playAgain");

const SIZE = 5;
const ROUND_SECONDS = 60;
const MAX_START_VALUE = 4;
const BEST_SCORE_KEY = "timed-merge-best-score";

let board = [];
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
let timeLeft = ROUND_SECONDS;
let selectedIndex = null;
let combo = 1;
let isPaused = false;
let isGameOver = false;
let soundEnabled = true;
let timerId = null;
let freshIndex = null;
let mergedIndex = null;
let audioContext = null;

function randomTileValue() {
  return Math.floor(Math.random() * MAX_START_VALUE) + 1;
}

function startGame() {
  board = Array.from({ length: SIZE * SIZE }, randomTileValue);
  score = 0;
  timeLeft = ROUND_SECONDS;
  selectedIndex = null;
  combo = 1;
  isPaused = false;
  isGameOver = false;
  freshIndex = null;
  mergedIndex = null;

  gameOverElement.hidden = true;
  pauseButton.textContent = "暂停";
  pauseButton.disabled = false;
  startTimer();
  render();
  setMessage("选择一个方块，再选择相邻且相同的方块进行合并。");
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (isPaused || isGameOver) {
      return;
    }

    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      endGame();
    }
    renderStats();
  }, 1000);
}

function render() {
  renderStats();
  boardElement.innerHTML = "";

  board.forEach((value, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = `tile v${Math.min(value, 8)}`;
    tile.textContent = value;
    tile.setAttribute("role", "gridcell");
    tile.setAttribute("aria-label", `第 ${index + 1} 格，等级 ${value}`);
    tile.disabled = isPaused || isGameOver;

    if (index === selectedIndex) {
      tile.classList.add("selected");
    }
    if (index === freshIndex) {
      tile.classList.add("new");
    }
    if (index === mergedIndex) {
      tile.classList.add("merged");
    }

    tile.addEventListener("click", () => handleTileClick(index));
    boardElement.appendChild(tile);
  });
}

function renderStats() {
  scoreElement.textContent = score;
  bestScoreElement.textContent = bestScore;
  timeLeftElement.textContent = timeLeft;
  comboElement.textContent = `x${combo}`;
}

function handleTileClick(index) {
  if (isPaused || isGameOver) {
    return;
  }

  if (selectedIndex === null) {
    selectedIndex = index;
    setMessage("再选择一个相邻且相同的方块。");
    render();
    return;
  }

  if (selectedIndex === index) {
    selectedIndex = null;
    setMessage("已取消选择。");
    render();
    return;
  }

  if (canMerge(selectedIndex, index)) {
    mergeTiles(selectedIndex, index);
    return;
  }

  selectedIndex = index;
  combo = 1;
  setMessage("这两个方块不能合并，已改选当前方块。");
  render();
}

function canMerge(first, second) {
  return board[first] === board[second] && areAdjacent(first, second);
}

function areAdjacent(first, second) {
  const firstRow = Math.floor(first / SIZE);
  const firstCol = first % SIZE;
  const secondRow = Math.floor(second / SIZE);
  const secondCol = second % SIZE;
  const distance = Math.abs(firstRow - secondRow) + Math.abs(firstCol - secondCol);
  return distance === 1;
}

function mergeTiles(fromIndex, toIndex) {
  const newValue = board[toIndex] + 1;
  const earned = newValue * 10 * combo;

  board[toIndex] = newValue;
  board[fromIndex] = randomTileValue();
  score += earned;
  bestScore = Math.max(bestScore, score);
  localStorage.setItem(BEST_SCORE_KEY, String(bestScore));

  selectedIndex = null;
  freshIndex = fromIndex;
  mergedIndex = toIndex;
  setMessage(`合并成功 +${earned}`);
  playTone(360 + newValue * 45, 0.08);

  combo += 1;
  render();

  window.setTimeout(() => {
    freshIndex = null;
    mergedIndex = null;
    render();
  }, 240);
}

function setMessage(text) {
  messageElement.textContent = text;
}

function togglePause() {
  if (isGameOver) {
    return;
  }

  isPaused = !isPaused;
  selectedIndex = null;
  pauseButton.textContent = isPaused ? "继续" : "暂停";
  setMessage(isPaused ? "游戏已暂停。" : "继续合并方块。");
  render();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "音效开" : "音效关";
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
}

function endGame() {
  isGameOver = true;
  selectedIndex = null;
  pauseButton.disabled = true;
  finalScoreElement.textContent = score;
  gameOverElement.hidden = false;
  setMessage("时间到，本局已经结束。");
  playTone(180, 0.16);
  render();
}

function playTone(frequency, duration) {
  if (!soundEnabled) {
    return;
  }

  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.045, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

restartButton.addEventListener("click", startGame);
playAgainButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", togglePause);
soundButton.addEventListener("click", toggleSound);

startGame();
