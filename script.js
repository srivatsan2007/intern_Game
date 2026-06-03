/**
 * Connect Four - Premium Vanilla JS Implementation
 */

// --- STATE MANAGEMENT ---
const STATE = {
    screen: 'splashScreen',
    mode: null, // 'pvp', 'ai-easy', 'ai-medium', 'ai-hard'
    currentPlayer: 1, // 1 or 2
    board: [], // 6 rows, 7 cols
    isGameOver: false,
    isPaused: false,
    moveCount: 0,
    scores: { p1: 0, p2: 0 },
    settings: {
        theme: 'neon',
        music: true,
        sfx: true,
        anim: true
    },
    ROWS: 6,
    COLS: 7,
    animating: false
};

// --- AUDIO SYNTHESIS (Fallback for Missing Assets) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, type, duration, vol = 0.1) {
    if (!STATE.settings.sfx || audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sfx = {
    drop: () => playTone(300, 'sine', 0.2, 0.5),
    win: () => {
        playTone(400, 'square', 0.1, 0.3);
        setTimeout(() => playTone(600, 'square', 0.3, 0.3), 100);
        setTimeout(() => playTone(800, 'square', 0.5, 0.3), 300);
    },
    click: () => playTone(800, 'sine', 0.05, 0.2),
    error: () => playTone(150, 'sawtooth', 0.3, 0.3)
};

// Background music (simple ambient chord loop)
let bgmOsc = null;
function toggleBGM(enable) {
    if (enable && STATE.settings.music) {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        // Play simple drone if not playing
        if(!bgmOsc) {
            bgmOsc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            bgmOsc.type = 'triangle';
            bgmOsc.frequency.setValueAtTime(100, audioCtx.currentTime);
            gain.gain.value = 0.05;
            bgmOsc.connect(gain);
            gain.connect(audioCtx.destination);
            bgmOsc.start();
        }
    } else {
        if(bgmOsc) {
            bgmOsc.stop();
            bgmOsc.disconnect();
            bgmOsc = null;
        }
    }
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initStorage();
    initUI();
    initCanvasParticles();
    
    // Simulate Splash Screen
    setTimeout(() => {
        switchScreen('homeScreen');
    }, 3000);
});

function initStorage() {
    const savedScores = localStorage.getItem('c4_scores');
    if (savedScores) STATE.scores = JSON.parse(savedScores);
    
    const savedSettings = localStorage.getItem('c4_settings');
    if (savedSettings) {
        STATE.settings = JSON.parse(savedSettings);
        applySettings();
    }
}

function saveStorage() {
    localStorage.setItem('c4_scores', JSON.stringify(STATE.scores));
    localStorage.setItem('c4_settings', JSON.stringify(STATE.settings));
}

// --- UI CONTROLLERS ---
function initUI() {
    // Screen Navigation
    document.querySelectorAll('[data-target]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            sfx.click();
            if (e.target.closest('[data-target]').dataset.target === 'gameScreen') return; // Game is started specially
            switchScreen(e.target.closest('[data-target]').dataset.target);
        });
    });

    // Mode Selection
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            sfx.click();
            STATE.mode = e.target.closest('[data-mode]').dataset.mode;
            startGame();
        });
    });

    // Game Controls
    document.querySelector('.btn-restart').addEventListener('click', () => { sfx.click(); resetBoard(); });
    document.querySelector('.btn-pause').addEventListener('click', () => { sfx.click(); togglePause(); });

    // Settings
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            sfx.click();
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            STATE.settings.theme = e.target.dataset.theme;
            applySettings();
        });
    });

    document.getElementById('musicToggle').addEventListener('change', (e) => {
        STATE.settings.music = e.target.checked;
        toggleBGM(STATE.settings.music);
        saveStorage();
    });
    
    document.getElementById('sfxToggle').addEventListener('change', (e) => {
        STATE.settings.sfx = e.target.checked;
        saveStorage();
    });

    document.getElementById('animToggle').addEventListener('change', (e) => {
        STATE.settings.anim = e.target.checked;
        saveStorage();
    });

    document.getElementById('resetScoresBtn').addEventListener('click', () => {
        sfx.click();
        STATE.scores = { p1: 0, p2: 0 };
        saveStorage();
        updateScoreUI();
        showToast('Scores reset to 0');
    });
    
    document.getElementById('toggleMusicBtn').addEventListener('click', () => {
        sfx.click();
        const t = document.getElementById('musicToggle');
        t.checked = !t.checked;
        t.dispatchEvent(new Event('change'));
    });

    // Generate Other Games Dummy Cards
    generateOtherGames();
}

