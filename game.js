// Game state
const game = {
    score: 0,
    missed: 0,
    lives: 3,
    highScore: 0,
    isRunning: false,
    isPaused: false,
    drops: [],
    dropSpeed: 2,
    spawnRate: 1000,
    lastSpawnTime: 0,
    animationId: null,
    spawnIntervalId: null,
    bucket: {
        x: 0,
        y: 0,
        width: 80,
        height: 60,
        element: null
    }
};

// DOM elements
const gameArea = document.getElementById('game-area');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const missedElement = document.getElementById('missed');
const livesElement = document.getElementById('lives');
const feedbackElement = document.getElementById('feedback');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const gameOverScreen = document.getElementById('game-over');
const gameOverTitle = document.getElementById('game-over-title');
const finalScoreElement = document.getElementById('final-score');
const gameOverHighScoreElement = document.getElementById('game-over-high-score');
const playAgainBtn = document.getElementById('play-again-btn');

// Initialize game
function init() {
    // Load high score from localStorage
    loadHighScore();
    
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', togglePause);
    restartBtn.addEventListener('click', restartGame);
    playAgainBtn.addEventListener('click', restartGame);
    
    // Create bucket element
    createBucket();
    
    // Add mouse movement tracking
    gameArea.addEventListener('mousemove', handleMouseMove);
    gameArea.addEventListener('mouseenter', showBucket);
    gameArea.addEventListener('mouseleave', hideBucket);
    
    updateUI();
}

// Load high score from localStorage
function loadHighScore() {
    const savedHighScore = localStorage.getItem('waterGameHighScore');
    if (savedHighScore !== null) {
        game.highScore = parseInt(savedHighScore, 10);
    }
}

// Save high score to localStorage
function saveHighScore() {
    localStorage.setItem('waterGameHighScore', game.highScore.toString());
}

// Create bucket element
function createBucket() {
    const bucket = document.createElement('div');
    bucket.className = 'bucket';
    bucket.style.display = 'none'; // Hidden initially
    gameArea.appendChild(bucket);
    game.bucket.element = bucket;
}

// Handle mouse movement
function handleMouseMove(e) {
    const rect = gameArea.getBoundingClientRect();
    game.bucket.x = e.clientX - rect.left;
    game.bucket.y = e.clientY - rect.top;
    
    if (game.bucket.element) {
        game.bucket.element.style.left = game.bucket.x + 'px';
        game.bucket.element.style.top = game.bucket.y + 'px';
    }
}

// Show bucket when mouse enters game area
function showBucket() {
    if (game.bucket.element) {
        game.bucket.element.style.display = 'block';
    }
}

// Hide bucket when mouse leaves game area
function hideBucket() {
    if (game.bucket.element) {
        game.bucket.element.style.display = 'none';
    }
}

// Start the game
function startGame() {
    if (game.isRunning) return;
    
    game.isRunning = true;
    game.isPaused = false;
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    gameOverScreen.classList.add('hidden');
    
    // Start spawning drops
    game.spawnIntervalId = setInterval(spawnDrop, game.spawnRate);
    
    // Start game loop
    gameLoop();
}

// Toggle pause
function togglePause() {
    if (!game.isRunning) return;
    
    game.isPaused = !game.isPaused;
    pauseBtn.textContent = game.isPaused ? 'Resume' : 'Pause';
    
    if (game.isPaused) {
        clearInterval(game.spawnIntervalId);
    } else {
        game.spawnIntervalId = setInterval(spawnDrop, game.spawnRate);
        gameLoop();
    }
}

// Restart the game
function restartGame() {
    // Clear all drops
    game.drops.forEach(drop => {
        if (drop.element && drop.element.parentNode) {
            drop.element.parentNode.removeChild(drop.element);
        }
    });
    
    // Reset game state
    game.score = 0;
    game.missed = 0;
    game.lives = 3;
    game.drops = [];
    game.isRunning = false;
    game.isPaused = false;
    game.dropSpeed = 2;
    
    // Clear intervals
    if (game.spawnIntervalId) {
        clearInterval(game.spawnIntervalId);
    }
    if (game.animationId) {
        cancelAnimationFrame(game.animationId);
    }
    
    // Reset UI
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    gameOverScreen.classList.add('hidden');
    
    updateUI();
    
    // Start immediately
    startGame();
}

// Spawn a new drop
function spawnDrop() {
    const isGood = Math.random() > 0.3; // 70% chance of good drop
    const gameAreaRect = gameArea.getBoundingClientRect();
    const maxX = gameAreaRect.width - 30; // 30 is drop width
    
    const drop = {
        x: Math.random() * maxX,
        y: -50,
        type: isGood ? 'good' : 'bad',
        element: createDropElement(isGood),
        speed: game.dropSpeed + Math.random() * 1.5,
        collected: false
    };
    
    drop.element.style.left = drop.x + 'px';
    drop.element.style.top = drop.y + 'px';
    
    gameArea.appendChild(drop.element);
    game.drops.push(drop);
}

// Create drop element
function createDropElement(isGood) {
    const dropEl = document.createElement('div');
    dropEl.className = `drop ${isGood ? 'good' : 'bad'}`;
    return dropEl;
}

