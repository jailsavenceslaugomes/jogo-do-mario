const elements = {
    board: document.getElementById("gameBoard"),
    mario: document.getElementById("mario"),
    enemy: document.getElementById("enemy"),
    block: document.getElementById("surpriseBlock"),
    coin: document.getElementById("coin"),
    mushroom: document.getElementById("mushroom"),
    extraLife: document.getElementById("extraLife"),
    goal: document.getElementById("goal"),
    timer: document.getElementById("timer"),
    lifes: document.getElementById("lifes"),
    coins: document.getElementById("coins"),
    points: document.getElementById("points"),
    startOverlay: document.getElementById("startOverlay"),
    messageOverlay: document.getElementById("messageOverlay"),
    messageTitle: document.getElementById("messageTitle"),
    messageText: document.getElementById("messageText"),
    buttonStart: document.getElementById("buttonStart"),
    buttonRestart: document.getElementById("buttonRestart")
};

const audio = {
    waiting: new Audio("./audios/audioEsperandoIniciarJogo.mp3"),
    playing: new Audio("./audios/audioMissaoNormal.mp3"),
    hurry: new Audio("./audios/audioMissaoRapido.mp3"),
    timeout: new Audio("./audios/audioTempoAcabando.wav"),
    loseLife: new Audio("./audios/audioPerdeuVida.mp3"),
    gameOver: new Audio("./audios/audioGameOver.mp3"),
    extraLife: new Audio("./audios/audioVidaExtra.wav"),
    coin: new Audio("./audios/audioMoeda.wav"),
    jump: new Audio("./audios/audioPulo.wav"),
    mushroom: new Audio("./audios/audioColetouCogumelo.wav"),
    damage: new Audio("./audios/audioLevouDano.wav"),
    mission: new Audio("./audios/audioCompletouMissao.mp3")
};

const FLOOR_HEIGHT = 86;
const MARIO_WIDTH = 78;
const MARIO_HEIGHT = 92;
const ENEMY_SIZE = 84;
const BLOCK_SIZE = { width: 78, height: 60 };
const BLOCK_OFFSET_X = 0.48;
const BLOCK_OFFSET_Y = 248;
const GRAVITY = 0.85;
const JUMP_FORCE = 15.5;
const MOVE_SPEED = 5.5;
const TIMER_START = 60;
const ITEM_TYPES = ["coin", "mushroom", "extraLife"];

const state = {
    running: false,
    finished: false,
    keys: { left: false, right: false },
    mario: {
        x: 92,
        y: FLOOR_HEIGHT,
        vx: 0,
        vy: 0,
        width: MARIO_WIDTH,
        height: MARIO_HEIGHT,
        facing: "right",
        jumping: false,
        invulnerableUntil: 0
    },
    enemy: {
        x: 0,
        y: FLOOR_HEIGHT - 2,
        width: ENEMY_SIZE,
        height: ENEMY_SIZE,
        speed: 2.1
    },
    block: {
        x: 0,
        y: BLOCK_OFFSET_Y,
        width: BLOCK_SIZE.width,
        height: BLOCK_SIZE.height,
        cooldown: false
    },
    item: {
        type: null,
        x: 0,
        y: 0,
        width: 60,
        height: 60,
        visible: false,
        spawnOriginY: 0,
        revealProgress: 0,
        velocityX: 0
    },
    score: 0,
    coins: 0,
    lifes: 3,
    timer: TIMER_START,
    timerId: null,
    animationId: null,
    lastFrame: 0
};

audio.waiting.loop = true;
audio.playing.loop = true;
audio.hurry.loop = true;

function safePlay(sound, resetTime = true) {
    if (resetTime) {
        sound.currentTime = 0;
    }

    sound.play().catch(() => {});
}

function stopSound(sound) {
    sound.pause();
    sound.currentTime = 0;
}

function stopAllGameAudio() {
    Object.values(audio).forEach((sound) => {
        sound.pause();
    });
}

function updateHud() {
    elements.timer.textContent = String(state.timer).padStart(2, "0");
    elements.lifes.textContent = String(state.lifes);
    elements.coins.textContent = String(state.coins);
    elements.points.textContent = String(state.score);
}

function boardWidth() {
    return elements.board.clientWidth;
}

function boardHeight() {
    return elements.board.clientHeight;
}