function applySettings() {
    document.documentElement.setAttribute('data-theme', STATE.settings.theme);
    document.getElementById('musicToggle').checked = STATE.settings.music;
    document.getElementById('sfxToggle').checked = STATE.settings.sfx;
    document.getElementById('animToggle').checked = STATE.settings.anim;
    
    document.querySelectorAll('.theme-btn').forEach(b => {
        if(b.dataset.theme === STATE.settings.theme) b.classList.add('active');
        else b.classList.remove('active');
    });
    saveStorage();
}

function switchScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.remove('active');
        setTimeout(() => {
            if(!s.classList.contains('active')) s.classList.add('hidden');
        }, 500); // Wait for transition
    });
    
    const target = document.getElementById(screenId);
    target.classList.remove('hidden');
    // small delay to allow display:block to apply before animating opacity
    setTimeout(() => {
        target.classList.add('active');
    }, 10);
}

function showToast(msg) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showModal(title, msg, primaryText, primaryCb, secondaryText = null, secondaryCb = null) {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = msg;
    
    const btn1 = document.getElementById('modalBtn1');
    btn1.textContent = primaryText;
    btn1.onclick = () => { sfx.click(); primaryCb(); overlay.classList.add('hidden'); };
    
    const btn2 = document.getElementById('modalBtn2');
    if(secondaryText) {
        btn2.style.display = 'inline-block';
        btn2.textContent = secondaryText;
        btn2.onclick = () => { sfx.click(); secondaryCb(); overlay.classList.add('hidden'); };
    } else {
        btn2.style.display = 'none';
    }
    
    overlay.classList.remove('hidden');
}

// --- GAME LOGIC ---

function startGame() {
    switchScreen('gameScreen');
    updateScoreUI();
    
    // Set Player 2 Name based on mode
    const p2Name = document.querySelector('.p2-card .player-name');
    if (STATE.mode === 'pvp') p2Name.textContent = 'Player 2';
    else if (STATE.mode === 'ai-easy') p2Name.textContent = 'Bot (Easy)';
    else if (STATE.mode === 'ai-medium') p2Name.textContent = 'Bot (Med)';
    else if (STATE.mode === 'ai-hard') p2Name.textContent = 'Bot (Hard)';

    resetBoard();
}

function resetBoard() {
    STATE.board = Array(STATE.ROWS).fill(null).map(() => Array(STATE.COLS).fill(0));
    STATE.currentPlayer = 1;
    STATE.isGameOver = false;
    STATE.isPaused = false;
    STATE.moveCount = 0;
    STATE.animating = false;
    
    renderBoard();
    updateTurnUI();
}

function renderBoard() {
    const boardEl = document.getElementById('gameBoard');
    boardEl.innerHTML = '';
    
    for (let r = 0; r < STATE.ROWS; r++) {
        for (let c = 0; c < STATE.COLS; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            // Add click listener to the entire column practically
            cell.addEventListener('click', () => handleCellClick(c));
            
            boardEl.appendChild(cell);
        }
    }
}

async function handleCellClick(col) {
    if (STATE.isGameOver || STATE.isPaused || STATE.animating) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    // Drop piece for human
    const success = await dropPiece(col, STATE.currentPlayer);
    if (!success) {
        sfx.error();
        return;
    }
    
    if (checkWin(STATE.board, STATE.currentPlayer)) {
        handleWin(STATE.currentPlayer);
        return;
    }
    
    if (checkDraw()) {
        handleDraw();
        return;
    }
    
    switchTurn();
    
    // AI Turn
    if (STATE.mode.startsWith('ai-') && STATE.currentPlayer === 2 && !STATE.isGameOver) {
        STATE.animating = true; // Lock input
        setTimeout(async () => {
            let aiCol;
            if (STATE.mode === 'ai-easy') aiCol = getAiEasyMove();
            else if (STATE.mode === 'ai-medium') aiCol = getAiMediumMove();
            else aiCol = getAiHardMove();
            
            await dropPiece(aiCol, 2);
            STATE.animating = false;
            
            if (checkWin(STATE.board, 2)) {
                handleWin(2);
                return;
            }
            if (checkDraw()) {
                handleDraw();
                return;
            }
            switchTurn();
        }, 500);
    }
}

function getAvailableRow(board, col) {
    for (let r = STATE.ROWS - 1; r >= 0; r--) {
        if (board[r][col] === 0) return r;
    }
    return -1;
}

