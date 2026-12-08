// ==========================================
// Snake Game - Modern Web Implementation
// ==========================================

(() => {
    'use strict';

    // --- Configuration ---
    const GRID_SIZE = 20;
    const DIFFICULTY = {
        easy: { speed: 140, label: 'Easy' },
        medium: { speed: 95, label: 'Medium' },
        hard: { speed: 60, label: 'Hard' }
    };

    // --- DOM Elements ---
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayMessage = document.getElementById('overlay-message');
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const restartBtn = document.getElementById('restart-btn');
    const pauseIndicator = document.getElementById('pause-indicator');
    const currentScoreEl = document.getElementById('current-score');
    const highScoreEl = document.getElementById('high-score');
    const diffBtns = document.querySelectorAll('.diff-btn');
    const touchControls = document.getElementById('touch-controls');

    // --- Game State ---
    let state = {
        snake: [],
        food: null,
        direction: { x: 1, y: 0 },
        nextDirection: { x: 1, y: 0 },
        score: 0,
        highScore: 0,
        difficulty: 'easy',
        isRunning: false,
        isPaused: false,
        gameOver: false,
        lastTime: 0,
        accumulator: 0,
        animationFrame: null,
        cellSize: 0,
        particles: [],
        foodPulse: 0,
        foodPulseDir: 1
    };

    // --- Initialize ---
    function init() {
        loadHighScore();
        resizeCanvas();
        updateScoreDisplay();
        setupEventListeners();
        drawInitialBoard();
        detectTouchDevice();
    }

    function detectTouchDevice() {
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            touchControls.style.display = 'block';
        }
    }

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const size = Math.floor(rect.width);
        canvas.width = size;
        canvas.height = size;
        state.cellSize = size / GRID_SIZE;
    }

    // --- High Score ---
    function loadHighScore() {
        const stored = localStorage.getItem('snake_high_score');
        state.highScore = stored ? parseInt(stored, 10) : 0;
    }

    function saveHighScore() {
        if (state.score > state.highScore) {
            state.highScore = state.score;
            localStorage.setItem('snake_high_score', state.highScore.toString());
        }
    }

    // --- Score Display ---
    function updateScoreDisplay() {
        currentScoreEl.textContent = state.score;
        highScoreEl.textContent = state.highScore;
    }

    function animateScore() {
        currentScoreEl.classList.add('pop');
        setTimeout(() => currentScoreEl.classList.remove('pop'), 200);
    }

    // --- Snake ---
    function createSnake() {
        const mid = Math.floor(GRID_SIZE / 2);
        return [
            { x: mid, y: mid },
            { x: mid - 1, y: mid },
            { x: mid - 2, y: mid }
        ];
    }

    // --- Food ---
    function spawnFood() {
        let pos;
        do {
            pos = {
                x: Math.floor(Math.random() * GRID_SIZE),
                y: Math.floor(Math.random() * GRID_SIZE)
            };
        } while (state.snake.some(seg => seg.x === pos.x && seg.y === pos.y));
        return pos;
    }

    // --- Particles ---
    function createParticles(x, y) {
        const cellSize = state.cellSize;
        const cx = x * cellSize + cellSize / 2;
        const cy = y * cellSize + cellSize / 2;
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            state.particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * (2 + Math.random() * 2),
                vy: Math.sin(angle) * (2 + Math.random() * 2),
                life: 1,
                decay: 0.03 + Math.random() * 0.02,
                size: 3 + Math.random() * 3,
                color: Math.random() > 0.5 ? '#ef4444' : '#f59e0b'
            });
        }
    }

    function updateParticles() {
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const p = state.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            p.vx *= 0.95;
            p.vy *= 0.95;
            if (p.life <= 0) {
                state.particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        state.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    // --- Game Logic ---
    function moveSnake() {
        state.direction = { ...state.nextDirection };
        const head = {
            x: state.snake[0].x + state.direction.x,
            y: state.snake[0].y + state.direction.y
        };

        // Wall collision
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
            gameOver();
            return;
        }

        // Self collision
        if (state.snake.some(seg => seg.x === head.x && seg.y === head.y)) {
            gameOver();
            return;
        }

        state.snake.unshift(head);

        // Food collision
        if (head.x === state.food.x && head.y === state.food.y) {
            state.score += state.difficulty === 'hard' ? 3 : state.difficulty === 'medium' ? 2 : 1;
            createParticles(state.food.x, state.food.y);
            state.food = spawnFood();
            animateScore();
            updateScoreDisplay();
        } else {
            state.snake.pop();
        }
    }

    function gameOver() {
        state.isRunning = false;
        state.gameOver = true;
        saveHighScore();
        updateScoreDisplay();

        overlayTitle.textContent = 'Game Over!';
        overlayMessage.textContent = `Score: ${state.score} | Best: ${state.highScore}`;
        startBtn.textContent = 'Play Again';
        overlay.classList.remove('hidden');
    }

    // --- Drawing ---
    function drawGrid() {
        const cellSize = state.cellSize;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 0.5;

        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cellSize, 0);
            ctx.lineTo(i * cellSize, GRID_SIZE * cellSize);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, i * cellSize);
            ctx.lineTo(GRID_SIZE * cellSize, i * cellSize);
            ctx.stroke();
        }
    }

    function drawSnake() {
        const cellSize = state.cellSize;
        const padding = 1;

        state.snake.forEach((seg, i) => {
            const x = seg.x * cellSize + padding;
            const y = seg.y * cellSize + padding;
            const size = cellSize - padding * 2;

            if (i === 0) {
                // Head
                const gradient = ctx.createRadialGradient(
                    x + size / 2, y + size / 2, 0,
                    x + size / 2, y + size / 2, size / 2
                );
                gradient.addColorStop(0, '#86efac');
                gradient.addColorStop(1, '#4ade80');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.roundRect(x, y, size, size, 5);
                ctx.fill();

                // Eyes
                drawEyes(seg, cellSize);
            } else {
                // Body segments with gradient
                const alpha = 1 - (i / state.snake.length) * 0.4;
                ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
                ctx.beginPath();
                ctx.roundRect(x + 1, y + 1, size - 2, size - 2, 4);
                ctx.fill();
            }
        });
    }

    function drawEyes(head, cellSize) {
        const eyeSize = cellSize * 0.15;
        const cx = head.x * cellSize + cellSize / 2;
        const cy = head.y * cellSize + cellSize / 2;
        const offset = cellSize * 0.2;

        let eye1x, eye1y, eye2x, eye2y;

        if (state.direction.x === 1) { // Right
            eye1x = cx + offset; eye1y = cy - offset;
            eye2x = cx + offset; eye2y = cy + offset;
        } else if (state.direction.x === -1) { // Left
            eye1x = cx - offset; eye1y = cy - offset;
            eye2x = cx - offset; eye2y = cy + offset;
        } else if (state.direction.y === -1) { // Up
            eye1x = cx - offset; eye1y = cy - offset;
            eye2x = cx + offset; eye2y = cy - offset;
        } else { // Down
            eye1x = cx - offset; eye1y = cy + offset;
            eye2x = cx + offset; eye2y = cy + offset;
        }

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eye1x, eye1y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2x, eye2y, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(eye1x, eye1y, eyeSize * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2x, eye2y, eyeSize * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawFood() {
        const cellSize = state.cellSize;
        const x = state.food.x * cellSize + cellSize / 2;
        const y = state.food.y * cellSize + cellSize / 2;

        // Pulse animation
        state.foodPulse += 0.05 * state.foodPulseDir;
        if (state.foodPulse > 1 || state.foodPulse < 0) state.foodPulseDir *= -1;
        const pulseSize = 1 + state.foodPulse * 0.15;

        const radius = (cellSize / 2 - 2) * pulseSize;

        // Glow
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2);
        glow.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 2, 0, Math.PI * 2);
        ctx.fill();

        // Food body
        const gradient = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
        gradient.addColorStop(0, '#fca5a5');
        gradient.addColorStop(0.7, '#ef4444');
        gradient.addColorStop(1, '#dc2626');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.25, 0, Math.PI * 2);
        ctx.fill();
    }

    function draw() {
        // Clear
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        drawGrid();

        if (state.food) drawFood();
        drawSnake();
        updateParticles();
        drawParticles();
    }

    function drawInitialBoard() {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawGrid();
    }

    // --- Game Loop ---
    function gameLoop(timestamp) {
        if (!state.isRunning) return;

        if (!state.lastTime) state.lastTime = timestamp;
        const delta = timestamp - state.lastTime;
        state.lastTime = timestamp;

        if (!state.isPaused) {
            state.accumulator += delta;
            const speed = DIFFICULTY[state.difficulty].speed;

            while (state.accumulator >= speed) {
                moveSnake();
                state.accumulator -= speed;
                if (!state.isRunning) break;
            }
        }

        draw();
        state.animationFrame = requestAnimationFrame(gameLoop);
    }

    // --- Game Controls ---
    function startGame() {
        state.snake = createSnake();
        state.food = spawnFood();
        state.direction = { x: 1, y: 0 };
        state.nextDirection = { x: 1, y: 0 };
        state.score = 0;
        state.isRunning = true;
        state.isPaused = false;
        state.gameOver = false;
        state.lastTime = 0;
        state.accumulator = 0;
        state.particles = [];
        state.foodPulse = 0;
        state.foodPulseDir = 1;

        updateScoreDisplay();
        overlay.classList.add('hidden');
        pauseIndicator.classList.remove('visible');
        pauseBtn.innerHTML = '⏸️ Pause';

        if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
        state.animationFrame = requestAnimationFrame(gameLoop);
    }

    function togglePause() {
        if (!state.isRunning || state.gameOver) return;
        state.isPaused = !state.isPaused;

        if (state.isPaused) {
            pauseIndicator.classList.add('visible');
            pauseBtn.innerHTML = '▶️ Resume';
        } else {
            pauseIndicator.classList.remove('visible');
            pauseBtn.innerHTML = '⏸️ Pause';
            state.lastTime = 0;
        }
    }

    function restartGame() {
        if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
        startGame();
    }

    // --- Input Handling ---
    function setDirection(x, y) {
        // Prevent 180-degree turns
        if (state.direction.x === -x && state.direction.y === -y) return;
        if (x !== 0 && state.direction.x === x) return;
        if (y !== 0 && state.direction.y === y) return;
        state.nextDirection = { x, y };
    }

    function handleKeyDown(e) {
        switch (e.key) {
            case 'ArrowUp': case 'w': case 'W':
                e.preventDefault();
                setDirection(0, -1);
                break;
            case 'ArrowDown': case 's': case 'S':
                e.preventDefault();
                setDirection(0, 1);
                break;
            case 'ArrowLeft': case 'a': case 'A':
                e.preventDefault();
                setDirection(-1, 0);
                break;
            case 'ArrowRight': case 'd': case 'D':
                e.preventDefault();
                setDirection(1, 0);
                break;
            case ' ':
                e.preventDefault();
                if (state.isRunning && !state.gameOver) {
                    togglePause();
                }
                break;
            case 'r': case 'R':
                e.preventDefault();
                restartGame();
                break;
            case 'Enter':
                if (!state.isRunning || state.gameOver) {
                    startGame();
                }
                break;
        }
    }

    // --- Touch / Swipe ---
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    function handleTouchStart(e) {
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchStartTime = Date.now();
    }

    function handleTouchEnd(e) {
        if (!state.isRunning || state.isPaused) return;

        const touch = e.changedTouches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        const dt = Date.now() - touchStartTime;

        const minSwipe = 30;
        if (dt > 500) return;
        if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

        if (Math.abs(dx) > Math.abs(dy)) {
            setDirection(dx > 0 ? 1 : -1, 0);
        } else {
            setDirection(0, dy > 0 ? 1 : -1);
        }
    }

    // --- Event Listeners ---
    function setupEventListeners() {
        // Keyboard
        document.addEventListener('keydown', handleKeyDown);

        // Touch swipe
        canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
        canvas.addEventListener('touchend', handleTouchEnd, { passive: true });

        // Buttons
        startBtn.addEventListener('click', startGame);
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', restartGame);

        // D-pad buttons
        document.getElementById('btn-up').addEventListener('click', () => setDirection(0, -1));
        document.getElementById('btn-down').addEventListener('click', () => setDirection(0, 1));
        document.getElementById('btn-left').addEventListener('click', () => setDirection(-1, 0));
        document.getElementById('btn-right').addEventListener('click', () => setDirection(1, 0));
        document.getElementById('btn-center').addEventListener('click', togglePause);

        // Difficulty buttons
        diffBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                diffBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.difficulty = btn.dataset.difficulty;
            });
        });

        // Resize
        window.addEventListener('resize', () => {
            resizeCanvas();
            if (!state.isRunning) drawInitialBoard();
        });

        // Prevent scrolling on mobile
        document.addEventListener('touchmove', (e) => {
            if (state.isRunning) e.preventDefault();
        }, { passive: false });
    }

    // --- roundRect polyfill ---
    if (!ctx.roundRect) {
        CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
            if (typeof r === 'number') r = [r, r, r, r];
            const [tl, tr, br, bl] = r;
            this.moveTo(x + tl, y);
            this.lineTo(x + w - tr, y);
            this.quadraticCurveTo(x + w, y, x + w, y + tr);
            this.lineTo(x + w, y + h - br);
            this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
            this.lineTo(x + bl, y + h);
            this.quadraticCurveTo(x, y + h, x, y + h - bl);
            this.lineTo(x, y + tl);
            this.quadraticCurveTo(x, y, x + tl, y);
            this.closePath();
            return this;
        };
    }

    // --- Start ---
    init();
})();