function placeBlock() {
    const x = Math.max(220, Math.round(boardWidth() * BLOCK_OFFSET_X));
    state.block.x = Math.min(boardWidth() - 220, x);
    elements.block.style.left = `${state.block.x}px`;
    elements.block.style.bottom = `${state.block.y}px`;
}

function resetEnemy() {
    state.enemy.x = boardWidth() - 180;
    elements.enemy.style.left = `${state.enemy.x}px`;
    elements.enemy.style.bottom = `${state.enemy.y}px`;
}

function resetMarioPosition() {
    state.mario.x = 92;
    state.mario.y = FLOOR_HEIGHT;
    state.mario.vx = 0;
    state.mario.vy = 0;
    state.mario.jumping = false;
    renderMario();
}

function resetItem() {
    state.item.type = null;
    state.item.visible = false;
    state.item.revealProgress = 0;
    state.item.velocityX = 0;
    elements.coin.hidden = true;
    elements.mushroom.hidden = true;
    elements.extraLife.hidden = true;
}

function showOverlay(title, text) {
    elements.messageTitle.textContent = title;
    elements.messageText.textContent = text;
    elements.messageOverlay.classList.remove("overlay--hidden");
}

function hideOverlay() {
    elements.messageOverlay.classList.add("overlay--hidden");
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function marioRect() {
    return {
        x: state.mario.x,
        y: boardHeight() - state.mario.y - state.mario.height,
        width: state.mario.width,
        height: state.mario.height
    };
}

function enemyRect() {
    return {
        x: state.enemy.x,
        y: boardHeight() - state.enemy.y - state.enemy.height,
        width: state.enemy.width,
        height: state.enemy.height
    };
}

function blockRect() {
    return {
        x: state.block.x,
        y: boardHeight() - state.block.y - state.block.height,
        width: state.block.width,
        height: state.block.height
    };
}

function itemRect() {
    return {
        x: state.item.x,
        y: boardHeight() - state.item.y - state.item.height,
        width: state.item.width,
        height: state.item.height
    };
}

function goalRect() {
    const width = 88;
    const height = 150;
    return {
        x: boardWidth() - 48 - width,
        y: boardHeight() - FLOOR_HEIGHT - height,
        width,
        height
    };
}

function awardPoints(amount) {
    state.score += amount;
    updateHud();
}

function addCoin(amount = 1) {
    state.coins += amount;
    awardPoints(amount * 25);

    if (state.coins >= 10) {
        state.coins -= 10;
        state.lifes += 1;
        safePlay(audio.extraLife);
    } else {
        safePlay(audio.coin);
    }

    updateHud();
}

function spawnItem() {
    const nextType = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    state.item.type = nextType;
    state.item.visible = true;
    state.item.revealProgress = 0;
    state.item.x = state.block.x + 10;
    state.item.y = state.block.y + 10;
    state.item.spawnOriginY = state.block.y + 10;
    state.item.velocityX = nextType === "coin" ? 0 : (Math.random() > 0.5 ? 1.5 : -1.5);

    elements.coin.hidden = nextType !== "coin";
    elements.mushroom.hidden = nextType !== "mushroom";
    elements.extraLife.hidden = nextType !== "extraLife";
}

function collectItem() {
    if (!state.item.visible || !state.item.type) {
        return;
    }

    if (state.item.type === "coin") {
        addCoin(1);
    } else if (state.item.type === "mushroom") {
        awardPoints(100);
        safePlay(audio.mushroom);
    } else {
        state.lifes += 1;
        awardPoints(150);
        safePlay(audio.extraLife);
    }

    updateHud();
    resetItem();
}

function hitBlockFromBelow(previousTop, currentTop) {
    const blockTop = state.block.y + state.block.height;
    return previousTop >= blockTop && currentTop <= blockTop;
}

function renderMario() {
    elements.mario.style.left = `${state.mario.x}px`;
    elements.mario.style.bottom = `${state.mario.y}px`;

    elements.mario.className = "mario";

    if (state.finished && state.lifes <= 0) {
        elements.mario.classList.add("dead");
        return;
    }

    if (state.mario.jumping) {
        elements.mario.classList.add("jumping");
        return;
    }

    if (state.keys.right) {
        elements.mario.classList.add("running-right");
        return;
    }

    if (state.keys.left) {
        elements.mario.classList.add("running-left");
        return;
    }

    elements.mario.classList.add(state.mario.facing === "left" ? "idle-left" : "idle-right");
}

function renderEnemy() {
    elements.enemy.style.left = `${state.enemy.x}px`;
    elements.enemy.style.bottom = `${state.enemy.y}px`;
}

function renderItem() {
    if (!state.item.visible || !state.item.type) {
        return;
    }

    const activeElement = elements[state.item.type];
    activeElement.style.left = `${state.item.x}px`;
    activeElement.style.bottom = `${state.item.y}px`;
}

function loseLife() {
    const now = performance.now();
    if (now < state.mario.invulnerableUntil || state.finished) {
        return;
    }

    state.lifes -= 1;
    state.mario.invulnerableUntil = now + 1800;
    safePlay(audio.damage);
    safePlay(audio.loseLife);
    updateHud();

    if (state.lifes <= 0) {
        finishGame(false, "O Mario ficou sem vidas. Vamos tentar de novo.");
        return;
    }

    resetMarioPosition();
    resetEnemy();
}

function finishGame(won, text) {
    state.running = false;
    state.finished = true;

    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }

    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
    }

    stopAllGameAudio();

    if (won) {
        safePlay(audio.mission);
        showOverlay("Voce venceu!", text);
    } else if (state.lifes <= 0 || state.timer <= 0) {
        state.lifes = Math.max(0, state.lifes);
        renderMario();
        safePlay(audio.gameOver);
        showOverlay("Fim de jogo", text);
    } else {
        showOverlay("Jogo pausado", text);
    }

    updateHud();
}

