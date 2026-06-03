/**
 * Tic Tac Toe Logic
 */

const STATE = {
    board: Array(9).fill(''),
    currentPlayer: 'X',
    isGameOver: false,
    mode: 'pvp',
    scores: { X: 0, O: 0 },
    winningCombos: [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
        [0, 4, 8], [2, 4, 6]             // Diags
    ]
};

// Simple web audio for clicks
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, duration) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    
    // Load theme setting
    const savedSettings = localStorage.getItem('c4_settings');
    if (savedSettings) {
        document.documentElement.setAttribute('data-theme', JSON.parse(savedSettings).theme);
    }

    document.querySelectorAll('.ttt-cell').forEach(cell => {
        cell.addEventListener('click', handleCellClick);
    });

    document.getElementById('restartBtn').addEventListener('click', resetBoard);
    document.getElementById('modeSelect').addEventListener('change', (e) => {
        STATE.mode = e.target.value;
        document.querySelector('.p2-card .player-name').textContent = STATE.mode === 'pvp' ? 'Player O' : 'Computer';
        resetScores();
        resetBoard();
    });
});

function handleCellClick(e) {
    const cell = e.target;
    const index = parseInt(cell.dataset.index);

    if (STATE.board[index] !== '' || STATE.isGameOver) return;

    makeMove(index, STATE.currentPlayer);

    if (checkWin(STATE.board, STATE.currentPlayer)) {
        handleWin(STATE.currentPlayer);
        return;
    }

    if (checkDraw(STATE.board)) {
        handleDraw();
        return;
    }

    switchTurn();

    if (STATE.mode === 'pva' && STATE.currentPlayer === 'O' && !STATE.isGameOver) {
        setTimeout(makeComputerMove, 400);
    }
}

function makeMove(index, player) {
    STATE.board[index] = player;
    const cell = document.querySelector(`.ttt-cell[data-index="${index}"]`);
    cell.textContent = player;
    cell.classList.add(player === 'X' ? 'x-mark' : 'o-mark');
    playSound(player === 'X' ? 400 : 500, 0.1);
}

function switchTurn() {
    STATE.currentPlayer = STATE.currentPlayer === 'X' ? 'O' : 'X';
    if (STATE.currentPlayer === 'X') {
        document.querySelector('.p1-card').classList.add('active-turn');
        document.querySelector('.p2-card').classList.remove('active-turn');
    } else {
        document.querySelector('.p2-card').classList.add('active-turn');
        document.querySelector('.p1-card').classList.remove('active-turn');
    }
}

function checkWin(board, player) {
    return STATE.winningCombos.find(combo => {
        return combo.every(index => board[index] === player);
    });
}

function checkDraw(board) {
    return board.every(cell => cell !== '');
}

function handleWin(player) {
    STATE.isGameOver = true;
    STATE.scores[player]++;
    document.getElementById(`score${player}`).textContent = STATE.scores[player];
    
    const winCombo = checkWin(STATE.board, player);
    winCombo.forEach(index => {
        document.querySelector(`.ttt-cell[data-index="${index}"]`).classList.add('winning-cell');
    });

    playSound(600, 0.3);
    setTimeout(() => playSound(800, 0.5), 100);

    const winnerName = player === 'X' ? 'Player X' : (STATE.mode === 'pva' ? 'Computer' : 'Player O');
    setTimeout(() => {
        showModal('Game Over', `${winnerName} Wins!`);
    }, 800);
}

function handleDraw() {
    STATE.isGameOver = true;
    setTimeout(() => {
        showModal('Draw!', 'It\'s a tie!');
    }, 800);
}

function resetBoard() {
    STATE.board = Array(9).fill('');
    STATE.currentPlayer = 'X';
    STATE.isGameOver = false;
    
    document.querySelectorAll('.ttt-cell').forEach(cell => {
        cell.textContent = '';
        cell.className = 'ttt-cell';
    });
    
    document.querySelector('.p1-card').classList.add('active-turn');
    document.querySelector('.p2-card').classList.remove('active-turn');
}

function resetScores() {
    STATE.scores = { X: 0, O: 0 };
    document.getElementById('scoreX').textContent = '0';
    document.getElementById('scoreO').textContent = '0';
}

function showModal(title, msg) {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = msg;
    
    document.getElementById('modalBtn1').onclick = () => { resetBoard(); overlay.classList.add('hidden'); };
    document.getElementById('modalBtn2').onclick = () => { window.location.href='index.html'; };
    
    overlay.classList.remove('hidden');
}

// --- MINIMAX AI ---
function makeComputerMove() {
    let bestScore = -Infinity;
    let bestMove;
    
    for (let i = 0; i < 9; i++) {
        if (STATE.board[i] === '') {
            STATE.board[i] = 'O';
            let score = minimax(STATE.board, 0, false);
            STATE.board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    
    makeMove(bestMove, 'O');

    if (checkWin(STATE.board, 'O')) {
        handleWin('O');
        return;
    }
    if (checkDraw(STATE.board)) {
        handleDraw();
        return;
    }
    switchTurn();
}

function minimax(board, depth, isMaximizing) {
    if (checkWin(board, 'O')) return 10 - depth;
    if (checkWin(board, 'X')) return depth - 10;
    if (checkDraw(board)) return 0;

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = 'O';
                let score = minimax(board, depth + 1, false);
                board[i] = '';
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = 'X';
                let score = minimax(board, depth + 1, true);
                board[i] = '';
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

// Visuals
function initParticles() {
    const canvas = document.getElementById('particlesCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let particles = [];
    const colors = ['#00f3ff', '#ff0055', '#bb86fc', '#fcee0a'];

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = Math.random() * 1 - 0.5;
            this.speedY = Math.random() * 1 - 0.5;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
        }
        draw() {
            ctx.globalAlpha = this.alpha;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    for(let i=0; i<30; i++) particles.push(new Particle());

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(animate);
    }
    animate();
}
