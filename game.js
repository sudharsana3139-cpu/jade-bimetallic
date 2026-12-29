// Game configuration and environment setup
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_CONFIG = {
    width: canvas.width,
    height: canvas.height,
    skyTop: "#0b131e",
    skyBottom: "#172a3a",
    stoneBase: "#3b4252",
    stoneDark: "#2e3440",
    stoneLight: "#4c566a",
    jadeMain: "#2ec4b6",
    jadeDark: "#1b7a72",
    jadeLight: "#7bf1a8",
    thermalGlow: "#ff9f1c",
    thermalCore: "#ff5400",
    circuitGlow: "#00f5d4"
};

const PHYSICS = {
    moveSpeed: 280,
    jumpForce: -520,
    gravity: 1350,
    maxFallSpeed: 750
};

// Player character
const player = {
    x: 120,
    y: 456,
    width: 28,
    height: 44,
    vx: 0,
    vy: 0,
    facing: 1, // 1 = right, -1 = left
    isGrounded: true
};

// Game objects: Jade tablets
const jadeTablets = [
    { x: 160, y: 372, width: 18, height: 24, collected: false },
    { x: 471, y: 292, width: 18, height: 24, collected: false },
    { x: 471, y: 102, width: 18, height: 24, collected: false }
];

const HEAT_CONFIG = {
    min: 0,
    max: 100,
    adjustRate: 45
};

const windState = {
    state: "calm", // "calm" | "warning" | "gust"
    timer: 3.0,
    direction: 1,  // 1 = right, -1 = left
    intensity: 240
};
const exitPortal = {
    x: 455,
    y: 82,
    width: 50,
    height: 48
};

const levelConfig = {
    number: 1,
    name: "Imperial Terrace Gardens",
    crackingCounterweights: false,
    windGusts: false,
    completed: false
};

// Game objects: Bimetallic thermal strips (Two-node bimetallic assembly for Level 1)
const thermalStrips = [
    { x: 262, y: 444, width: 40, height: 8, heat: 30, threshold: 70, bend: 0.3, linkedPlatformIndex: 1, linkedLatchIndex: 0 },
    { x: 658, y: 444, width: 40, height: 8, heat: 30, threshold: 70, bend: 0.3, linkedPlatformIndex: 2, linkedLatchIndex: 1 }
];

// Game objects: Circuit latches
const circuitLatches = [
    { x: 160, y: 204, width: 24, height: 16, active: false, flashTimer: 0 },
    { x: 770, y: 204, width: 24, height: 16, active: false, flashTimer: 0 },
    { x: 468, y: 114, width: 24, height: 16, active: false, flashTimer: 0 }
];

// Game objects: Lightweight tokens
const lightweightTokens = [
    { x: 200, y: 360, vx: 0, vy: 0, radius: 8, isGrounded: false, carried: false },
    { x: 760, y: 360, vx: 0, vy: 0, radius: 8, isGrounded: false, carried: false },
    { x: 220, y: 180, vx: 0, vy: 0, radius: 8, isGrounded: false, carried: false },
    { x: 740, y: 180, vx: 0, vy: 0, radius: 8, isGrounded: false, carried: false }
];

// Game objects: Stone counterweights (cracking hazards when levelConfig.crackingCounterweights is true)
const stoneCounterweights = [
    { x: 540, y: 284, baseX: 540, baseY: 284, width: 32, height: 36, vx: 0, vy: 0, state: "idle", timer: 2.0, crackLevel: 0 },
    { x: 800, y: 464, baseX: 800, baseY: 464, width: 36, height: 36, vx: 0, vy: 0, state: "idle", timer: 3.5, crackLevel: 0 }
];

// Environmental objects (jade lanterns)
const environmentalObjects = [
    { type: "lantern", x: 95, y: 374 },
    { type: "lantern", x: 855, y: 374 },
    { type: "lantern", x: 375, y: 294 }
];

// Single-screen 2D platformer layout
const platforms = [
    // Ground floor
    { x: 0, y: 500, baseY: 500, width: 960, height: 40, lift: 0 },
    // Lower-left and lower-right platforms (bend-driven)
    { x: 80, y: 400, baseY: 400, width: 180, height: 20, lift: 40 },
    { x: 700, y: 400, baseY: 400, width: 180, height: 20, lift: 40 },
    // Mid-screen central platform (bend-driven)
    { x: 360, y: 320, baseY: 320, width: 240, height: 20, lift: 50 },
    // Upper-left and upper-right platforms
    { x: 140, y: 220, baseY: 220, width: 160, height: 20, lift: 0 },
    { x: 660, y: 220, baseY: 220, width: 160, height: 20, lift: 0 },
    // High center platform
    { x: 410, y: 130, baseY: 130, width: 140, height: 20, lift: 0 }
];

const gameState = {
    lastTime: 0,
    elapsedTime: 0,
    isRunning: false,
    screen: "start", // "start" | "instructions" | "playing" | "paused" | "transition" | "gameover" | "victory"
    keys: {},
    jadeTabletsCollected: 0,
    carriedToken: null,
    stageOverwhelmed: false
};

// Input listeners
window.addEventListener("keydown", (event) => {
    if (!event.repeat) {
        handleMenuInput(event.code);
    }
    gameState.keys[event.code] = true;
});

/**
 * Handle menu, pause, transition, and instant restart keyboard inputs.
 * @param {string} code
 */
