/**
 * Snake Game Logic
 */

const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const startOverlay = document.getElementById('startOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const scoreEl = document.getElementById('currentScore');
const highScoreEl = document.getElementById('highScore');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [];
let food = {};
let dx = 0;
let dy = 0;
let score = 0;
let highScore = localStorage.getItem('snake_hs') || 0;
let gameLoop;
let isPlaying = false;
let isGameOver = false;

// Audio
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, type, duration) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sfx = {
    eat: () => playSound(600, 'sine', 0.1),
    die: () => playSound(150, 'sawtooth', 0.5),
    move: () => playSound(300, 'sine', 0.05)
};

document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    highScoreEl.textContent = highScore;

    // Load theme
    const savedSettings = localStorage.getItem('c4_settings');
    if (savedSettings) {
        document.documentElement.setAttribute('data-theme', JSON.parse(savedSettings).theme);
    }
});

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !isPlaying) {
        if (isGameOver) resetGame();
        else startGame();
        return;
    }

    if (!isPlaying) return;

    // Prevent scrolling
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) > -1) {
        e.preventDefault();
    }

    const goingUp = dy === -1;
    const goingDown = dy === 1;
    const goingRight = dx === 1;
    const goingLeft = dx === -1;

    let moved = false;
    if (e.code === 'ArrowLeft' && !goingRight) { dx = -1; dy = 0; moved = true; }
    if (e.code === 'ArrowUp' && !goingDown) { dx = 0; dy = -1; moved = true; }
    if (e.code === 'ArrowRight' && !goingLeft) { dx = 1; dy = 0; moved = true; }
    if (e.code === 'ArrowDown' && !goingUp) { dx = 0; dy = 1; moved = true; }
    
    if(moved) sfx.move();
});

document.getElementById('restartBtn').addEventListener('click', resetGame);

function initGame() {
    snake = [
        {x: 10, y: 10},
        {x: 9, y: 10},
        {x: 8, y: 10}
    ];
    dx = 1;
    dy = 0;
    score = 0;
    scoreEl.textContent = score;
    placeFood();
    draw();
}

function startGame() {
    initGame();
    isPlaying = true;
    isGameOver = false;
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    gameLoop = setInterval(update, 100);
}

function resetGame() {
    clearInterval(gameLoop);
    startGame();
}

function gameOver() {
    isPlaying = false;
    isGameOver = true;
    clearInterval(gameLoop);
    sfx.die();
    
    if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
        localStorage.setItem('snake_hs', highScore);
    }
    
    gameOverOverlay.classList.remove('hidden');
}

function update() {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver();
        return;
    }

    // Self collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }

    snake.unshift(head);

    // Food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreEl.textContent = score;
        sfx.eat();
        placeFood();
        // Speed could be increased here by clearing interval and resetting it
    } else {
        snake.pop();
    }

    draw();
}

function placeFood() {
    food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
    };
    // Make sure food isn't on snake
    for (let segment of snake) {
        if (food.x === segment.x && food.y === segment.y) {
            placeFood();
            return;
        }
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--cell-empty');
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid (optional subtle grid)
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    for(let i=0; i<tileCount; i++){
        ctx.beginPath();
        ctx.moveTo(i*gridSize, 0);
        ctx.lineTo(i*gridSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i*gridSize);
        ctx.lineTo(canvas.width, i*gridSize);
        ctx.stroke();
    }

    // Draw snake
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--accent-primary').trim();
    
    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? '#fff' : primaryColor;
        ctx.shadowBlur = index === 0 ? 10 : 5;
        ctx.shadowColor = primaryColor;
        ctx.fillRect(segment.x * gridSize + 1, segment.y * gridSize + 1, gridSize - 2, gridSize - 2);
    });

    // Draw food
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--player-1').trim();
    ctx.shadowBlur = 15;
    ctx.shadowColor = ctx.fillStyle;
    ctx.beginPath();
    ctx.arc(food.x * gridSize + gridSize/2, food.y * gridSize + gridSize/2, gridSize/2 - 2, 0, Math.PI*2);
    ctx.fill();
    
    ctx.shadowBlur = 0; // reset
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
    
    // Initial draw
    initGame();
}
