const holes = [...document.querySelectorAll('.hole')];
const scoreElement = document.querySelector('#score');
const scoreCard = document.querySelector('#score-card');
const timeElement = document.querySelector('#time');
const timerCard = document.querySelector('.timer-card');
const hint = document.querySelector('#hint');
const gameOver = document.querySelector('#game-over');
const finalScore = document.querySelector('#final-score');
const playAgain = document.querySelector('#play-again');
const leaderboardList = document.querySelector('#leaderboard-list');
const comboBanner = document.querySelector('#combo-banner');
const setup = document.querySelector('#setup');
const startGameButton = document.querySelector('#start-game');
const roundsElement = document.querySelector('#rounds');
const roundTimeElement = document.querySelector('#round-time');
const roundElement = document.querySelector('#round');
const roundTotalElement = document.querySelector('#round-total');
const roundTransition = document.querySelector('#round-transition');
const transitionMessage = document.querySelector('#transition-message');
const transitionCountdown = document.querySelector('#transition-countdown');
let savedScores = JSON.parse(localStorage.getItem('whack-a-mole-scores') || '[]');
let activeHole = null;
const specialHoles = new Set();
let score = 0;
let combo = 0;
let timeLeft = 30;
let gameActive = false;
let frogTimer;
let frogHideTimer;
let countdownTimer;
let specialTimer;
let transitionTimer;
let currentRound = 1;
let totalRounds = 3;
let roundDuration = 30;
let difficulty = 'easy';
const difficultySettings = { easy: { frog: 1200, special: 6500 }, normal: { frog: 900, special: 5000 }, hard: { frog: 650, special: 3500 } };

function renderLeaderboard() {
  leaderboardList.innerHTML = savedScores
    .sort((a, b) => b - a)
    .slice(0, 5)
    .map((savedScore) => `<li>${savedScore} point${savedScore === 1 ? '' : 's'}</li>`)
    .join('');
}

holes.forEach((hole) => {
  hole.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (!gameActive) return;

    if (specialHoles.has(hole)) {
      score += 5;
      combo += 1;
      specialHoles.delete(hole);
      hole.classList.remove('special');
      scoreElement.textContent = score;
      scoreCard.setAttribute('aria-label', `Score: ${score}`);
      checkCombo();
      return;
    }

    if (activeHole !== hole) {
      combo = 0;
      return;
    }

    score += 1;
    combo += 1;
    scoreElement.textContent = score;
    scoreCard.setAttribute('aria-label', `Score: ${score}`);
    hole.classList.remove('active');
    activeHole = null;
    checkCombo();
  });
});

function checkCombo() {
  if (combo < 3) return;
  score += 1;
  combo = 0;
  scoreElement.textContent = score;
  scoreCard.setAttribute('aria-label', `Score: ${score}`);
  hint.textContent = 'COMBO!!!! +1 bonus point';
  comboBanner.hidden = false;
  window.setTimeout(() => { comboBanner.hidden = true; }, 1200);
  window.setTimeout(() => {
    if (gameActive) hint.textContent = 'Keep going!';
  }, 900);
}

function showRandomFrog() {
  if (!gameActive) return;
  if (specialHoles.size > 0) return;
  window.clearTimeout(frogHideTimer);
  if (activeHole) activeHole.classList.remove('active');

  activeHole = holes[Math.floor(Math.random() * holes.length)];
  activeHole.classList.add('active');

  frogHideTimer = window.setTimeout(() => {
    activeHole?.classList.remove('active');
    activeHole = null;
  }, 700);
}

function showSpecialCharacters() {
  if (!gameActive) return;

  window.clearTimeout(frogHideTimer);
  if (activeHole) {
    activeHole.classList.remove('active');
    activeHole = null;
  }
  specialHoles.forEach((hole) => hole.classList.remove('special'));
  specialHoles.clear();
  const specialHole = holes[Math.floor(Math.random() * holes.length)];
  specialHoles.add(specialHole);
  specialHole.classList.add('special');

  window.setTimeout(() => {
    specialHoles.forEach((hole) => hole.classList.remove('special'));
    specialHoles.clear();
  }, 700);
}

function startGame() {
  score = 0;
  combo = 0;
  timeLeft = Number(roundTimeElement.value);
  currentRound = 1;
  totalRounds = Number(roundsElement.value);
  roundDuration = Number(roundTimeElement.value);
  difficulty = document.querySelector('input[name="difficulty"]:checked').value;
  gameActive = true;
  scoreElement.textContent = score;
  scoreCard.setAttribute('aria-label', 'Score: 0');
  timeElement.textContent = timeLeft;
  roundElement.textContent = currentRound;
  roundTotalElement.textContent = `/${totalRounds}`;
  timerCard.setAttribute('aria-label', 'Time remaining: 30 seconds');
  hint.textContent = 'The moles will appear here when the game starts.';
  comboBanner.hidden = true;
  roundTransition.hidden = true;
  gameOver.hidden = true;
  activeHole?.classList.remove('active');
  activeHole = null;
  specialHoles.forEach((hole) => hole.classList.remove('special'));
  specialHoles.clear();
  setup.hidden = true;
  frogTimer = window.setInterval(showRandomFrog, difficultySettings[difficulty].frog);
  specialTimer = window.setInterval(showSpecialCharacters, difficultySettings[difficulty].special);
  countdownTimer = window.setInterval(() => {
  if (!gameActive) return;
  timeLeft -= 1;
  timeElement.textContent = timeLeft;
  timerCard.setAttribute('aria-label', `Time remaining: ${timeLeft} seconds`);

  if (timeLeft === 0) {
    if (currentRound < totalRounds) {
      gameActive = false;
      window.clearInterval(transitionTimer);
      currentRound += 1;
      roundElement.textContent = currentRound;
      hint.textContent = `Round ${currentRound - 1} finished!`;
      transitionMessage.textContent = `Round ${currentRound - 1} finished!`;
      transitionCountdown.textContent = '3';
      roundTransition.hidden = false;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(`Round ${currentRound - 1} finished`));
      }
      let countdown = 3;
      transitionTimer = window.setInterval(() => {
        countdown -= 1;
        transitionCountdown.textContent = countdown;
        if (countdown === 0) {
          window.clearInterval(transitionTimer);
          timeLeft = roundDuration;
          timeElement.textContent = timeLeft;
          timerCard.setAttribute('aria-label', `Time remaining: ${timeLeft} seconds`);
          hint.textContent = `Round ${currentRound} — keep going!`;
          roundTransition.hidden = true;
          gameActive = true;
        }
      }, 1000);
      return;
    }
    gameActive = false;
    window.clearInterval(frogTimer);
    window.clearInterval(countdownTimer);
    window.clearInterval(specialTimer);
    activeHole?.classList.remove('active');
    activeHole = null;
    hint.textContent = `Time’s up! Final score: ${score}`;
    finalScore.textContent = score;
    savedScores.push(score);
    savedScores.sort((a, b) => b - a);
    localStorage.setItem('whack-a-mole-scores', JSON.stringify(savedScores));
    renderLeaderboard();
    gameOver.hidden = false;
  }
  }, 1000);
}

startGameButton.addEventListener('click', startGame);
playAgain.addEventListener('click', () => { gameOver.hidden = true; setup.hidden = false; });
renderLeaderboard();
