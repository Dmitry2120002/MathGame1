let score = 0;
let currentAnswer = 0;
let timeLeft = 60;
let timerId = null;
let isGameOver = false;
let soundEnabled = true;
let audioCtx = null;

let currentPlayer = null;
let bestScore = 0;

const exampleEl = document.getElementById('example');
const answerEl = document.getElementById('answer');
const checkBtn = document.getElementById('checkBtn');
const messageEl = document.getElementById('message');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
const restartBtn = document.getElementById('restartBtn');

const menu = document.getElementById('menu');
const game = document.getElementById('game');
const startBtn = document.getElementById('startBtn');
const menuBtn = document.getElementById('menuBtn');

const settings = document.getElementById('settings');
const settingsBtn = document.getElementById('settingsBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');
const settingsBackBtn = document.getElementById('settingsBackBtn');

const loginScreen = document.getElementById('login');
const loginNameInput = document.getElementById('loginName');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError'); 
const logoutBtn = document.getElementById('logoutBtn');
const playerInfoEl = document.getElementById('playerInfo');

const menuDotsBtn  = document.getElementById('menuDotsBtn');
const dropdownMenu = document.getElementById('dropdownMenu');

const leaderboardScreen  = document.getElementById('leaderboard');
const leaderboardBtn     = document.getElementById('leaderboardBtn');
const leaderboardBackBtn = document.getElementById('leaderboardBackBtn');
const leaderboardList    = document.getElementById('leaderboardList');




        function playSound(isCorrect) {
            if (!soundEnabled) return;
            if (!audioCtx) {
                audioCtx = new
                (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended'){
                audioCtx.resume();
            }
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            if (isCorrect) {
                osc.type = 'sine';
                osc.frequency.value = 800;
            }
            else {
                osc.type = 'square';
                osc.frequency.value = 200;
            }
            const now = audioCtx.currentTime;
            gain.gain.setValueAtTime(0.05,now);
            gain.gain.exponentialRampToValueAtTime(0.001,now+0.25);
            osc.start(now);
            osc.stop(now+0.25);
        }

async function login() {
    const name = loginNameInput.value.trim();

    if (!name) {
        loginError.textContent = 'Введи имя.';
        return;
    }

    loginError.textContent = '';
    loginBtn.disabled = true;
    loginBtn.textContent = 'Загрузка...';

    try {
        const playerRef = window.db.collection('players').doc(name);
        const snap = await playerRef.get();

        if (snap.exists) {
            bestScore = snap.data().best_score || 0;
        } else {
            await playerRef.set({ best_score: 0 });
            bestScore = 0;
        }

        currentPlayer = name;
        localStorage.setItem('lastPlayer', name);

        loginScreen.classList.add('hidden');
        menu.classList.remove('hidden');
        updatePlayerInfo();
    } catch (e) {
        console.error('Ошибка входа:', e);
        loginError.textContent = 'Ошибка подключения. Попробуй позже.';
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Войти';
    }
}
async function loadPlayerScore(name) {
    try {
        const playerRef = window.db.collection('players').doc(name);
        const snap = await playerRef.get();

        if (snap.exists) {
            bestScore = snap.data().best_score || 0;
        } else {
            await playerRef.set({ best_score: 0 });
            bestScore = 0;
        }

        currentPlayer = name;

        loginScreen.classList.add('hidden');
        menu.classList.remove('hidden');
        updatePlayerInfo();
    } catch (e) {
        console.error('Ошибка автовхода:', e);
        loginScreen.classList.remove('hidden');
        menu.classList.add('hidden');
        loginError.textContent = 'Не удалось загрузить профиль. Введи имя вручную.';
    }
}

function updatePlayerInfo() {
    playerInfoEl.textContent = currentPlayer
        ? `Игрок: ${currentPlayer} • Рекорд: ${bestScore}`
        : 'Привет!';
}

function logout() {
    clearInterval(timerId);
    timerId = null;

    dropdownMenu.classList.add('hidden');

    currentPlayer = null;
    bestScore = 0;
    loginNameInput.value = '';
    loginError.textContent = '';

    localStorage.removeItem('lastPlayer'); // важно!

    menu.classList.add('hidden');
    settings.classList.add('hidden');
    game.classList.add('hidden');
    loginScreen.classList.remove('hidden');

    answerEl.blur();
}

const HARD_MODE_SCORE = 5; // с какого счёта включается сложный режим

function generateExample() {
    let a, b, op, result;

    if (score >= HARD_MODE_SCORE) {
        // Сложный режим: 50% на +/-, 50% на ×/÷
        const ops = ['+', '-', '×', '÷'];
        op = ops[Math.floor(Math.random() * ops.length)];
    } else {
        // Простой режим: только + или -
        op = Math.random() < 0.5 ? '+' : '-';
    }

    if (op === '+' || op === '-') {
        a = Math.floor(Math.random() * 20) + 1;
        b = Math.floor(Math.random() * 20) + 1;

        if (op === '+') {
            result = a + b;
        } else {
            if (a < b) [a, b] = [b, a];
            result = a - b;
        }
    } else if (op === '×') {
        a = Math.floor(Math.random() * 9) + 2; // 2..10
        b = Math.floor(Math.random() * 9) + 2; // 2..10
        result = a * b;
    } else { // '÷'
        b = Math.floor(Math.random() * 9) + 2;      // делитель 2..10
        result = Math.floor(Math.random() * 9) + 2; // ответ 2..10
        a = b * result;                             // делимое (всегда целое)
    }

    exampleEl.textContent = `${a} ${op} ${b} = ?`;
    currentAnswer = result;

    answerEl.value = '';
    answerEl.defaultValue = '';
    if (!isGameOver) answerEl.focus();
}

                function checkAnswer() {
                    if (isGameOver) return;
                    if (answerEl.value === '') return;
                    const userAnswer = Number (answerEl.value);
                    if (userAnswer === currentAnswer) {
                        score++;
                        scoreEl.textContent = score;
                        messageEl.textContent = 'Верно!';
                        messageEl.style.color = 'green';
                        playSound(true);
                        generateExample();
                    }
                    else {
                        if (score > 0){
                        score--;
                        scoreEl.textContent = score;
                        messageEl.textContent = 'Неверно! -1 балл';
                    }   else {
                            messageEl.textContent = 'Неверно!';
                        }
                        messageEl.style.color = 'red';
                        playSound(false);
                    }
                }

    function startTimer(){
        timeLeft = 60;
        timerEl.textContent = 'Время: ' + timeLeft + 'сек';
        timerEl.classList.remove('timer-low');
        timerId = setInterval(()=>{
            timeLeft--;
            timerEl.textContent = 'Время: ' + timeLeft + 'сек';
            if (timeLeft <= 10) {
                timerEl.classList.add('timer-low');
            }
            if (timeLeft <= 0) {
                clearInterval (timerId);
                endGame();
            }            
        },1000);
    }

async function endGame() {
    isGameOver = true;
    answerEl.disabled = true;
    checkBtn.disabled = true;
    answerEl.blur();

    let resultText = 'Время вышло! Твой счёт: ' + score;

    if (currentPlayer && score > bestScore) {
        bestScore = score;
        updatePlayerInfo();
        resultText = `Новый рекорд! Счёт: ${score}`;

        try {
            const playerRef = window.db.collection('players').doc(currentPlayer);
            await playerRef.set({ best_score: bestScore }, { merge: true });
        } catch (e) {
            console.error('Ошибка сохранения рекорда:', e);
        }
    }

    messageEl.textContent = resultText;
    messageEl.style.color = '#2c3e50';
}

    function resetGame(){
        clearInterval(timerId);

        score = 0;
        scoreEl.textContent = score;

        isGameOver = false;
        answerEl.disabled = false;
        checkBtn.disabled = false;

        messageEl.textContent = '';
        messageEl.style.color = '';

    timerEl.classList.remove('timer-low');    
    startTimer();
    generateExample();
    }
    function startGame() {
        menu.classList.add('hidden');
        game.classList.remove('hidden');
        resetGame(); 
    }
    function goToMenu() {
        clearInterval(timerId);
        timerId=null;
        answerEl.blur();
        game.classList.add('hidden');
        menu.classList.remove('hidden');
    }
    function updateSoundButton() {
        soundToggleBtn.textContent = soundEnabled
        ? 'Звук: Вкл'
        : 'Звук: Выкл';
    }
    function openSettings() {
        dropdownMenu.classList.add('hidden');
        menu.classList.add('hidden');
        settings.classList.remove('hidden');
        updateSoundButton();
    }
    function closeSettings() {
        settings.classList.add('hidden');
        menu.classList.remove('hidden');
    }
    function openLeaderboard() {
    dropdownMenu.classList.add('hidden');
    menu.classList.add('hidden');
    leaderboardScreen.classList.remove('hidden');
    loadLeaderboard();
}

    function closeLeaderboard() {
    leaderboardScreen.classList.add('hidden');
    menu.classList.remove('hidden');
}
    function toggleSound() {
        soundEnabled = !soundEnabled;
        updateSoundButton();
        if (soundEnabled) playSound(true);
    }

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function loadLeaderboard() {
    if (!leaderboardList) return;
    leaderboardList.innerHTML = '<li class="empty">Загрузка...</li>';

    try {
        const snap = await window.db
            .collection('players')
            .orderBy('best_score', 'desc')
            .limit(5)
            .get();

        const players = [];
        snap.forEach(doc => {
            const d = doc.data();
            players.push({ name: doc.id, score: d.best_score || 0 });
        });

        if (players.length === 0) {
            leaderboardList.innerHTML = '<li class="empty">Пока никого нет</li>';
            return;
        }

        leaderboardList.innerHTML = players.map(p => {
            const cls = p.name === currentPlayer ? 'current' : '';
            return `<li class="${cls}">
                <span class="lb-name">${escapeHtml(p.name)}</span>
                <span class="lb-score">${p.score}</span>
            </li>`;
        }).join('');
    } catch (e) {
        console.error('Ошибка загрузки таблицы лидеров:', e);
        leaderboardList.innerHTML = '<li class="empty">Не удалось загрузить</li>';
    }
}




    loginBtn.addEventListener('click',login);

    loginNameInput.addEventListener('keydown',(e)=> {
        if (e.key === 'Enter') login();
    });

    checkBtn.addEventListener('click',checkAnswer);

    answerEl.addEventListener('keydown',
        (event)=> {
        if (event.key ==='Enter') {
            event.preventDefault();
            if (event.isComposing) return;
            setTimeout(checkAnswer, 0);
        }
         });

    answerEl.addEventListener('input',()=>{ 
        messageEl.textContent = '';});
    restartBtn.addEventListener('click',resetGame);
    startBtn.addEventListener('click',startGame);
    menuBtn.addEventListener('click',goToMenu);
    settingsBtn.addEventListener('click',openSettings);
    settingsBackBtn.addEventListener('click',closeSettings);
    soundToggleBtn.addEventListener('click',toggleSound);
    logoutBtn.addEventListener('click',logout);

    menuDotsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownMenu.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
    if (
        !dropdownMenu.classList.contains('hidden') &&
        !dropdownMenu.contains(e.target) &&
        e.target !== menuDotsBtn
    ) {
        dropdownMenu.classList.add('hidden');
    }
});
    leaderboardBtn.addEventListener('click', openLeaderboard);
    leaderboardBackBtn.addEventListener('click', closeLeaderboard);

    updateSoundButton();

    const savedPlayer = localStorage.getItem('lastPlayer');
if (savedPlayer) {
    loadPlayerScore(savedPlayer);
} else {
    loginScreen.classList.remove('hidden');
    menu.classList.add('hidden');
}