function dropPiece(col, player) {
    return new Promise((resolve) => {
        const row = getAvailableRow(STATE.board, col);
        if (row === -1) {
            resolve(false);
            return;
        }
        
        STATE.animating = true;
        STATE.board[row][col] = player;
        STATE.moveCount++;
        document.getElementById('moveCount').textContent = STATE.moveCount;
        
        const cellSelector = `.cell[data-row="${row}"][data-col="${col}"]`;
        const cell = document.querySelector(cellSelector);
        
        const piece = document.createElement('div');
        piece.className = `piece-in-board p${player}-piece`;
        
        if (!STATE.settings.anim) {
            piece.style.animation = 'none';
            piece.style.transform = 'translateY(0)';
        }
        
        cell.appendChild(piece);
        sfx.drop();
        
        if (STATE.settings.anim) {
            setTimeout(() => {
                STATE.animating = false;
                resolve(true);
            }, 500); // matches dropIn animation
        } else {
            STATE.animating = false;
            resolve(true);
        }
    });
}

function switchTurn() {
    STATE.currentPlayer = STATE.currentPlayer === 1 ? 2 : 1;
    updateTurnUI();
}

function updateTurnUI() {
    const p1Card = document.querySelector('.p1-card');
    const p2Card = document.querySelector('.p2-card');
    const turnInd = document.getElementById('turnIndicator');
    
    if (STATE.currentPlayer === 1) {
        p1Card.classList.add('active-turn');
        p2Card.classList.remove('active-turn');
        turnInd.textContent = "Player 1's Turn";
        turnInd.style.color = 'var(--player-1)';
    } else {
        p2Card.classList.add('active-turn');
        p1Card.classList.remove('active-turn');
        const p2Name = STATE.mode === 'pvp' ? "Player 2" : "Computer";
        turnInd.textContent = `${p2Name}'s Turn`;
        turnInd.style.color = 'var(--player-2)';
    }
}

function updateScoreUI() {
    document.getElementById('scoreP1').textContent = STATE.scores.p1;
    document.getElementById('scoreP2').textContent = STATE.scores.p2;
}

// WIN DETECTION
function checkWin(board, player) {
    // Check horizontal
    for (let r = 0; r < STATE.ROWS; r++) {
        for (let c = 0; c < STATE.COLS - 3; c++) {
            if (board[r][c] === player && board[r][c+1] === player && board[r][c+2] === player && board[r][c+3] === player) {
                return [[r,c], [r,c+1], [r,c+2], [r,c+3]];
            }
        }
    }
    // Check vertical
    for (let r = 0; r < STATE.ROWS - 3; r++) {
        for (let c = 0; c < STATE.COLS; c++) {
            if (board[r][c] === player && board[r+1][c] === player && board[r+2][c] === player && board[r+3][c] === player) {
                return [[r,c], [r+1,c], [r+2,c], [r+3,c]];
            }
        }
    }
    // Check diagonal (down-right)
    for (let r = 0; r < STATE.ROWS - 3; r++) {
        for (let c = 0; c < STATE.COLS - 3; c++) {
            if (board[r][c] === player && board[r+1][c+1] === player && board[r+2][c+2] === player && board[r+3][c+3] === player) {
                return [[r,c], [r+1,c+1], [r+2,c+2], [r+3,c+3]];
            }
        }
    }
    // Check diagonal (up-right)
    for (let r = 3; r < STATE.ROWS; r++) {
        for (let c = 0; c < STATE.COLS - 3; c++) {
            if (board[r][c] === player && board[r-1][c+1] === player && board[r-2][c+2] === player && board[r-3][c+3] === player) {
                return [[r,c], [r-1,c+1], [r-2,c+2], [r-3,c+3]];
            }
        }
    }
    return null;
}

function checkDraw() {
    return STATE.moveCount >= STATE.ROWS * STATE.COLS;
}

function handleWin(player) {
    STATE.isGameOver = true;
    sfx.win();
    createConfetti();
    
    // Highlight winning pieces (simple implementation)
    const winCoords = checkWin(STATE.board, player);
    if(winCoords) {
        winCoords.forEach(([r,c]) => {
            const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"] .piece-in-board`);
            if(cell) cell.classList.add('winning-piece');
        });
    }

    if (player === 1) STATE.scores.p1++;
    else STATE.scores.p2++;
    
    updateScoreUI();
    saveStorage();
    
    const pName = player === 1 ? "Player 1" : (STATE.mode === 'pvp' ? "Player 2" : "Computer");
    setTimeout(() => {
        showModal('Game Over!', `${pName} Wins!`, 'Play Again', resetBoard, 'Home', () => switchScreen('homeScreen'));
    }, 1000);
}