function handleMenuInput(code) {
    if (gameState.screen === "start") {
        if (code === "Enter" || code === "Space") {
            loadLevel(1);
            gameState.screen = "playing";
        } else if (code === "KeyI") {
            gameState.screen = "instructions";
        }
        return;
    }

    if (gameState.screen === "instructions") {
        if (code === "Escape" || code === "KeyB" || code === "Enter") {
            gameState.screen = "start";
        }
        return;
    }

    if (gameState.screen === "playing") {
        if (code === "KeyF") handleTokenInteraction();
        if (code === "KeyR") resetStage();
        if (code === "Digit1") loadLevel(1);
        if (code === "Digit2") loadLevel(2);
        if (code === "KeyP" || code === "Escape") gameState.screen = "paused";
        return;
    }

    if (gameState.screen === "paused") {
        if (code === "KeyP" || code === "Escape") gameState.screen = "playing";
        if (code === "KeyR") {
            resetStage();
            gameState.screen = "playing";
        }
        if (code === "KeyM") gameState.screen = "start";
        return;
    }

    if (gameState.screen === "transition") {
        if (code === "Enter" || code === "Space") {
            loadLevel(2);
            gameState.screen = "playing";
        }
        return;
    }

    if (gameState.screen === "gameover" || gameState.screen === "victory") {
        if (code === "KeyR") {
            loadLevel(gameState.screen === "victory" ? 1 : levelConfig.number);
            gameState.screen = "playing";
        }
        if (code === "KeyM") gameState.screen = "start";
    }
}

window.addEventListener("keyup", (event) => {
    gameState.keys[event.code] = false;
});

/**
 * Update game logic.
 * @param {number} deltaTime - Time elapsed since last frame in seconds.
 */
/**
 * Check AABB overlap between two rectangles.
 */
function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

/**
 * Return all solid rectangular obstacles (platforms + stone counterweights).
 */
function getSolidObstacles() {
    return [...platforms, ...stoneCounterweights];
}

/**
 * Update player movement, gravity, jumping, and solid collisions.
 * @param {number} dt - Clamped delta time in seconds.
 */
function updatePlayer(dt) {
    const moveLeft = gameState.keys["ArrowLeft"] || gameState.keys["KeyA"];
    const moveRight = gameState.keys["ArrowRight"] || gameState.keys["KeyD"];
    const jumpPressed =
        gameState.keys["Space"] ||
        gameState.keys["ArrowUp"] ||
        gameState.keys["KeyW"];

    // Horizontal movement
    if (moveLeft && !moveRight) {
        player.vx = -PHYSICS.moveSpeed;
        player.facing = -1;
    } else if (moveRight && !moveLeft) {
        player.vx = PHYSICS.moveSpeed;
        player.facing = 1;
    } else {
        player.vx = 0;
    }

    // Jumping
    if (jumpPressed && player.isGrounded) {
        player.vy = PHYSICS.jumpForce;
        player.isGrounded = false;
    }

    // Apply gravity
    player.vy = Math.min(player.vy + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);

    // Move horizontally and resolve X collisions
    player.x += player.vx * dt;
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > GAME_CONFIG.width) {
        player.x = GAME_CONFIG.width - player.width;
    }

    const solids = getSolidObstacles();

    for (const obstacle of solids) {
        if (rectsOverlap(player, obstacle)) {
            if (player.vx > 0) {
                player.x = obstacle.x - player.width;
            } else if (player.vx < 0) {
                player.x = obstacle.x + obstacle.width;
            }
        }
    }

    // Move vertically and resolve Y collisions
    player.y += player.vy * dt;
    player.isGrounded = false;

    for (const obstacle of solids) {
        if (rectsOverlap(player, obstacle)) {
            if (player.vy > 0) {
                // Landing on top of obstacle
                player.y = obstacle.y - player.height;
                player.vy = 0;
                player.isGrounded = true;
            } else if (player.vy < 0) {
                // Hitting underside of obstacle
                player.y = obstacle.y + obstacle.height;
                player.vy = 0;
            }
        }
    }

    // Allow player to stand on thermal strips
    for (const strip of thermalStrips) {
        if (player.vy >= 0 && rectsOverlap(player, strip)) {
            player.y = strip.y - player.height;
            player.vy = 0;
            player.isGrounded = true;
        }
    }
}

let audioCtx = null;

/**
 * Play synthesized audio feedback for circuit latch activation/deactivation.
 * @param {boolean} activated
 */
function playLatchSound(activated) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = activated ? "sine" : "triangle";
    osc.frequency.setValueAtTime(activated ? 523.25 : 261.63, now);
    if (activated) {
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
    } else {
        osc.frequency.exponentialRampToValueAtTime(196.0, now + 0.12);
    }

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
}

/**
 * Update jade tablet collection, heat adjustment, and bimetallic strip bending.
 * @param {number} dt - Clamped delta time in seconds.
 */
function updateBimetallicSystem(dt) {
    for (const tablet of jadeTablets) {
        if (!tablet.collected && rectsOverlap(player, tablet)) {
            tablet.collected = true;
            gameState.jadeTabletsCollected += 1;
        }
    }

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const heatUp = gameState.keys["KeyE"];
    const coolDown = gameState.keys["KeyQ"];

    for (const strip of thermalStrips) {
        const sx = strip.x + strip.width / 2;
        const sy = strip.y + strip.height / 2;
        const isNearby = Math.hypot(px - sx, py - sy) <= 64;

        if (isNearby) {
            if (heatUp) {
                strip.heat = Math.min(HEAT_CONFIG.max, strip.heat + HEAT_CONFIG.adjustRate * dt);
            }
            if (coolDown) {
                strip.heat = Math.max(HEAT_CONFIG.min, strip.heat - HEAT_CONFIG.adjustRate * dt);
            }
        }

        const targetBend = (strip.heat - HEAT_CONFIG.min) / (HEAT_CONFIG.max - HEAT_CONFIG.min);
        strip.bend += (targetBend - strip.bend) * Math.min(1, dt * 8);

        // Drive connected platform position
        if (strip.linkedPlatformIndex !== null && platforms[strip.linkedPlatformIndex]) {
            const plat = platforms[strip.linkedPlatformIndex];
            const prevY = plat.y;
            plat.y = plat.baseY - strip.bend * plat.lift;
            const dy = plat.y - prevY;

            // Carry player if standing on this platform
            if (
                player.isGrounded &&
                player.x + player.width > plat.x &&
                player.x < plat.x + plat.width &&
                Math.abs(player.y + player.height - prevY) <= 4
            ) {
                player.y += dy;
            }
        }

        // Drive connected circuit latch state at exact heat threshold (±2°)
        if (strip.linkedLatchIndex !== null && circuitLatches[strip.linkedLatchIndex]) {
            const latch = circuitLatches[strip.linkedLatchIndex];
            const isExactThreshold = Math.abs(strip.heat - strip.threshold) <= 2;
            if (latch.active !== isExactThreshold) {
                latch.active = isExactThreshold;
                if (isExactThreshold) {
                    latch.flashTimer = 0.6;
                }
                playLatchSound(isExactThreshold);
            }
        }
    }

    for (const latch of circuitLatches) {
        if (latch.flashTimer > 0) {
            latch.flashTimer = Math.max(0, latch.flashTimer - dt);
        }
    }

    const requiredNodes = levelConfig.number === 1 ? 2 : circuitLatches.length;
    const objectivesComplete = circuitLatches.slice(0, requiredNodes).every((l) => l.active);
    if (objectivesComplete && rectsOverlap(player, exitPortal)) {
        levelConfig.completed = true;
        gameState.screen = levelConfig.number === 1 ? "transition" : "victory";
    }
}