function updateTimer() {
    if (!state.running) {
        return;
    }

    state.timer -= 1;
    updateHud();

    if (state.timer === 15) {
        stopSound(audio.playing);
        safePlay(audio.timeout);
        safePlay(audio.hurry);
    }

    if (state.timer <= 0) {
        state.timer = 0;
        finishGame(false, "O tempo acabou antes da chegada na meta.");
    }
}

function maybeHitBlock(previousY) {
    if (state.block.cooldown) {
        return;
    }

    const marioLeft = state.mario.x;
    const marioRight = state.mario.x + state.mario.width;
    const blockLeft = state.block.x;
    const blockRight = state.block.x + state.block.width;
    const horizontalHit = marioRight > blockLeft + 8 && marioLeft < blockRight - 8;

    if (!horizontalHit || state.mario.vy >= 0) {
        return;
    }

    if (hitBlockFromBelow(previousY + state.mario.height, state.mario.y + state.mario.height)) {
        const blockBox = blockRect();
        const marioBox = marioRect();
        const closeEnough =
            marioBox.x + marioBox.width > blockBox.x &&
            marioBox.x < blockBox.x + blockBox.width;

        if (!closeEnough) {
            return;
        }

        state.mario.vy = 1.2;
        state.block.cooldown = true;
        elements.block.classList.remove("used");
        elements.block.style.backgroundImage = 'url("./imagens/blocoex.png")';
        spawnItem();

        window.setTimeout(() => {
            elements.block.classList.add("used");
            elements.block.style.backgroundImage = "";
            state.block.cooldown = false;
        }, 450);
    }
}

function updateItem() {
    if (!state.item.visible || !state.item.type) {
        return;
    }

    if (state.item.revealProgress < 22) {
        state.item.y += 1.4;
        state.item.revealProgress += 1.4;
    } else {
        state.item.x += state.item.velocityX;
        state.item.x = Math.max(0, Math.min(boardWidth() - state.item.width, state.item.x));
    }

    if (rectsOverlap(marioRect(), itemRect())) {
        collectItem();
        return;
    }

    renderItem();
}

function updateEnemy() {
    state.enemy.x -= state.enemy.speed;

    if (state.enemy.x < -state.enemy.width) {
        resetEnemy();
        awardPoints(50);
    }

    renderEnemy();

    if (rectsOverlap(marioRect(), enemyRect())) {
        const marioBottom = state.mario.y;
        const enemyTop = state.enemy.y + state.enemy.height - 14;
        const stompedEnemy = state.mario.vy < 0 && marioBottom >= enemyTop;

        if (stompedEnemy) {
            awardPoints(120);
            state.mario.vy = JUMP_FORCE * 0.58;
            state.mario.jumping = true;
            safePlay(audio.coin);
            resetEnemy();
            return;
        }

        loseLife();
    }
}