function handleDraw() {
    STATE.isGameOver = true;
    showModal('Draw!', 'The board is full.', 'Play Again', resetBoard, 'Home', () => switchScreen('homeScreen'));
}

function togglePause() {
    if (STATE.isGameOver) return;
    STATE.isPaused = !STATE.isPaused;
    if (STATE.isPaused) {
        showModal('Paused', 'Take a break!', 'Resume', () => { STATE.isPaused = false; }, 'Quit', () => switchScreen('homeScreen'));
    }
}

// --- AI IMPLEMENTATION ---
function getValidCols(board) {
    const cols = [];
    for (let c = 0; c < STATE.COLS; c++) {
        if (board[0][c] === 0) cols.push(c);
    }
    return cols;
}

function getAiEasyMove() {
    const valid = getValidCols(STATE.board);
    return valid[Math.floor(Math.random() * valid.length)];
}

function getAiMediumMove() {
    // 1. Can AI win?
    const valid = getValidCols(STATE.board);
    for (let c of valid) {
        let r = getAvailableRow(STATE.board, c);
        STATE.board[r][c] = 2;
        if (checkWin(STATE.board, 2)) {
            STATE.board[r][c] = 0;
            return c;
        }
        STATE.board[r][c] = 0;
    }
    // 2. Can Player win? Block it.
    for (let c of valid) {
        let r = getAvailableRow(STATE.board, c);
        STATE.board[r][c] = 1;
        if (checkWin(STATE.board, 1)) {
            STATE.board[r][c] = 0;
            return c;
        }
        STATE.board[r][c] = 0;
    }
    // 3. Random
    return getAiEasyMove();
}

function evaluateWindow(windowArr, piece) {
    let score = 0;
    const oppPiece = piece === 1 ? 2 : 1;
    let pieceCount = 0;
    let emptyCount = 0;
    let oppCount = 0;

    for (let i=0; i<4; i++) {
        if(windowArr[i] === piece) pieceCount++;
        else if(windowArr[i] === 0) emptyCount++;
        else if(windowArr[i] === oppPiece) oppCount++;
    }

    if (pieceCount === 4) score += 100;
    else if (pieceCount === 3 && emptyCount === 1) score += 5;
    else if (pieceCount === 2 && emptyCount === 2) score += 2;

    if (oppCount === 3 && emptyCount === 1) score -= 4;

    return score;
}

function scorePosition(board, piece) {
    let score = 0;
    // Score center column (prefer center)
    let centerCount = 0;
    for(let r=0; r<STATE.ROWS; r++) if(board[r][3] === piece) centerCount++;
    score += centerCount * 3;

    // Horiz
    for (let r=0; r<STATE.ROWS; r++) {
        for (let c=0; c<STATE.COLS-3; c++) {
            let windowArr = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
            score += evaluateWindow(windowArr, piece);
        }
    }
    // Vert
    for (let c=0; c<STATE.COLS; c++) {
        for (let r=0; r<STATE.ROWS-3; r++) {
            let windowArr = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
            score += evaluateWindow(windowArr, piece);
        }
    }
    // Diag Pos
    for (let r=0; r<STATE.ROWS-3; r++) {
        for (let c=0; c<STATE.COLS-3; c++) {
            let windowArr = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
            score += evaluateWindow(windowArr, piece);
        }
    }
    // Diag Neg
    for (let r=3; r<STATE.ROWS; r++) {
        for (let c=0; c<STATE.COLS-3; c++) {
            let windowArr = [board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]];
            score += evaluateWindow(windowArr, piece);
        }
    }
    return score;
}

