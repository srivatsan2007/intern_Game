/**
 * Sudoku Logic
 */

let board = [];
let solution = [];
let selectedCell = null;

// Base valid solved sudoku to shuffle
const baseGrid = [
    [5,3,4,6,7,8,9,1,2],
    [6,7,2,1,9,5,3,4,8],
    [1,9,8,3,4,2,5,6,7],
    [8,5,9,7,6,1,4,2,3],
    [4,2,6,8,5,3,7,9,1],
    [7,1,3,9,2,4,8,5,6],
    [9,6,1,5,3,7,2,8,4],
    [2,8,7,4,1,9,6,3,5],
    [3,4,5,2,8,6,1,7,9]
];

// Audio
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

    // Load theme
    const savedSettings = localStorage.getItem('c4_settings');
    if (savedSettings) {
        document.documentElement.setAttribute('data-theme', JSON.parse(savedSettings).theme);
    }

    document.getElementById('newGameBtn').addEventListener('click', () => {
        playSound(400, 0.1);
        startNewGame();
    });

    document.getElementById('checkBtn').addEventListener('click', () => {
        playSound(500, 0.1);
        checkSolution();
    });

    document.querySelectorAll('.num-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (!selectedCell) return;
            playSound(600, 0.05);
            const val = e.target.dataset.val;
            
            const r = parseInt(selectedCell.dataset.row);
            const c = parseInt(selectedCell.dataset.col);
            
            if (val === "") {
                board[r][c] = 0;
                selectedCell.textContent = '';
            } else {
                board[r][c] = parseInt(val);
                selectedCell.textContent = val;
            }
            selectedCell.classList.remove('error');
        });
    });

    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if (!selectedCell) return;
        const r = parseInt(selectedCell.dataset.row);
        const c = parseInt(selectedCell.dataset.col);

        if (e.key >= '1' && e.key <= '9') {
            board[r][c] = parseInt(e.key);
            selectedCell.textContent = e.key;
            selectedCell.classList.remove('error');
            playSound(600, 0.05);
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            board[r][c] = 0;
            selectedCell.textContent = '';
            selectedCell.classList.remove('error');
            playSound(400, 0.05);
        } else if (e.key.startsWith('Arrow')) {
            // Move selection
            let nextR = r;
            let nextC = c;
            if (e.key === 'ArrowUp') nextR = Math.max(0, r - 1);
            if (e.key === 'ArrowDown') nextR = Math.min(8, r + 1);
            if (e.key === 'ArrowLeft') nextC = Math.max(0, c - 1);
            if (e.key === 'ArrowRight') nextC = Math.min(8, c + 1);
            
            const nextCell = document.querySelector(`.sudoku-cell[data-row="${nextR}"][data-col="${nextC}"]`);
            if (nextCell && !nextCell.classList.contains('fixed')) {
                selectCell(nextCell);
            }
        }
    });

    startNewGame();
});

function shuffleBoard(grid) {
    let newGrid = grid.map(row => [...row]);
    
    // Swap rows within blocks
    for (let block = 0; block < 3; block++) {
        for (let i = 0; i < 3; i++) {
            let r1 = block * 3 + Math.floor(Math.random() * 3);
            let r2 = block * 3 + Math.floor(Math.random() * 3);
            let temp = newGrid[r1];
            newGrid[r1] = newGrid[r2];
            newGrid[r2] = temp;
        }
    }
    // Swap cols within blocks
    for (let block = 0; block < 3; block++) {
        for (let i = 0; i < 3; i++) {
            let c1 = block * 3 + Math.floor(Math.random() * 3);
            let c2 = block * 3 + Math.floor(Math.random() * 3);
            for (let r = 0; r < 9; r++) {
                let temp = newGrid[r][c1];
                newGrid[r][c1] = newGrid[r][c2];
                newGrid[r][c2] = temp;
            }
        }
    }
    return newGrid;
}

function startNewGame() {
    solution = shuffleBoard(baseGrid);
    board = solution.map(row => [...row]);
    
    // Remove numbers to create puzzle (Difficulty: Normal, ~40 empty cells)
    let cellsToRemove = 40;
    while (cellsToRemove > 0) {
        let r = Math.floor(Math.random() * 9);
        let c = Math.floor(Math.random() * 9);
        if (board[r][c] !== 0) {
            board[r][c] = 0;
            cellsToRemove--;
        }
    }

    renderBoard();
}

function renderBoard() {
    const boardEl = document.getElementById('sudokuBoard');
    boardEl.innerHTML = '';
    selectedCell = null;

    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.className = 'sudoku-cell';
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            if (board[r][c] !== 0) {
                cell.textContent = board[r][c];
                cell.classList.add('fixed');
            } else {
                cell.addEventListener('click', () => selectCell(cell));
            }

            boardEl.appendChild(cell);
        }
    }
}

function selectCell(cell) {
    if (cell.classList.contains('fixed')) return;
    document.querySelectorAll('.sudoku-cell').forEach(c => c.classList.remove('selected'));
    cell.classList.add('selected');
    selectedCell = cell;
}

function checkSolution() {
    let isComplete = true;
    let hasErrors = false;

    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.querySelector(`.sudoku-cell[data-row="${r}"][data-col="${c}"]`);
            if (board[r][c] === 0) {
                isComplete = false;
            } else if (board[r][c] !== solution[r][c]) {
                cell.classList.add('error');
                hasErrors = true;
            } else {
                cell.classList.remove('error');
            }
        }
    }

    if (hasErrors) {
        showModal('Keep Trying', 'There are some mistakes in your grid.');
    } else if (isComplete) {
        playSound(400, 0.2);
        setTimeout(() => playSound(600, 0.4), 200);
        showModal('Congratulations!', 'You solved the Sudoku!');
    } else {
        showModal('Looking Good', 'No mistakes so far, but it is not complete.');
    }
}

function showModal(title, msg) {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = msg;
    
    document.getElementById('modalBtn1').onclick = () => { overlay.classList.add('hidden'); };
    
    overlay.classList.remove('hidden');
}

// Background Particles
function initParticles() {
    const bgCanvas = document.getElementById('particlesCanvas');
    const bgCtx = bgCanvas.getContext('2d');
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;

    let particles = [];
    const colors = ['#00f3ff', '#ff0055', '#bb86fc', '#fcee0a'];

    class Particle {
        constructor() {
            this.x = Math.random() * bgCanvas.width;
            this.y = Math.random() * bgCanvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = Math.random() * 1 - 0.5;
            this.speedY = Math.random() * 1 - 0.5;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > bgCanvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > bgCanvas.height) this.speedY *= -1;
        }
        draw() {
            bgCtx.globalAlpha = this.alpha;
            bgCtx.fillStyle = this.color;
            bgCtx.beginPath();
            bgCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            bgCtx.fill();
        }
    }

    for(let i=0; i<30; i++) particles.push(new Particle());

    function animate() {
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(animate);
    }
    animate();
}
