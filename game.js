// Game configuration and environment setup
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_CONFIG = {
    width: canvas.width,
    height: canvas.height,
    backgroundColor: "#1e1e2e"
};

const gameState = {
    lastTime: 0,
    isRunning: false,
    keys: {}
};

// Input listeners
window.addEventListener("keydown", (event) => {
    gameState.keys[event.code] = true;
});

window.addEventListener("keyup", (event) => {
    gameState.keys[event.code] = false;
});

/**
 * Update game logic.
 * @param {number} deltaTime - Time elapsed since last frame in seconds.
 */
function update(deltaTime) {
    // Phase 1: Game update logic will be added in future phases
}

/**
 * Render the game frame.
 */
function render() {
    // Clear canvas
    ctx.fillStyle = GAME_CONFIG.backgroundColor;
    ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

    // Placeholder title text
    ctx.fillStyle = "#cdd6f4";
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HTML5 Canvas Game - Phase 1 Ready", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2);
}

/**
 * Main game loop using requestAnimationFrame.
 * @param {DOMHighResTimeStamp} timestamp
 */
function gameLoop(timestamp) {
    if (!gameState.isRunning) return;

    const deltaTime = (timestamp - gameState.lastTime) / 1000;
    gameState.lastTime = timestamp;

    update(deltaTime);
    render();

    requestAnimationFrame(gameLoop);
}

/**
 * Initialize and start the game environment.
 */
function init() {
    gameState.isRunning = true;
    gameState.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

init();