function minimax(board, depth, alpha, beta, maximizingPlayer) {
    const validLocs = getValidCols(board);
    const isTerminal = checkWin(board, 1) || checkWin(board, 2) || validLocs.length === 0;

    if (depth === 0 || isTerminal) {
        if (isTerminal) {
            if (checkWin(board, 2)) return {col: null, score: 10000000};
            else if (checkWin(board, 1)) return {col: null, score: -10000000};
            else return {col: null, score: 0};
        } else {
            return {col: null, score: scorePosition(board, 2)};
        }
    }

    if (maximizingPlayer) {
        let value = -Infinity;
        let bestCol = validLocs[Math.floor(Math.random() * validLocs.length)];
        for (let col of validLocs) {
            let row = getAvailableRow(board, col);
            let bCopy = board.map(arr => [...arr]);
            bCopy[row][col] = 2;
            let newScore = minimax(bCopy, depth-1, alpha, beta, false).score;
            if (newScore > value) {
                value = newScore;
                bestCol = col;
            }
            alpha = Math.max(alpha, value);
            if (alpha >= beta) break;
        }
        return {col: bestCol, score: value};
    } else {
        let value = Infinity;
        let bestCol = validLocs[Math.floor(Math.random() * validLocs.length)];
        for (let col of validLocs) {
            let row = getAvailableRow(board, col);
            let bCopy = board.map(arr => [...arr]);
            bCopy[row][col] = 1;
            let newScore = minimax(bCopy, depth-1, alpha, beta, true).score;
            if (newScore < value) {
                value = newScore;
                bestCol = col;
            }
            beta = Math.min(beta, value);
            if (alpha >= beta) break;
        }
        return {col: bestCol, score: value};
    }
}

function getAiHardMove() {
    // depth 5 to avoid browser hang
    const result = minimax(STATE.board, 5, -Infinity, Infinity, true);
    return result.col !== null ? result.col : getAiEasyMove();
}

// --- VISUAL EFFECTS (Canvas) ---
function initCanvasParticles() {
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
            if (this.size > 0.2) this.size -= 0.01;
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

    function generateParticles(count) {
        for(let i=0; i<count; i++) particles.push(new Particle());
    }

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if(STATE.settings.anim) {
            for (let i = 0; i < particles.length; i++) {
                particles[i].update();
                particles[i].draw();
                if (particles[i].size <= 0.2) {
                    particles.splice(i, 1);
                    i--;
                    particles.push(new Particle());
                }
            }
        }
        requestAnimationFrame(animateParticles);
    }

    generateParticles(50);
    animateParticles();

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
}

function createConfetti() {
    if(!STATE.settings.anim) return;
    const canvas = document.getElementById('particlesCanvas');
    const ctx = canvas.getContext('2d');
    let confetti = [];
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
    
    for(let i=0; i<150; i++) {
        confetti.push({
            x: canvas.width / 2,
            y: canvas.height / 2,
            r: Math.random() * 6 + 2,
            dx: Math.random() * 10 - 5,
            dy: Math.random() * -10 - 5,
            color: colors[Math.floor(Math.random() * colors.length)]
        });
    }

    function animateConfetti() {
        if(confetti.length === 0) return;
        ctx.clearRect(0,0, canvas.width, canvas.height); // Note: clears background particles temporarily
        for(let i=0; i<confetti.length; i++) {
            let c = confetti[i];
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, Math.PI*2);
            ctx.fillStyle = c.color;
            ctx.fill();
            c.x += c.dx;
            c.y += c.dy;
            c.dy += 0.2; // gravity
            
            if(c.y > canvas.height) {
                confetti.splice(i, 1);
                i--;
            }
        }
        if(STATE.isGameOver) requestAnimationFrame(animateConfetti);
    }
    animateConfetti();
}

// --- OTHER GAMES ---
function generateOtherGames() {
    const grid = document.querySelector('.games-grid');
    const games = [
        { name: 'Tic Tac Toe', icon: '❌⭕', link: 'tictactoe.html' },
        { name: 'Snake Game', icon: '🐍', link: 'snake.html' },
        { name: 'Memory Cards', icon: '🃏', link: null },
        { name: 'Rock Paper Scissors', icon: '✊✋✌️', link: null },
        { name: 'Hangman', icon: '😵', link: null },
        { name: 'Sudoku', icon: '🔢', link: 'sudoku.html' }
    ];

    games.forEach(g => {
        const card = document.createElement('div');
        card.className = 'game-card';
        
        let buttonHtml;
        if (g.link) {
            buttonHtml = `<button class="btn btn-sm btn-primary mt-3" onclick="window.location.href='${g.link}'">Play</button>`;
        } else {
            buttonHtml = `<button class="btn btn-sm btn-secondary mt-3" onclick="showModal('Coming Soon', '${g.name} is currently under development.', 'OK', ()=>{})">Coming Soon</button>`;
        }

        card.innerHTML = `
            <div class="emoji-icon">${g.icon}</div>
            <h3>${g.name}</h3>
            ${buttonHtml}
        `;
        grid.appendChild(card);
    });
}
