// 像素渲染器
const WIDTH = 320;
const HEIGHT = 240;
const SCALE = 3;

let canvas, ctx;

function init() {
    canvas = document.getElementById('game');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    canvas.style.width = WIDTH * SCALE + 'px';
    canvas.style.height = HEIGHT * SCALE + 'px';
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
}

// 颜色调色板
const COLORS = {
    BLACK: '#1a1a2e',
    DARK: '#16213e',
    METAL: '#4a5568',
    METAL_LIGHT: '#718096',
    WINDOW: '#0f3460',
    GREEN: '#00ff00',
    RED: '#ff0000',
    SKY_TOP: '#87ceeb',
    SKY_BOTTOM: '#e0f6ff',
    CLOUD: '#ffffff',
    BIRD: '#2d3436',
    BUILDING: '#636e72',
    BUILDING_DAMAGED: '#4a4a4a',
    FIRE: '#ff6b35',
    TORII: '#c0392b',
    GRASS: '#27ae60'
};

function drawPixel(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
}

function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawLine(x1, y1, x2, y2, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.floor(x1), Math.floor(y1));
    ctx.lineTo(Math.floor(x2), Math.floor(y2));
    ctx.stroke();
}

function clear(color) {
    ctx.fillStyle = color || COLORS.BLACK;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function getContext() {
    return ctx;
}

function getWidth() {
    return WIDTH;
}

function getHeight() {
    return HEIGHT;
}

// 游戏状态
const GameState = {
    TITLE: 'title',
    COCKPIT_ACTIVATION: 'cockpit_activation',
    COUNTDOWN: 'countdown',
    DESCENT: 'descent',
    BATTLE: 'battle',
    END: 'end',
    FAILED: 'failed'
};

let currentState = GameState.TITLE;
let activationSequence = 0;
const TOTAL_ACTIVATIONS = 6;
let descentPhase = 0;
let descentTimer = 0;
let chatBubble = '';
let chatTimer = 0;
let timeLimit = 300;
let timerActive = false;
let descentOffset = 0;

// 拉杆和按钮定义
const controls = [
    { x: 50, y: 100, type: 'lever', activated: false },
    { x: 80, y: 120, type: 'lever', activated: false },
    { x: 240, y: 100, type: 'lever', activated: false },
    { x: 270, y: 120, type: 'lever', activated: false },
    { x: 150, y: 180, type: 'button', activated: false },
    { x: 160, y: 140, type: 'button', activated: false }
];

// 云朵
const clouds = [];
for (let i = 0; i < 5; i++) {
    clouds.push({
        x: Math.random() * 320,
        y: Math.random() * 100 + 20,
        size: Math.random() * 20 + 10,
        speed: Math.random() * 0.3 + 0.1
    });
}

// 飞鸟
const birds = [];
for (let i = 0; i < 3; i++) {
    birds.push({
        x: Math.random() * 320,
        y: Math.random() * 80 + 30,
        speed: Math.random() * 1 + 0.5,
        wing: 0
    });
}

let mouseX = 0, mouseY = 0;

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) / 3;
    mouseY = (e.clientY - rect.top) / 3;
}

function handleClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / 3;
    const y = (e.clientY - rect.top) / 3;

    if (currentState === GameState.TITLE) {
        currentState = GameState.COCKPIT_ACTIVATION;
        activationSequence = 0;
        timerActive = true;
        timeLimit = 300;
        for (const ctrl of controls) {
            ctrl.activated = false;
        }
        return;
    }

    if (currentState === GameState.COCKPIT_ACTIVATION) {
        checkControlClick(x, y);
    }

    if (currentState === GameState.BATTLE) {
        currentState = GameState.END;
    }

    if (currentState === GameState.FAILED) {
        currentState = GameState.TITLE;
    }
}

function checkControlClick(x, y) {
    for (let i = 0; i < controls.length; i++) {
        const ctrl = controls[i];
        const dx = x - ctrl.x;
        const dy = y - ctrl.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 15 && !ctrl.activated) {
            ctrl.activated = true;
            activationSequence++;

            if (activationSequence >= TOTAL_ACTIVATIONS) {
                chatBubble = '战略投放！';
                chatTimer = 120;
                timerActive = false;
                setTimeout(() => {
                    currentState = GameState.DESCENT;
                    descentPhase = 0;
                    descentTimer = 0;
                    descentOffset = 0;
                }, 1500);
            }
            break;
        }
    }
}

function drawCockpit() {
    const gradient = getContext().createLinearGradient(0, 0, 0, 120);
    gradient.addColorStop(0, COLORS.SKY_TOP);
    gradient.addColorStop(1, COLORS.SKY_BOTTOM);
    getContext().fillStyle = gradient;
    getContext().fillRect(80, 40, 160, 120);

    drawClouds();
    drawBirds();

    drawRect(0, 0, 320, 40, COLORS.METAL);
    drawRect(0, 160, 80, 80, COLORS.METAL);
    drawRect(240, 160, 80, 80, COLORS.METAL);
    drawRect(80, 160, 160, 30, COLORS.METAL);

    drawRect(75, 35, 8, 130, COLORS.METAL_LIGHT);
    drawRect(237, 35, 8, 130, COLORS.METAL_LIGHT);

    drawLine(0, 160, 80, 200, COLORS.METAL_LIGHT);
    drawLine(320, 160, 240, 200, COLORS.METAL_LIGHT);

    drawStatusLights();

    if (timerActive) {
        drawTimerBar();
    }

    drawLeftArm();
    drawRightArm();
    drawControls();

    if (chatTimer > 0) {
        drawChatBubble();
        chatTimer--;
    }
}