/**
 * Pick up a nearby lightweight token or toss the currently carried token.
 */
function handleTokenInteraction() {
    if (gameState.carriedToken) {
        const token = gameState.carriedToken;
        token.carried = false;
        token.vx = player.facing * 180 + player.vx * 0.4;
        token.vy = -180;
        token.isGrounded = false;
        gameState.carriedToken = null;
        return;
    }

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const token of lightweightTokens) {
        const dist = Math.hypot(px - token.x, py - token.y);
        if (dist <= 48) {
            token.carried = true;
            token.vx = 0;
            token.vy = 0;
            gameState.carriedToken = token;
            break;
        }
    }
}

/**
 * Update lightweight tokens: carrying, gravity, thermal updrafts, and platform collisions.
 * @param {number} dt - Clamped delta time in seconds.
 */
function updateTokens(dt) {
    const updraftZones = [
        { x: 250, width: 64, topY: 160, bottomY: 460 },
        { x: 646, width: 64, topY: 160, bottomY: 460 }
    ];

    for (const token of lightweightTokens) {
        if (token.carried) {
            token.x = player.x + player.width / 2 + player.facing * 16;
            token.y = player.y + 8;
            continue;
        }

        // Light gravity
        token.vy += PHYSICS.gravity * 0.45 * dt;

        // Environmental force: thermal chamber updrafts lift lightweight tokens
        for (const zone of updraftZones) {
            if (
                token.x >= zone.x &&
                token.x <= zone.x + zone.width &&
                token.y >= zone.topY &&
                token.y <= zone.bottomY
            ) {
                token.vy -= 820 * dt;
            }
        }

        token.vy = Math.max(-280, Math.min(token.vy, 400));

        // Horizontal movement & damping
        token.x += token.vx * dt;
        token.vx *= token.isGrounded ? 0.85 : 0.98;

        if (token.x - token.radius < 0) {
            token.x = token.radius;
            token.vx *= -0.5;
        } else if (token.x + token.radius > GAME_CONFIG.width) {
            token.x = GAME_CONFIG.width - token.radius;
            token.vx *= -0.5;
        }

        // Vertical movement & solid obstacle landing (platforms + counterweights)
        token.y += token.vy * dt;
        token.isGrounded = false;

        for (const obstacle of getSolidObstacles()) {
            if (
                token.x + token.radius > obstacle.x &&
                token.x - token.radius < obstacle.x + obstacle.width &&
                token.y + token.radius > obstacle.y &&
                token.y - token.radius < obstacle.y + obstacle.height
            ) {
                if (token.vy > 0) {
                    token.y = obstacle.y - token.radius;
                    token.vy = Math.abs(token.vy) > 60 ? -token.vy * 0.35 : 0;
                    token.isGrounded = true;
                } else if (token.vy < 0) {
                    token.y = obstacle.y + obstacle.height + token.radius;
                    token.vy = 0;
                }
            }
        }
    }
}

/**
 * Switch between Level 1 (2-node intro) and Level 2 (3-node advanced assembly + hazards).
 * @param {number} levelNum
 */
function loadLevel(levelNum) {
    levelConfig.number = levelNum;
    levelConfig.name = levelNum === 1 ? "Imperial Terrace Gardens" : "Wind-Swept Upper Terraces";
    levelConfig.crackingCounterweights = levelNum >= 2;
    levelConfig.windGusts = levelNum >= 2;
    levelConfig.completed = false;
    windState.state = "calm";
    windState.timer = 2.5;

    thermalStrips.length = 0;
    if (levelNum === 1) {
        thermalStrips.push(
            { x: 262, y: 444, width: 40, height: 8, heat: 30, threshold: 70, bend: 0.3, linkedPlatformIndex: 1, linkedLatchIndex: 0 },
            { x: 658, y: 444, width: 40, height: 8, heat: 30, threshold: 70, bend: 0.3, linkedPlatformIndex: 2, linkedLatchIndex: 1 }
        );
    } else {
        // Advanced 3-node bimetallic assembly with distinct heat thresholds
        thermalStrips.push(
            { x: 262, y: 444, width: 40, height: 8, heat: 20, threshold: 55, bend: 0.2, linkedPlatformIndex: 1, linkedLatchIndex: 0 },
            { x: 658, y: 444, width: 40, height: 8, heat: 20, threshold: 70, bend: 0.2, linkedPlatformIndex: 2, linkedLatchIndex: 1 },
            { x: 440, y: 312, width: 40, height: 8, heat: 20, threshold: 85, bend: 0.2, linkedPlatformIndex: 3, linkedLatchIndex: 2 }
        );
    }

    for (const latch of circuitLatches) {
        latch.active = false;
        latch.flashTimer = 0;
    }

    resetStage();
}