function updateMario() {
    const previousY = state.mario.y;

    if (state.keys.left && !state.keys.right) {
        state.mario.vx = -MOVE_SPEED;
        state.mario.facing = "left";
    } else if (state.keys.right && !state.keys.left) {
        state.mario.vx = MOVE_SPEED;
        state.mario.facing = "right";
    } else {
        state.mario.vx = 0;
    }

    state.mario.x += state.mario.vx;
    state.mario.x = Math.max(0, Math.min(boardWidth() - state.mario.width, state.mario.x));

    state.mario.vy -= GRAVITY;
    state.mario.y += state.mario.vy;

    const marioLeft = state.mario.x;
    const marioRight = state.mario.x + state.mario.width;
    const blockLeft = state.block.x;
    const blockRight = state.block.x + state.block.width;
    const isOverBlock = marioRight > blockLeft + 10 && marioLeft < blockRight - 10;
    const wasAboveBlock = previousY >= state.block.y + state.block.height - 6;
    const fellOntoBlock = state.mario.vy <= 0 && state.mario.y <= state.block.y + state.block.height;

    if (isOverBlock && wasAboveBlock && fellOntoBlock) {
        state.mario.y = state.block.y + state.block.height;
        state.mario.vy = 0;
        state.mario.jumping = false;
    }

    if (state.mario.y <= FLOOR_HEIGHT) {
        state.mario.y = FLOOR_HEIGHT;
        state.mario.vy = 0;
        state.mario.jumping = false;
    } else {
        state.mario.jumping = true;
    }

    maybeHitBlock(previousY);
    renderMario();

    if (rectsOverlap(marioRect(), goalRect())) {
        awardPoints(250);
        finishGame(true, "Voce chegou ao final da fase com " + state.score + " pontos.");
    }
}

function gameLoop(timestamp) {
    if (!state.running) {
        return;
    }

    if (!state.lastFrame) {
        state.lastFrame = timestamp;
    }

    updateMario();
    updateEnemy();
    updateItem();

    state.animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    if (state.running) {
        return;
    }

    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }

    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
    }

    state.running = true;
    state.finished = false;
    state.lastFrame = 0;

    elements.startOverlay.classList.add("overlay--hidden");
    hideOverlay();
    updateHud();
    placeBlock();
    resetMarioPosition();
    resetEnemy();
    resetItem();

    stopAllGameAudio();
    safePlay(audio.coin);
    safePlay(audio.playing);

    state.timerId = window.setInterval(updateTimer, 1000);
    state.animationId = requestAnimationFrame(gameLoop);
}

function resetGame() {
    stopAllGameAudio();

    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }

    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
    }

    state.score = 0;
    state.coins = 0;
    state.lifes = 3;
    state.timer = TIMER_START;
    state.keys.left = false;
    state.keys.right = false;
    state.mario.facing = "right";
    state.mario.invulnerableUntil = 0;
    elements.mario.className = "mario idle-right";
    updateHud();

    startGame();
}

function jumpMario() {
    if (!state.running || state.mario.jumping) {
        return;
    }

    state.mario.vy = JUMP_FORCE;
    state.mario.jumping = true;
    safePlay(audio.jump);
    renderMario();
}

function handleKeyDown(event) {
    if (!state.running && event.code === "Enter" && !state.finished) {
        startGame();
        return;
    }

    if (!state.running) {
        return;
    }

    if (event.code === "ArrowLeft") {
        state.keys.left = true;
    } else if (event.code === "ArrowRight") {
        state.keys.right = true;
    } else if (event.code === "Space") {
        event.preventDefault();
        jumpMario();
    }
}

function handleKeyUp(event) {
    if (event.code === "ArrowLeft") {
        state.keys.left = false;
    } else if (event.code === "ArrowRight") {
        state.keys.right = false;
    }
}

function initialize() {
    placeBlock();
    resetMarioPosition();
    resetEnemy();
    resetItem();
    updateHud();
    renderEnemy();
    renderMario();

    elements.buttonStart.addEventListener("click", startGame);
    elements.buttonRestart.addEventListener("click", resetGame);
    elements.startOverlay.addEventListener("click", () => {
        safePlay(audio.waiting, false);
    }, { once: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", () => {
        placeBlock();
        resetEnemy();
        renderMario();
        renderEnemy();
        renderItem();
    });
}

initialize();