function drawClouds() {
    for (const cloud of clouds) {
        const cx = cloud.x;
        const cy = cloud.y;
        const size = cloud.size;

        drawRect(cx - size/2, cy, size, size/2, COLORS.CLOUD);
        drawRect(cx - size/3, cy - size/4, size*0.6, size/3, COLORS.CLOUD);
        drawRect(cx - size/4, cy + size/4, size*0.5, size/4, COLORS.CLOUD);

        cloud.x += cloud.speed;
        if (cloud.x > 350) cloud.x = -50;
    }
}

function drawBirds() {
    for (const bird of birds) {
        drawPixel(bird.x, bird.y, COLORS.BIRD);
        drawPixel(bird.x + 2, bird.y - 1, COLORS.BIRD);
        drawPixel(bird.x + 4, bird.y, COLORS.BIRD);

        if (bird.wing > 5) {
            drawPixel(bird.x + 1, bird.y - 2, COLORS.BIRD);
            drawPixel(bird.x + 3, bird.y - 2, COLORS.BIRD);
        }

        bird.x += bird.speed;
        if (bird.x > 330) bird.x = -10;
        bird.wing = (bird.wing + 1) % 10;
    }
}

function drawStatusLights() {
    const startX = 30;
    const y = 15;

    for (let i = 0; i < 8; i++) {
        const color = i < activationSequence ? COLORS.RED : COLORS.GREEN;
        drawRect(startX + i * 35, y, 20, 10, color);
    }
}

function drawTimerBar() {
    const ctx = getContext();
    const barWidth = 260;
    const barHeight = 6;
    const startX = 30;
    const startY = 30;

    ctx.fillStyle = '#333';
    ctx.fillRect(startX, startY, barWidth, barHeight);

    const remaining = Math.max(0, timeLimit) / 300;
    const color = remaining > 0.5 ? '#00ff00' : remaining > 0.25 ? '#ffff00' : '#ff0000';
    ctx.fillStyle = color;
    ctx.fillRect(startX, startY, barWidth * remaining, barHeight);

    if (timerActive && currentState === GameState.COCKPIT_ACTIVATION) {
        timeLimit--;
        if (timeLimit <= 0) {
            currentState = GameState.FAILED;
            timerActive = false;
        }
    }
}

function drawControls() {
    for (const ctrl of controls) {
        if (ctrl.type === 'lever') {
            drawRect(ctrl.x - 3, ctrl.y - 20, 6, 25, COLORS.METAL_LIGHT);
            const handleY = ctrl.activated ? ctrl.y - 5 : ctrl.y - 15;
            drawRect(ctrl.x - 6, handleY - 5, 12, 10, ctrl.activated ? COLORS.RED : COLORS.METAL);
        } else {
            const color = ctrl.activated ? COLORS.RED : COLORS.GREEN;
            drawRect(ctrl.x - 5, ctrl.y - 5, 10, 10, color);
        }

        const dx = mouseX - ctrl.x;
        const dy = mouseY - ctrl.y;
        if (Math.sqrt(dx*dx + dy*dy) < 20 && !ctrl.activated) {
            drawRect(ctrl.x - 8, ctrl.y - 8, 16, 16, 'rgba(255,255,0,0.3)');
        }
    }
}

function drawChatBubble() {
    const ctx = getContext();
    ctx.fillStyle = 'white';
    ctx.fillRect(100, 60, 120, 30);
    ctx.fillStyle = 'black';
    ctx.font = '12px monospace';
    ctx.fillText(chatBubble, 110, 80);
}

function drawLeftArm() {
    const ctx = getContext();
    const shieldX = 10;
    const shieldY = 170;

    ctx.fillStyle = '#3a5a40';
    ctx.fillRect(shieldX, shieldY, 50, 40);

    ctx.fillStyle = '#8b4513';
    ctx.fillRect(shieldX, shieldY, 50, 4);
    ctx.fillRect(shieldX, shieldY + 36, 50, 4);
    ctx.fillRect(shieldX, shieldY, 4, 40);
    ctx.fillRect(shieldX + 46, shieldY, 4, 40);

    ctx.fillStyle = '#daa520';
    ctx.fillRect(shieldX + 20, shieldY + 12, 10, 16);

    ctx.fillStyle = COLORS.METAL;
    ctx.fillRect(shieldX + 50, shieldY + 10, 30, 8);
    ctx.fillRect(shieldX + 70, shieldY + 5, 8, 30);
}