/**
 * Update periodic wind gusts with timing variations and push lightweight tokens.
 * @param {number} dt - Clamped delta time in seconds.
 */
function updateWindGusts(dt) {
    if (!levelConfig.windGusts) return;

    windState.timer -= dt;

    if (windState.state === "calm" && windState.timer <= 0) {
        windState.state = "warning";
        windState.timer = 1.4;
        windState.direction = Math.random() < 0.5 ? -1 : 1;
        windState.intensity = 200 + Math.random() * 140;
    } else if (windState.state === "warning" && windState.timer <= 0) {
        windState.state = "gust";
        windState.timer = 2.0 + Math.random() * 1.5;
    } else if (windState.state === "gust") {
        // Push uncarried lightweight tokens off unguarded ledges
        for (const token of lightweightTokens) {
            if (!token.carried) {
                token.vx += windState.direction * windState.intensity * dt;
            }
        }
        if (windState.timer <= 0) {
            windState.state = "calm";
            windState.timer = 2.5 + Math.random() * 2.5;
        }
    }
}
/**
 * Reset player, counterweights, and stage failure state.
 */
function resetStage() {
    player.x = 120;
    player.y = 456;
    player.vx = 0;
    player.vy = 0;
    gameState.stageOverwhelmed = false;

    for (const cw of stoneCounterweights) {
        cw.x = cw.baseX;
        cw.y = cw.baseY;
        cw.vx = 0;
        cw.vy = 0;
        cw.state = "idle";
        cw.timer = 2.5;
        cw.crackLevel = 0;
    }
}

/**
 * Update cracking stone counterweights: movement patterns, warnings, and overwhelm failure.
 * @param {number} dt - Clamped delta time in seconds.
 */
function updateCounterweights(dt) {
    if (!levelConfig.crackingCounterweights) return;

    for (const cw of stoneCounterweights) {
        cw.timer -= dt;

        if (cw.state === "idle" && cw.timer <= 0) {
            cw.state = "warning";
            cw.timer = 1.2;
        } else if (cw.state === "warning" && cw.timer <= 0) {
            cw.state = "moving";
            cw.vy = 220;
            cw.timer = 1.5;
        } else if (cw.state === "moving") {
            cw.y += cw.vy * dt;
            if (cw.y + cw.height >= 500) {
                cw.y = 500 - cw.height;
                cw.vy = -120;
                cw.crackLevel = Math.min(3, cw.crackLevel + 1);
            } else if (cw.y <= cw.baseY) {
                cw.y = cw.baseY;
                cw.vy = 0;
                cw.state = "idle";
                cw.timer = 2.5;
            }

            if (rectsOverlap(player, cw)) {
                gameState.stageOverwhelmed = true;
            }
        }
    }

    // Failure condition: counterweights crack and overwhelm the stage
    const totalCracks = stoneCounterweights.reduce((sum, cw) => sum + cw.crackLevel, 0);
    if (totalCracks >= stoneCounterweights.length * 3) {
        gameState.stageOverwhelmed = true;
    }

    if (gameState.stageOverwhelmed) {
        gameState.screen = "gameover";
    }
}

function update(deltaTime) {
    const dt = Math.min(deltaTime, 0.05);
    if (gameState.screen !== "playing") return;

    gameState.elapsedTime += dt;
    updatePlayer(dt);
    updateBimetallicSystem(dt);
    updateTokens(dt);
    updateCounterweights(dt);
    updateWindGusts(dt);
}

/**
 * Draw twilight sky and distant imperial terrace silhouettes.
 */
function renderBackground() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_CONFIG.height);
    skyGrad.addColorStop(0, GAME_CONFIG.skyTop);
    skyGrad.addColorStop(1, GAME_CONFIG.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

    // Distant misty mountains & pagoda silhouettes
    ctx.fillStyle = "rgba(15, 28, 42, 0.7)";
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.lineTo(0, 320);
    ctx.lineTo(140, 260);
    ctx.lineTo(280, 340);
    ctx.lineTo(480, 230);
    ctx.lineTo(680, 330);
    ctx.lineTo(840, 250);
    ctx.lineTo(960, 310);
    ctx.lineTo(960, 500);
    ctx.closePath();
    ctx.fill();
}

/**
 * Draw glowing bimetallic circuit traces and nodes in the background.
 */