// Check collision between drop and bucket
function checkBucketCollision(drop) {
    if (!game.bucket.element || drop.collected) return false;
    
    const dropWidth = 30;
    const dropHeight = 40;
    const bucketCatchWidth = game.bucket.width * 0.7; // Catching area is 70% of bucket width
    const bucketCatchHeight = 20; // Top rim of bucket
    
    // Calculate bucket catching area (top of bucket)
    const bucketLeft = game.bucket.x - (game.bucket.width / 2);
    const bucketRight = bucketLeft + bucketCatchWidth;
    const bucketTop = game.bucket.y - (game.bucket.height / 2);
    const bucketBottom = bucketTop + bucketCatchHeight;
    
    // Calculate drop position
    const dropCenterX = drop.x + dropWidth / 2;
    const dropBottom = drop.y + dropHeight;
    
    // Check if drop center is within bucket's horizontal range
    // and drop bottom is within bucket's top catching area
    return dropCenterX >= bucketLeft && 
           dropCenterX <= bucketRight && 
           dropBottom >= bucketTop && 
           dropBottom <= bucketBottom;
}

// Collect a drop
function collectDrop(drop) {
    if (!game.isRunning || game.isPaused || drop.collected) return;
    
    drop.collected = true;
    const index = game.drops.indexOf(drop);
    
    // Add collecting animation
    drop.element.classList.add('collecting');
    
    if (drop.type === 'good') {
        game.score += 10;
        showFeedback('💧 +10', 'good');
        playSound('collect');
    } else {
        game.score -= 20;
        game.lives--;
        showFeedback('☠️ -20', 'bad');
        playSound('bad');
        
        if (game.lives <= 0) {
            endGame();
        }
    }
    
    // Remove drop after animation
    setTimeout(() => {
        if (drop.element && drop.element.parentNode) {
            drop.element.parentNode.removeChild(drop.element);
        }
        const idx = game.drops.indexOf(drop);
        if (idx > -1) {
            game.drops.splice(idx, 1);
        }
    }, 300);
    
    updateUI();
}

// Game loop
function gameLoop() {
    if (!game.isRunning || game.isPaused) return;
    
    const gameAreaRect = gameArea.getBoundingClientRect();
    const groundHeight = 30;
    const maxY = gameAreaRect.height - groundHeight;
    
    // Update all drops
    for (let i = game.drops.length - 1; i >= 0; i--) {
        const drop = game.drops[i];
        
        if (drop.collected) continue;
        
        drop.y += drop.speed;
        
        if (drop.element) {
            drop.element.style.top = drop.y + 'px';
        }
        
        // Check for bucket collision
        if (checkBucketCollision(drop)) {
            collectDrop(drop);
            continue;
        }
        
        // Check if drop hit the ground
        if (drop.y >= maxY) {
            if (drop.type === 'good') {
                game.score -= 5;
                game.missed++;
                showFeedback('Missed! -5', 'missed');
            } else {
                // Bad drop hitting ground is good
                showFeedback('Dodged! 💪', 'good');
            }
            
            // Remove drop
            if (drop.element && drop.element.parentNode) {
                drop.element.parentNode.removeChild(drop.element);
            }
            game.drops.splice(i, 1);
            
            updateUI();
        }
    }
    
    // Gradually increase difficulty
    if (game.score > 0 && game.score % 100 === 0) {
        increaseDifficulty();
    }
    
    game.animationId = requestAnimationFrame(gameLoop);
}

// Increase difficulty
function increaseDifficulty() {
    if (game.dropSpeed < 5) {
        game.dropSpeed += 0.1;
    }
    if (game.spawnRate > 400) {
        game.spawnRate -= 50;
        clearInterval(game.spawnIntervalId);
        game.spawnIntervalId = setInterval(spawnDrop, game.spawnRate);
    }
}

// Show feedback message
function showFeedback(message, type) {
    feedbackElement.textContent = message;
    feedbackElement.className = `feedback ${type} show`;
    
    setTimeout(() => {
        feedbackElement.classList.remove('show');
    }, 800);
}

// Play sound (visual feedback only - no actual audio)
function playSound(type) {
    // Could add Web Audio API here for sound effects
    // For now, just visual feedback
}

// Update UI
function updateUI() {
    scoreElement.textContent = game.score;
    highScoreElement.textContent = game.highScore;
    missedElement.textContent = game.missed;
    
    // Update lives display
    let heartsDisplay = '';
    for (let i = 0; i < game.lives; i++) {
        heartsDisplay += '❤️';
    }
    for (let i = game.lives; i < 3; i++) {
        heartsDisplay += '🖤';
    }
    livesElement.textContent = heartsDisplay;
}

// End game
function endGame() {
    game.isRunning = false;
    game.isPaused = false;
    
    // Clear intervals
    if (game.spawnIntervalId) {
        clearInterval(game.spawnIntervalId);
    }
    if (game.animationId) {
        cancelAnimationFrame(game.animationId);
    }
    
    // Check for new high score
    let isNewHighScore = false;
    if (game.score > game.highScore) {
        game.highScore = game.score;
        saveHighScore();
        isNewHighScore = true;
    }
    
    // Show game over screen
    finalScoreElement.textContent = game.score;
    gameOverHighScoreElement.textContent = game.highScore;
    
    if (isNewHighScore) {
        gameOverTitle.textContent = '🎉 New High Score! 🎉';
        gameOverTitle.style.color = '#FFD700';
    } else {
        gameOverTitle.textContent = 'Game Over!';
        gameOverTitle.style.color = '#2c3e50';
    }
    
    gameOverScreen.classList.remove('hidden');
    updateUI();
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
