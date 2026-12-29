// Game configuration and environment setup
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_CONFIG = {
    width: canvas.width,
    height: canvas.height,
    backgroundColor: "#181825",
    gridColor: "rgba(255, 255, 255, 0.03)",
    platformColor: "#313244",
    platformTopColor: "#89b4fa"
};

// Single-screen 2D platformer layout
const platforms = [
    // Ground floor
    { x: 0, y: 500, width: 960, height: 40 },
    // Lower-left and lower-right platforms
    { x: 80, y: 400, width: 180, height: 20 },
    { x: 700, y: 400, width: 180, height: 20 },
    // Mid-screen central platform
    { x: 360, y: 320, width: 240, height: 20 },
    // Upper-left and upper-right platforms
    { x: 140, y: 220, width: 160, height: 20 },
    { x: 660, y: 220, width: 160, height: 20 },
    // High center platform
    { x: 410, y: 130, width: 140, height: 20 }
];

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
 * Draw subtle background grid for spatial reference.
 */
function renderBackground() {
    ctx.fillStyle = GAME_CONFIG.backgroundColor;
    ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

    ctx.strokeStyle = GAME_CONFIG.gridColor;
    ctx.lineWidth = 1;
    const gridSize = 40;

    for (let x = gridSize; x < GAME_CONFIG.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_CONFIG.height);
        ctx.stroke();
    }

    for (let y = gridSize; y < GAME_CONFIG.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_CONFIG.width, y);
        ctx.stroke();
    }
}

/**
 * Draw all platforms in the single-screen layout.
 */
function renderPlatforms() {
    for (const platform of platforms) {
        ctx.fillStyle = GAME_CONFIG.platformColor;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Top surface highlight
        ctx.fillStyle = GAME_CONFIG.platformTopColor;
        ctx.fillRect(platform.x, platform.y, platform.width, 4);
    }
}

/**
 * Render the game frame.
 */
function render() {
    renderBackground();
    renderPlatforms();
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