function renderCircuitStructures() {
    const pulse = 0.55 + 0.35 * Math.sin(gameState.elapsedTime * 2.5);
    ctx.strokeStyle = `rgba(0, 245, 212, ${pulse * 0.45})`;
    ctx.fillStyle = `rgba(0, 245, 212, ${pulse * 0.8})`;
    ctx.lineWidth = 2;

    const traces = [
        [[120, 500], [120, 440], [170, 440], [170, 400]],
        [[840, 500], [840, 440], [790, 440], [790, 400]],
        [[480, 500], [480, 360], [420, 360], [420, 320]],
        [[480, 320], [480, 180], [450, 180], [450, 130]],
        [[220, 220], [220, 160], [340, 160], [340, 130]]
    ];

    for (const path of traces) {
        ctx.beginPath();
        ctx.moveTo(path[0][0], path[0][1]);
        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i][0], path[i][1]);
        }
        ctx.stroke();

        // Circuit nodes at endpoints
        const end = path[path.length - 1];
        ctx.beginPath();
        ctx.arc(end[0], end[1], 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

/**
 * Draw decorative carved stone pillars with jade rings.
 */
function renderDecorativePillars() {
    const pillarXs = [60, 310, 620, 880];
    for (const x of pillarXs) {
        // Main stone shaft
        ctx.fillStyle = GAME_CONFIG.stoneDark;
        ctx.fillRect(x, 120, 24, 380);
        ctx.fillStyle = GAME_CONFIG.stoneLight;
        ctx.fillRect(x + 4, 120, 6, 380);

        // Jade bands
        ctx.fillStyle = GAME_CONFIG.jadeDark;
        ctx.fillRect(x - 2, 160, 28, 8);
        ctx.fillRect(x - 2, 340, 28, 8);
        ctx.fillRect(x - 4, 488, 32, 12);
    }
}

/**
 * Draw thermal chambers with warm glow and rising heat particles.
 */
function renderThermalChambers() {
    const chambers = [
        { x: 250, y: 452, w: 64, h: 48 },
        { x: 646, y: 452, w: 64, h: 48 }
    ];

    for (const c of chambers) {
        // Stone housing
        ctx.fillStyle = GAME_CONFIG.stoneDark;
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeStyle = GAME_CONFIG.jadeDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x, c.y, c.w, c.h);

        // Glowing thermal core
        const glow = 0.6 + 0.3 * Math.sin(gameState.elapsedTime * 4 + c.x);
        const grad = ctx.createRadialGradient(
            c.x + c.w / 2, c.y + c.h / 2, 4,
            c.x + c.w / 2, c.y + c.h / 2, 32
        );
        grad.addColorStop(0, `rgba(255, 159, 28, ${glow})`);
        grad.addColorStop(1, "rgba(255, 84, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(c.x + 6, c.y + 6, c.w - 12, c.h - 12);

        // Chamber grate bars
        ctx.fillStyle = "#1e222a";
        for (let gx = c.x + 12; gx < c.x + c.w - 8; gx += 12) {
            ctx.fillRect(gx, c.y + 8, 4, c.h - 14);
        }

        // Rising steam/heat wisps
        ctx.fillStyle = "rgba(255, 190, 110, 0.25)";
        for (let i = 0; i < 3; i++) {
            const offset = ((gameState.elapsedTime * 28 + i * 18) % 45);
            const wx = c.x + 16 + i * 16 + Math.sin(gameState.elapsedTime * 3 + i) * 4;
            const wy = c.y - offset;
            ctx.beginPath();
            ctx.arc(wx, wy, 4 - offset * 0.05, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

/**
 * Draw imperial jade structures (archway & pagoda eaves).
 */
function renderJadeStructures() {
    // Upper center jade pavilion roof
    ctx.fillStyle = GAME_CONFIG.jadeDark;
    ctx.beginPath();
    ctx.moveTo(370, 95);
    ctx.lineTo(480, 55);
    ctx.lineTo(590, 95);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = GAME_CONFIG.jadeMain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(360, 96);
    ctx.quadraticCurveTo(480, 68, 600, 96);
    ctx.stroke();

    // Jade support struts
    ctx.fillStyle = GAME_CONFIG.jadeMain;
    ctx.fillRect(422, 95, 8, 35);
    ctx.fillRect(530, 95, 8, 35);
}

/**
 * Draw imperial garden plants (bamboo stalks and terrace shrubs).
 */
function renderGardenPlants() {
    const bambooClusters = [24, 920];
    for (const bx of bambooClusters) {
        ctx.strokeStyle = "#2a9d8f";
        ctx.lineWidth = 4;
        for (let i = 0; i < 2; i++) {
            const x = bx + i * 10;
            ctx.beginPath();
            ctx.moveTo(x, 500);
            ctx.lineTo(x + Math.sin(gameState.elapsedTime + i) * 2, 340);
            ctx.stroke();

            // Bamboo leaves
            ctx.fillStyle = "#52b788";
            ctx.beginPath();
            ctx.ellipse(x + 6, 370, 8, 3, -0.4, 0, Math.PI * 2);
            ctx.ellipse(x - 6, 410, 8, 3, 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Terrace shrubs on platforms
    const shrubs = [
        { x: 100, y: 400 },
        { x: 840, y: 400 },
        { x: 380, y: 320 },
        { x: 165, y: 220 },
        { x: 785, y: 220 }
    ];
    for (const s of shrubs) {
        ctx.fillStyle = "#2d6a4f";
        ctx.beginPath();
        ctx.arc(s.x, s.y - 6, 10, Math.PI, 0);
        ctx.arc(s.x + 12, s.y - 5, 8, Math.PI, 0);
        ctx.fill();
    }
}

/**
 * Draw ancient stone platforms with jade trim and mortar details.
 */
function renderPlatforms() {
    for (const platform of platforms) {
        // Stone body
        ctx.fillStyle = GAME_CONFIG.stoneBase;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Mortar block lines
        ctx.strokeStyle = GAME_CONFIG.stoneDark;
        ctx.lineWidth = 1;
        for (let bx = platform.x + 32; bx < platform.x + platform.width; bx += 32) {
            ctx.beginPath();
            ctx.moveTo(bx, platform.y);
            ctx.lineTo(bx, platform.y + platform.height);
            ctx.stroke();
        }

        // Jade top trim
        ctx.fillStyle = GAME_CONFIG.jadeMain;
        ctx.fillRect(platform.x, platform.y, platform.width, 4);
    }
}

/**
 * Draw environmental objects (jade lanterns).
 */
function renderEnvironmentalObjects() {
    for (const obj of environmentalObjects) {
        if (obj.type === "lantern") {
            ctx.fillStyle = GAME_CONFIG.stoneDark;
            ctx.fillRect(obj.x - 2, obj.y + 14, 16, 12);
            ctx.fillStyle = GAME_CONFIG.jadeLight;
            ctx.fillRect(obj.x, obj.y, 12, 14);
            ctx.fillStyle = GAME_CONFIG.jadeDark;
            ctx.fillRect(obj.x - 3, obj.y - 4, 18, 4);
        }
    }
}

/**
 * Draw jade tablets with glowing inscriptions.
 */
function renderJadeTablets() {
    const bob = Math.sin(gameState.elapsedTime * 3) * 3;
    for (const tablet of jadeTablets) {
        if (tablet.collected) continue;
        const y = tablet.y + bob;
        ctx.fillStyle = GAME_CONFIG.jadeMain;
        ctx.fillRect(tablet.x, y, tablet.width, tablet.height);
        ctx.strokeStyle = GAME_CONFIG.jadeLight;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tablet.x, y, tablet.width, tablet.height);

        // Glowing glyph line
        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.fillRect(tablet.x + 5, y + 6, 8, 2);
        ctx.fillRect(tablet.x + 5, y + 11, 8, 2);
        ctx.fillRect(tablet.x + 5, y + 16, 5, 2);
    }
}

/**
 * Draw bimetallic thermal strips with smooth bending animation.
 */
function renderThermalStrips() {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const strip of thermalStrips) {
        const curve = strip.bend * 16;
        const midX = strip.x + strip.width / 2;
        const thresholdReached = strip.heat >= strip.threshold;

        // Top metal layer (expands/glows when threshold is reached)
        ctx.strokeStyle = thresholdReached ? GAME_CONFIG.thermalGlow : "#94a3b8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(strip.x, strip.y + 2);
        ctx.quadraticCurveTo(midX, strip.y + 2 - curve, strip.x + strip.width, strip.y + 2);
        ctx.stroke();

        // Bottom jade-brass layer
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(strip.x, strip.y + 6);
        ctx.quadraticCurveTo(midX, strip.y + 6 - curve, strip.x + strip.width, strip.y + 6);
        ctx.stroke();

        // Interaction prompt & heat gauge when player is nearby
        const dist = Math.hypot(px - midX, py - (strip.y + 4));
        if (dist <= 64) {
            const barW = 56;
            const barH = 6;
            const barX = midX - barW / 2;
            const barY = strip.y - 26 - curve * 0.5;

            // Gauge background (min to max)
            ctx.fillStyle = "rgba(11, 19, 30, 0.85)";
            ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

            // Current heat fill
            const fillRatio = (strip.heat - HEAT_CONFIG.min) / (HEAT_CONFIG.max - HEAT_CONFIG.min);
            ctx.fillStyle = thresholdReached ? GAME_CONFIG.jadeLight : GAME_CONFIG.thermalGlow;
            ctx.fillRect(barX, barY, barW * fillRatio, barH);

            // Threshold marker
            const threshX = barX + barW * ((strip.threshold - HEAT_CONFIG.min) / (HEAT_CONFIG.max - HEAT_CONFIG.min));
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(threshX - 1, barY - 2, 2, barH + 4);

            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`[E/Q] ${Math.round(strip.heat)}/${strip.threshold}°`, midX, barY - 10);
        }
    }
}

/**
 * Draw circuit latches with activation glow and pulse feedback.
 */
function renderCircuitLatches() {
    for (const latch of circuitLatches) {
        if (latch.flashTimer > 0) {
            const alpha = latch.flashTimer / 0.6;
            const radius = 16 + (1 - alpha) * 20;
            ctx.strokeStyle = `rgba(0, 245, 212, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(latch.x + latch.width / 2, latch.y + latch.height / 2, radius, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = GAME_CONFIG.stoneDark;
        ctx.fillRect(latch.x, latch.y, latch.width, latch.height);
        ctx.strokeStyle = latch.active ? GAME_CONFIG.circuitGlow : "#475569";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(latch.x, latch.y, latch.width, latch.height);

        ctx.fillStyle = latch.active ? GAME_CONFIG.circuitGlow : "#64748b";
        ctx.fillRect(latch.x + (latch.active ? 12 : 4), latch.y + 4, 8, 8);
    }
}

/**
 * Draw lightweight tokens with pickup prompt.
 */
function renderLightweightTokens() {
    const pulse = 1 + 0.1 * Math.sin(gameState.elapsedTime * 4);
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const token of lightweightTokens) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(token.x, token.y, token.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ca8a04";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (!token.carried && !gameState.carriedToken && Math.hypot(px - token.x, py - token.y) <= 48) {
            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("[F] Carry", token.x, token.y - 16);
        }
    }
}

/**
 * Draw stone counterweights with crack lines and warning glow.
 */
function renderStoneCounterweights() {
    for (const cw of stoneCounterweights) {
        if (cw.state === "warning") {
            const pulse = 0.5 + 0.5 * Math.sin(gameState.elapsedTime * 16);
            ctx.strokeStyle = `rgba(255, 84, 0, ${pulse})`;
            ctx.lineWidth = 3;
            ctx.strokeRect(cw.x - 4, cw.y - 4, cw.width + 8, cw.height + 8);
        }

        ctx.fillStyle = GAME_CONFIG.stoneLight;
        ctx.fillRect(cw.x, cw.y, cw.width, cw.height);
        ctx.strokeStyle = cw.crackLevel > 0 ? "#ef4444" : GAME_CONFIG.stoneDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(cw.x, cw.y, cw.width, cw.height);

        // Crack lines when damaged
        if (cw.crackLevel > 0) {
            ctx.strokeStyle = "#f97316";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cw.x + 6, cw.y + 4);
            ctx.lineTo(cw.x + cw.width / 2, cw.y + cw.height / 2);
            ctx.lineTo(cw.x + cw.width - 6, cw.y + cw.height - 6);
            ctx.stroke();
        }

        // Top iron ring
        ctx.strokeStyle = "#94a3b8";
        ctx.beginPath();
        ctx.arc(cw.x + cw.width / 2, cw.y - 3, 5, 0, Math.PI * 2);
        ctx.stroke();
    }
}

/**
 * Draw the player character.
 */
function renderPlayer() {
    // Body
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(player.x, player.y + 12, player.width, player.height - 12);

    // Jade tunic trim
    ctx.fillStyle = GAME_CONFIG.jadeMain;
    ctx.fillRect(player.x + 2, player.y + 22, player.width - 4, 8);

    // Head
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(player.x + 4, player.y, player.width - 8, 14);

    // Eye / visor indicating facing direction
    ctx.fillStyle = GAME_CONFIG.circuitGlow;
    const eyeX = player.facing === 1 ? player.x + 16 : player.x + 6;
    ctx.fillRect(eyeX, player.y + 5, 6, 4);
}

/**
 * Draw wind gust streaks and warning indicators in Level 2+.
 */
function renderWindGusts() {
    if (!levelConfig.windGusts) return;

    if (windState.state === "warning") {
        const pulse = 0.5 + 0.5 * Math.sin(gameState.elapsedTime * 12);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.textAlign = "right";
        const arrow = windState.direction === 1 ? "WIND INCOMING >>>" : "<<< WIND INCOMING";
        ctx.fillText(arrow, GAME_CONFIG.width - 24, 34);
    } else if (windState.state === "gust") {
        ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const y = 80 + i * 55;
            const offset = ((gameState.elapsedTime * 420 * windState.direction + i * 110) % GAME_CONFIG.width + GAME_CONFIG.width) % GAME_CONFIG.width;
            ctx.beginPath();
            ctx.moveTo(offset, y);
            ctx.lineTo(offset + 50 * windState.direction, y);
            ctx.stroke();
        }
    }
}

/**
 * Draw the designated exit / completion portal on the upper terrace.
 */
function renderExitPortal() {
    const requiredNodes = levelConfig.number === 1 ? 2 : circuitLatches.length;
    const unlocked = circuitLatches.slice(0, requiredNodes).every((l) => l.active);

    ctx.fillStyle = unlocked ? "rgba(0, 245, 212, 0.25)" : "rgba(30, 41, 59, 0.5)";
    ctx.fillRect(exitPortal.x, exitPortal.y, exitPortal.width, exitPortal.height);

    ctx.strokeStyle = unlocked ? GAME_CONFIG.circuitGlow : "#475569";
    ctx.lineWidth = 2;
    ctx.strokeRect(exitPortal.x, exitPortal.y, exitPortal.width, exitPortal.height);

    ctx.fillStyle = unlocked ? GAME_CONFIG.circuitGlow : "#64748b";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(unlocked ? "EXIT" : "LOCKED", exitPortal.x + exitPortal.width / 2, exitPortal.y + 26);
}

/**
 * Draw complete HUD: level progress, tokens, heat/bend status, latches, hazards, and objectives.
 */
function renderHUD() {
    const requiredNodes = levelConfig.number === 1 ? 2 : circuitLatches.length;
    const activeNodes = circuitLatches.slice(0, requiredNodes).filter((l) => l.active).length;
    const remainingObjectives = requiredNodes - activeNodes;
    const carriedCount = gameState.carriedToken ? 1 : 0;

    // Find nearest thermal strip for live heat/threshold/bend readout
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    let nearestStrip = thermalStrips[0];
    let minDist = Infinity;
    for (const strip of thermalStrips) {
        const d = Math.hypot(px - (strip.x + strip.width / 2), py - (strip.y + 4));
        if (d < minDist) {
            minDist = d;
            nearestStrip = strip;
        }
    }

    // Top-left: Level progress, tokens, latches, and objectives
    ctx.fillStyle = "rgba(11, 19, 30, 0.82)";
    ctx.fillRect(16, 16, 380, 74);
    ctx.strokeStyle = GAME_CONFIG.jadeDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, 380, 74);

    ctx.fillStyle = GAME_CONFIG.jadeLight;
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`Level ${levelConfig.number}/2: ${levelConfig.name}`, 28, 32);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(
        `Tablets: ${gameState.jadeTabletsCollected}/${jadeTablets.length}  |  Tokens: ${carriedCount}/${lightweightTokens.length}  |  Latches: ${activeNodes}/${requiredNodes}`,
        28,
        52
    );

    ctx.fillStyle = remainingObjectives === 0 ? GAME_CONFIG.circuitGlow : "#fde047";
    ctx.fillText(
        remainingObjectives === 0
            ? "Objectives Complete! Reach the Jade Exit Portal!"
            : `Remaining Objectives: Activate ${remainingObjectives} latch(es)`,
        28,
        72
    );

    // Top-right: Nearest thermal strip heat, threshold, bend, and hazard warnings
    ctx.fillStyle = "rgba(11, 19, 30, 0.82)";
    ctx.fillRect(GAME_CONFIG.width - 316, 16, 300, 74);
    ctx.strokeStyle = GAME_CONFIG.jadeDark;
    ctx.strokeRect(GAME_CONFIG.width - 316, 16, 300, 74);

    if (nearestStrip) {
        ctx.fillStyle = "#f8fafc";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(
            `Heat: ${Math.round(nearestStrip.heat)}° / Req: ${nearestStrip.threshold}°  |  Bend: ${Math.round(nearestStrip.bend * 100)}%`,
            GAME_CONFIG.width - 304,
            34
        );
    }

    const cwWarning = levelConfig.crackingCounterweights &&
        stoneCounterweights.some((cw) => cw.state === "warning" || cw.state === "moving");
    ctx.fillStyle = cwWarning ? "#fb923c" : "#94a3b8";
    ctx.fillText(
        `Counterweights: ${cwWarning ? "WARNING - MOVING!" : levelConfig.crackingCounterweights ? "Armed" : "Inactive"}`,
        GAME_CONFIG.width - 304,
        54
    );

    const windText = !levelConfig.windGusts
        ? "Wind: Calm (Level 1)"
        : windState.state === "calm"
        ? "Wind: Calm"
        : `${windState.state.toUpperCase()} (${windState.direction === 1 ? "→" : "←"} ${Math.round(windState.intensity)})`;
    ctx.fillStyle = windState.state === "gust" || windState.state === "warning" ? "#38bdf8" : "#94a3b8";
    ctx.fillText(windText, GAME_CONFIG.width - 304, 74);

    // Bottom-left compact controls hint
    ctx.fillStyle = "rgba(11, 19, 30, 0.72)";
    ctx.fillRect(16, GAME_CONFIG.height - 32, 470, 22);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
        "Controls: [A/D] Move  |  [W/Space] Jump  |  [E/Q] Heat/Cool  |  [F] Token  |  [R] Reset",
        24,
        GAME_CONFIG.height - 21
    );

    if (gameState.stageOverwhelmed) {
        ctx.fillStyle = "rgba(11, 19, 30, 0.9)";
        ctx.fillRect(GAME_CONFIG.width / 2 - 220, GAME_CONFIG.height / 2 - 44, 440, 88);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.strokeRect(GAME_CONFIG.width / 2 - 220, GAME_CONFIG.height / 2 - 44, 440, 88);

        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("GAME OVER - Stage Overwhelmed!", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 10);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "14px system-ui, sans-serif";
        ctx.fillText("Press [R] to Restart Stage", GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 20);
    } else if (levelConfig.completed) {
        ctx.fillStyle = "rgba(11, 19, 30, 0.88)";
        ctx.fillRect(GAME_CONFIG.width / 2 - 220, 90, 440, 56);
        ctx.strokeStyle = GAME_CONFIG.circuitGlow;
        ctx.lineWidth = 2;
        ctx.strokeRect(GAME_CONFIG.width / 2 - 220, 90, 440, 56);

        ctx.fillStyle = GAME_CONFIG.circuitGlow;
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        const title =
            levelConfig.number === 1
                ? "Two-Node Bimetallic Assembly Activated!"
                : "Imperial Terrace Finale Complete!";
        ctx.fillText(title, GAME_CONFIG.width / 2, 110);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "12px system-ui, sans-serif";
        const sub =
            levelConfig.number === 1
                ? "Press [Enter] or [2] for Level 2"
                : "All 3 Bimetallic Nodes Synchronized!";
        ctx.fillText(sub, GAME_CONFIG.width / 2, 132);
    }
}

/**
 * Draw full-screen menu, pause, transition, game-over, and victory overlays.
 */
function renderScreenOverlay() {
    if (gameState.screen === "playing") return;

    ctx.fillStyle = "rgba(11, 19, 30, 0.88)";
    ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cx = GAME_CONFIG.width / 2;
    const cy = GAME_CONFIG.height / 2;

    if (gameState.screen === "start") {
        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 36px system-ui, sans-serif";
        ctx.fillText("JADE BIMETALLIC", cx, cy - 60);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("Imperial Terrace Gardens", cx, cy - 20);

        ctx.fillStyle = GAME_CONFIG.circuitGlow;
        ctx.font = "bold 18px system-ui, sans-serif";
        ctx.fillText("Press [Enter] or [Space] to Start", cx, cy + 36);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "14px system-ui, sans-serif";
        ctx.fillText("Press [I] for Instructions", cx, cy + 72);
    } else if (gameState.screen === "instructions") {
        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 28px system-ui, sans-serif";
        ctx.fillText("Instructions", cx, cy - 110);

        const lines = [
            "Move: [A / D] or [Left / Right]   |   Jump: [W / Up / Space]",
            "Heat / Cool Thermal Strips: Hold [E] / [Q] near a strip",
            "Match each strip's exact heat threshold to activate Circuit Latches",
            "Carry / Toss Lightweight Tokens: [F]",
            "Reach the unlocked Jade Exit Portal to clear the level",
            "Pause: [P] or [Esc]   |   Instant Restart: [R]"
        ];
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "15px system-ui, sans-serif";
        lines.forEach((line, i) => ctx.fillText(line, cx, cy - 55 + i * 30));

        ctx.fillStyle = GAME_CONFIG.circuitGlow;
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.fillText("Press [Esc] or [Enter] to Return", cx, cy + 140);
    } else if (gameState.screen === "paused") {
        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 32px system-ui, sans-serif";
        ctx.fillText("PAUSED", cx, cy - 50);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("[P / Esc] Resume   |   [R] Instant Restart   |   [M] Main Menu", cx, cy + 15);
    } else if (gameState.screen === "transition") {
        ctx.fillStyle = GAME_CONFIG.circuitGlow;
        ctx.font = "bold 30px system-ui, sans-serif";
        ctx.fillText("Level 1 Complete!", cx, cy - 45);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("Next: Level 2 - Wind-Swept Upper Terraces", cx, cy);

        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.fillText("Press [Enter] or [Space] to Continue", cx, cy + 48);
    } else if (gameState.screen === "gameover") {
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 32px system-ui, sans-serif";
        ctx.fillText("GAME OVER", cx, cy - 45);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("Cracking stone counterweights overwhelmed the stage.", cx, cy);

        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.fillText("Press [R] for Instant Restart   |   [M] Main Menu", cx, cy + 48);
    } else if (gameState.screen === "victory") {
        ctx.fillStyle = GAME_CONFIG.circuitGlow;
        ctx.font = "bold 32px system-ui, sans-serif";
        ctx.fillText("VICTORY!", cx, cy - 45);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("All 3 Bimetallic Nodes Synchronized in the Imperial Terrace Gardens!", cx, cy);

        ctx.fillStyle = GAME_CONFIG.jadeLight;
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.fillText("Press [R] to Play Again   |   [M] Main Menu", cx, cy + 48);
    }
}

/**
 * Render the game frame.
 */
function render() {
    renderBackground();
    renderCircuitStructures();
    renderDecorativePillars();
    renderThermalChambers();
    renderJadeStructures();
    renderExitPortal();
    renderGardenPlants();
    renderPlatforms();
    renderEnvironmentalObjects();
    renderThermalStrips();
    renderCircuitLatches();
    renderStoneCounterweights();
    renderJadeTablets();
    renderLightweightTokens();
    renderPlayer();
    renderWindGusts();
    renderHUD();
    renderScreenOverlay();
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