function drawRightArm() {
    const ctx = getContext();
    const gunX = 260;
    const gunY = 170;

    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(gunX - 40, gunY + 5, 45, 12);

    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(gunX - 45, gunY + 3, 8, 16);

    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(gunX, gunY + 8, 25, 20);

    ctx.fillStyle = '#8b4513';
    ctx.fillRect(gunX + 5, gunY + 12, 8, 12);

    ctx.fillStyle = COLORS.METAL;
    ctx.fillRect(gunX + 25, gunY + 12, 25, 8);
}

function drawDescentScene() {
    const ctx = getContext();

    if (descentPhase < 2) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 240);
        gradient.addColorStop(0, '#4a90d9');
        gradient.addColorStop(1, '#87ceeb');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 320, 240);
    } else {
        ctx.fillStyle = '#f4a460';
        ctx.fillRect(0, 0, 320, 240);
    }

    for (let i = 0; i < 10; i++) {
        const y = (descentOffset * 3 + i * 30) % 240;
        drawLine(50 + i * 25, y, 55 + i * 25, y - 20, 'rgba(255,255,255,0.5)');
    }

    if (descentPhase === 0) {
        drawPlane();
    } else if (descentPhase === 1) {
        drawHelicopter();
        drawDamagedBuilding();
    } else if (descentPhase >= 2) {
        drawStreet();
    }

    descentOffset += 2;
    descentTimer++;

    if (descentTimer > 300 && descentPhase < 3) {
        descentPhase++;
        descentTimer = 0;
    }

    if (descentPhase >= 3 && descentTimer > 180) {
        currentState = GameState.BATTLE;
        chatBubble = '开始歼灭';
        chatTimer = 120;
    }

    drawClouds();
    drawBirds();

    if (chatTimer > 0) {
        drawChatBubble();
        chatTimer--;
    }
}

function drawPlane() {
    const x = (320 - descentOffset * 5) % 400 - 50;
    drawRect(x, 80, 40, 8, '#c0c0c0');
    drawRect(x + 15, 75, 10, 5, '#808080');
    drawRect(x + 5, 88, 25, 3, '#a0a0a0');
}

function drawHelicopter() {
    const x = (descentOffset * 2) % 400 - 50;
    drawRect(x, 60, 30, 12, '#505050');
    drawRect(x + 25, 58, 15, 4, '#404040');
    drawRect(x + 5, 72, 3, 8, '#303030');
}

function drawDamagedBuilding() {
    const y = 150;
    drawRect(200, y, 80, 90, COLORS.BUILDING);
    drawRect(220, y + 20, 40, 40, COLORS.BUILDING_DAMAGED);
    for (let i = 0; i < 5; i++) {
        drawPixel(225 + i * 8, y + 30 + Math.sin(descentTimer * 0.2 + i) * 5, COLORS.FIRE);
    }
}

function drawStreet() {
    const ctx = getContext();

    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(0, 200, 320, 40);

    drawRect(155, 205, 10, 30, '#ffff00');

    drawRect(20, 140, 60, 60, COLORS.BUILDING);
    drawRect(25, 120, 20, 20, COLORS.BUILDING);

    drawRect(240, 130, 70, 70, COLORS.BUILDING);

    const toriiX = 180;
    const toriiY = 100;
    drawRect(toriiX, toriiY, 4, 50, COLORS.TORII);
    drawRect(toriiX + 40, toriiY, 4, 50, COLORS.TORII);
    drawRect(toriiX - 5, toriiY - 5, 54, 6, COLORS.TORII);

    drawRect(100, 80, 60, 20, '#8b4513');

    for (let i = 0; i < 8; i++) {
        const fx = 50 + i * 30;
        const fy = 180 - Math.abs(Math.sin(descentTimer * 0.15 + i)) * 15;
        drawRect(fx, fy, 4, 8, COLORS.FIRE);
    }

    drawRect(100, 210, 15, 5, '#2d2d2d');
    drawRect(200, 215, 10, 3, '#2d2d2d');
}

function drawTitle() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.GREEN;
    ctx.font = '20px monospace';
    ctx.fillText('战略投放', 110, 100);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('点击开始', 130, 140);
}

function drawEnd() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.RED;
    ctx.font = '16px monospace';
    ctx.fillText('任务完成', 120, 120);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('感谢游玩', 130, 150);
}

function drawFailed() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.RED;
    ctx.font = '16px monospace';
    ctx.fillText('激活超时', 120, 100);

    ctx.fillStyle = '#ff6600';
    ctx.font = '12px monospace';
    ctx.fillText('机甲未能启动', 120, 130);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('点击重试', 130, 170);
}

function gameLoop() {
    switch (currentState) {
        case GameState.TITLE:
            drawTitle();
            break;
        case GameState.COCKPIT_ACTIVATION:
            drawCockpit();
            break;
        case GameState.DESCENT:
            drawDescentScene();
            break;
        case GameState.BATTLE:
            drawCockpit();
            break;
        case GameState.END:
            drawEnd();
            break;
        case GameState.FAILED:
            drawFailed();
            break;
    }

    requestAnimationFrame(gameLoop);
}

function startGame() {
    init();
    canvas = document.getElementById('game');
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('mousemove', handleMouseMove);
    gameLoop();
}

document.addEventListener('DOMContentLoaded', startGame);