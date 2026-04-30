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

function getContext() {
    return ctx;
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
    SAND: '#c2b280'
};

function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawText(text, x, y, color, size) {
    ctx.fillStyle = color || '#ffffff';
    ctx.font = (size || 10) + 'px monospace';
    ctx.fillText(text, Math.floor(x), Math.floor(y));
}

function drawLine(x1, y1, x2, y2, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.floor(x1), Math.floor(y1));
    ctx.lineTo(Math.floor(x2), Math.floor(y2));
    ctx.stroke();
}

// 游戏状态
const GameState = {
    TITLE: 'title',
    COCKPIT_ACTIVATION: 'cockpit_activation',
    DESCENT: 'descent',
    DUST: 'dust',
    BATTLE: 'battle',
    END: 'end',
    FAILED: 'failed'
};

let currentState = GameState.TITLE;
let activationSequence = 0;
let isScreenBright = false;
let descentPhase = 0;
let descentTimer = 0;
let chatBubble = '';
let chatTimer = 0;
let timeLimit = 600;
let timerActive = false;
let descentOffset = 0;
let dustOpacity = 0;
let worldY = 0; // 世界坐标，用于连续移动

// 5个控制按钮定义
const controls = [
    { x: 30, y: 180, type: 'lever', label: '引擎', activated: false, cover: false },
    { x: 90, y: 180, type: 'button', label: '防护', activated: false, cover: false },
    { x: 150, y: 180, type: 'button', label: '推进器', activated: false, cover: false, isRed: true },
    { x: 210, y: 180, type: 'button', label: '武器', activated: false, cover: true, isRed: true },
    { x: 270, y: 180, type: 'button', label: '投放', activated: false, cover: false }
];

// 云朵
const clouds = [];
for (let i = 0; i < 8; i++) {
    clouds.push({
        x: Math.random() * 320,
        y: Math.random() * 200,
        size: Math.random() * 40 + 20,
        speed: Math.random() * 2 + 1,
        worldY: Math.random() * 400
    });
}

// 飞鸟
const birds = [];
for (let i = 0; i < 5; i++) {
    birds.push({
        x: Math.random() * 320,
        y: Math.random() * 150,
        speed: Math.random() * 2 + 1,
        wing: 0,
        worldY: Math.random() * 300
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
        timeLimit = 600;
        isScreenBright = false;
        worldY = 0;
        chatBubble = '请按顺序点击拉杆和按钮';
        chatTimer = 180;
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

    if (currentState === GameState.FAILED || currentState === GameState.END) {
        currentState = GameState.TITLE;
    }
}

function checkControlClick(x, y) {
    for (let i = 0; i < controls.length; i++) {
        const ctrl = controls[i];
        const dx = x - ctrl.x;
        const dy = y - ctrl.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (i === activationSequence && dist < 25 && !ctrl.activated) {
            ctrl.activated = true;
            activationSequence++;

            if (i === 0) {
                isScreenBright = true;
            }

            if (activationSequence >= controls.length) {
                chatBubble = '战略投放！';
                chatTimer = 120;
                timerActive = false;
                setTimeout(() => {
                    currentState = GameState.DESCENT;
                    descentPhase = 0;
                    descentTimer = 0;
                    descentOffset = 0;
                    worldY = 0;
                }, 1500);
            }
            break;
        }
    }
}

function drawCockpit() {
    const ctx = getContext();

    if (isScreenBright) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 140);
        gradient.addColorStop(0, '#4a90d9');
        gradient.addColorStop(1, '#87ceeb');
        ctx.fillStyle = gradient;
    } else {
        ctx.fillStyle = '#1a1a2e';
    }
    ctx.fillRect(80, 40, 160, 120);

    drawClouds();
    drawBirds();

    drawRect(0, 0, 320, 35, COLORS.METAL);

    ctx.fillStyle = COLORS.METAL;
    ctx.beginPath();
    ctx.moveTo(0, 35);
    ctx.lineTo(80, 35);
    ctx.lineTo(80, 155);
    ctx.lineTo(0, 165);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(240, 35);
    ctx.lineTo(320, 35);
    ctx.lineTo(320, 165);
    ctx.lineTo(240, 155);
    ctx.closePath();
    ctx.fill();

    drawRect(80, 35, 160, 120, '#0a1628');

    drawRect(75, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(77, 100, 15, 8, COLORS.METAL);

    drawRect(235, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(228, 100, 15, 8, COLORS.METAL);

    drawRect(0, 160, 320, 80, COLORS.METAL);

    drawStatusLights();

    if (timerActive) {
        drawTimerBar();
    }

    drawControls();

    if (chatTimer > 0) {
        drawChatBubble();
        chatTimer--;
    }
}

function drawClouds() {
    const ctx = getContext();
    for (const cloud of clouds) {
        // 世界坐标转换到屏幕
        const screenY = 140 - (cloud.worldY - worldY) * 0.3;
        if (screenY < -50 || screenY > 160) continue;

        const cx = cloud.x;
        const size = cloud.size;
        ctx.fillStyle = isScreenBright ? '#ffffff' : '#4a5568';

        // 像素云朵
        ctx.fillRect(cx - size/2, screenY, size, size/2);
        ctx.fillRect(cx - size/3, screenY - size/4, size*0.6, size/3);
        ctx.fillRect(cx - size/4, screenY + size/4, size*0.5, size/4);
        ctx.fillRect(cx + size/4, screenY - size/6, size*0.3, size/4);

        // 更新世界坐标
        cloud.worldY += cloud.speed;
    }
}

function drawBirds() {
    const ctx = getContext();
    for (const bird of birds) {
        const screenY = 120 - (bird.worldY - worldY) * 0.4;
        if (screenY < -20 || screenY > 140) continue;

        ctx.fillStyle = isScreenBright ? '#2d3436' : '#4a5568';
        ctx.fillRect(bird.x, screenY, 6, 3);
        if (bird.wing > 5) {
            ctx.fillRect(bird.x + 1, screenY - 2, 4, 2);
        }

        bird.worldY += bird.speed;
        bird.wing = (bird.wing + 1) % 10;
    }
}

function drawStatusLights() {
    for (let i = 0; i < 5; i++) {
        const color = i < activationSequence ? COLORS.RED : COLORS.GREEN;
        drawRect(50 + i * 55, 12, 35, 15, color);
    }
}

function drawTimerBar() {
    const ctx = getContext();
    const barWidth = 260;
    const barHeight = 5;
    const startX = 30;
    const startY = 28;

    ctx.fillStyle = '#333';
    ctx.fillRect(startX, startY, barWidth, barHeight);

    const remaining = Math.max(0, timeLimit) / 600;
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
    const ctx = getContext();

    for (let i = 0; i < controls.length; i++) {
        const ctrl = controls[i];
        const isHover = !ctrl.activated && Math.sqrt((mouseX - ctrl.x)**2 + (mouseY - ctrl.y)**2) < 25;
        const isNext = i === activationSequence;

        if (ctrl.type === 'lever') {
            const baseX = ctrl.x - 15;
            const baseY = ctrl.y;

            ctx.fillStyle = '#2d2d2d';
            ctx.fillRect(baseX, baseY, 30, 8);

            ctx.fillStyle = COLORS.METAL_LIGHT;
            ctx.fillRect(ctrl.x - 2, ctrl.y - 40, 4, 45);

            const handleY = ctrl.activated ? ctrl.y - 10 : ctrl.y - 35;
            ctx.fillStyle = ctrl.activated ? COLORS.RED : '#888888';
            ctx.fillRect(ctrl.x - 12, handleY, 8, 20);
            ctx.fillRect(ctrl.x + 4, handleY, 8, 20);

        } else {
            const btnX = ctrl.x - 12;
            const btnY = ctrl.y - 12;

            if (ctrl.cover && !ctrl.activated) {
                ctx.fillStyle = '#555555';
                ctx.fillRect(btnX - 4, btnY - 4, 32, 28);
                ctx.fillStyle = '#333333';
                ctx.fillRect(btnX - 2, btnY - 2, 28, 24);
            }

            ctx.fillStyle = ctrl.activated ? COLORS.RED : (ctrl.isRed ? '#cc0000' : COLORS.GREEN);
            ctx.fillRect(btnX + 2, btnY + 2, 20, 20);

            if (!ctrl.activated) {
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.fillRect(btnX + 2, btnY + 2, 20, 5);
            }
        }

        if (isNext && !ctrl.activated) {
            const blink = Math.sin(Date.now() * 0.01) > 0;
            if (blink) {
                ctx.strokeStyle = '#ffff00';
                ctx.lineWidth = 2;
                ctx.strokeRect(ctrl.x - 15, ctrl.y - 15, 30, 30);
            }
        }

        if (isHover && !ctrl.activated) {
            ctx.fillStyle = 'rgba(255,255,0,0.3)';
            ctx.fillRect(ctrl.x - 15, ctrl.y - 15, 30, 30);
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '8px monospace';
        ctx.fillText(ctrl.label, ctrl.x - 10, ctrl.y + 25);
    }
}

function drawChatBubble() {
    const ctx = getContext();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(80, 50, 160, 35);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(80, 50, 160, 35);

    ctx.fillStyle = '#000000';
    ctx.font = '12px monospace';
    ctx.fillText(chatBubble, 95, 70);
}

function drawDescentScene() {
    const ctx = getContext();

    // 天空渐变 - 根据下降阶段变化
    const skyGradient = ctx.createLinearGradient(0, 0, 0, 240);
    if (descentPhase === 0) {
        skyGradient.addColorStop(0, '#2c5aa0');
        skyGradient.addColorStop(1, '#5a8fd9');
    } else if (descentPhase === 1) {
        skyGradient.addColorStop(0, '#4a4a5a');
        skyGradient.addColorStop(1, '#7a7a8a');
    } else {
        skyGradient.addColorStop(0, '#5d6d7e');
        skyGradient.addColorStop(1, '#8e9eae');
    }
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, 320, 240);

    // 风线 - 世界坐标连续运动
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 25; i++) {
        const lineWorldY = worldY * 8 + i * 35;
        const screenY = (lineWorldY % 280) - 20;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(5 + i * 13, screenY);
        ctx.lineTo(15 + i * 13, screenY - 35);
        ctx.stroke();
    }

    // 场景元素 - 基于世界坐标连续向上移动
    drawPlane();
    drawHelicopter();
    drawBuildings();
    drawStreet();

    descentOffset += 2;
    worldY += 3;
    descentTimer++;

    if (descentTimer > 300 && descentPhase < 3) {
        descentPhase++;
        descentTimer = 0;
    }

    if (descentPhase >= 3 && descentTimer > 200) {
        currentState = GameState.DUST;
        dustOpacity = 0;
    }
}

function drawPlane() {
    const ctx = getContext();
    // 运输机从下方飞入，向上连续移动
    const planeWorldY = 600 - worldY * 4;
    const screenY = planeWorldY;
    const x = 60 + Math.sin(worldY * 0.05) * 40;

    if (screenY > -80 && screenY < 250) {
        // 运输机机身
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(x, screenY, 80, 22);
        // 机头
        ctx.fillStyle = '#3a4558';
        ctx.fillRect(x + 70, screenY + 4, 18, 14);
        // 上机翼
        ctx.fillStyle = '#5a6578';
        ctx.fillRect(x + 15, screenY - 10, 50, 8);
        // 下机翼
        ctx.fillRect(x + 15, screenY + 22, 50, 8);
        // 尾翼
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(x - 8, screenY + 3, 15, 16);
        // 引擎
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(x + 20, screenY + 26, 12, 8);
        ctx.fillRect(x + 20, screenY - 12, 12, 8);
    }
}

function drawHelicopter() {
    const ctx = getContext();
    const heliWorldY = 800 - worldY * 3;
    const screenY = heliWorldY;
    const x = 180 + Math.sin(worldY * 0.08) * 50;

    if (screenY > -60 && screenY < 250) {
        // 机身
        ctx.fillStyle = '#3d5c3d';
        ctx.fillRect(x, screenY, 55, 22);
        // 驾驶舱
        ctx.fillStyle = '#2d4a2d';
        ctx.fillRect(x + 45, screenY + 3, 20, 16);
        // 螺旋桨
        ctx.fillStyle = '#4a6a4a';
        ctx.fillRect(x + 50, screenY - 8, 35, 7);
        ctx.fillRect(x + 60, screenY - 12, 6, 25);
        // 尾翼
        ctx.fillStyle = '#2d4a2d';
        ctx.fillRect(x - 15, screenY + 6, 20, 8);
        // 起落架
        ctx.fillStyle = '#1a2a1a';
        ctx.fillRect(x + 10, screenY + 22, 8, 6);
        ctx.fillRect(x + 35, screenY + 22, 8, 6);
    }
}

function drawBuildings() {
    const ctx = getContext();
    const buildingData = [
        { x: 200, worldY: 400, w: 100, h: 120 },
        { x: 40, worldY: 500, w: 80, h: 90 },
        { x: 130, worldY: 450, w: 70, h: 100 },
        { x: 260, worldY: 550, w: 60, h: 80 }
    ];

    for (const b of buildingData) {
        const screenY = 180 - (b.worldY - worldY * 2) * 0.5;
        if (screenY > -130 && screenY < 250) {
            // 建筑
            ctx.fillStyle = COLORS.BUILDING;
            ctx.fillRect(b.x, screenY, b.w, b.h);
            // 窗户
            ctx.fillStyle = '#ffff00';
            for (let wy = 0; wy < b.h - 20; wy += 15) {
                for (let wx = 10; wx < b.w - 15; wx += 18) {
                    if (Math.random() > 0.3) {
                        ctx.fillRect(b.x + wx, screenY + wy, 8, 10);
                    }
                }
            }
            // 炸毁效果
            if (b.worldY > 450) {
                ctx.fillStyle = COLORS.BUILDING_DAMAGED;
                ctx.fillRect(b.x + 20, screenY + 30, b.w * 0.4, b.h * 0.4);
                // 火焰
                for (let i = 0; i < 5; i++) {
                    const fx = b.x + 25 + i * 10;
                    const fy = screenY + 40 + Math.sin(descentTimer * 0.3 + i) * 8;
                    ctx.fillStyle = COLORS.FIRE;
                    ctx.fillRect(fx, fy, 5, 14);
                }
            }
        }
    }
}

function drawStreet() {
    const ctx = getContext();

    // 地面道路
    const groundY = 200;
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, groundY, 320, 40);

    // 街道中心线
    ctx.fillStyle = '#ffff00';
    for (let i = 0; i < 5; i++) {
        const lineY = groundY + 10 + (worldY * 2 + i * 20) % 30;
        ctx.fillRect(155, lineY, 10, 15);
    }

    // 日式建筑
    ctx.fillStyle = COLORS.BUILDING;
    ctx.fillRect(10, 130, 70, 70);
    ctx.fillRect(20, 110, 25, 25);

    ctx.fillRect(230, 120, 80, 80);
    ctx.fillRect(250, 95, 30, 30);

    // 鸟居 - 使用红色
    const toriiScreenY = 60;
    ctx.fillStyle = COLORS.TORII;
    ctx.fillRect(140, toriiScreenY, 6, 70);
    ctx.fillRect(190, toriiScreenY, 6, 70);
    ctx.fillRect(132, toriiScreenY - 10, 70, 10);
    ctx.fillRect(128, toriiScreenY - 15, 78, 6);

    // 靖国神社轮廓
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(60, 35, 60, 30);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(75, 25, 30, 15);

    // 火焰效果
    for (let i = 0; i < 12; i++) {
        const fx = 25 + i * 25;
        const fy = 160 + Math.sin(worldY * 0.1 + i) * 10;
        ctx.fillStyle = COLORS.FIRE;
        ctx.fillRect(fx, fy, 6, 15);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(fx + 1, fy + 2, 4, 8);
    }

    // 炸坑
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(70, 205, 25, 8);
    ctx.fillRect(180, 210, 18, 6);
    ctx.fillRect(260, 200, 22, 7);
}

function drawDust() {
    const ctx = getContext();

    dustOpacity = Math.min(1, dustOpacity + 0.015);

    // 沙尘天空
    ctx.fillStyle = '#a89060';
    ctx.fillRect(0, 0, 320, 240);

    // 大量扬尘粒子
    for (let i = 0; i < 80; i++) {
        const x = (i * 37 + descentTimer * 3) % 340 - 10;
        const y = (i * 29 + descentTimer * 2) % 250;
        const size = (i % 4) + 3;
        ctx.fillStyle = `rgba(180, 160, 120, ${dustOpacity * 0.9})`;
        ctx.fillRect(x, y, size, size);
    }

    // 横向风沙线
    for (let i = 0; i < 15; i++) {
        const y = (i * 20 + descentTimer * 4) % 250;
        ctx.strokeStyle = `rgba(200, 180, 140, ${dustOpacity * 0.6})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(320, y + 40);
        ctx.stroke();
    }

    descentTimer++;

    // 逐渐消散
    if (descentTimer > 120) {
        dustOpacity -= 0.025;
        if (dustOpacity <= 0) {
            currentState = GameState.BATTLE;
            chatBubble = '开始歼灭';
            chatTimer = 150;
        }
    }

    // 在沙尘下逐渐显示街道
    if (dustOpacity < 0.6) {
        const fadeIn = 1 - dustOpacity / 0.6;
        ctx.globalAlpha = fadeIn;
        drawStreet();
        ctx.globalAlpha = 1;
    }
}

function drawTitle() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.GREEN;
    ctx.font = '24px monospace';
    ctx.fillText('战略投放', 100, 80);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('第一视角机甲投放游戏', 90, 110);

    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText('点击开始', 125, 160);

    const blink = Math.sin(Date.now() * 0.005) > 0;
    if (blink) {
        ctx.fillStyle = COLORS.GREEN;
        ctx.fillText('>>>', 115, 160);
        ctx.fillText('<<<', 185, 160);
    }
}

function drawEnd() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.RED;
    ctx.font = '20px monospace';
    ctx.fillText('任务完成', 110, 100);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('点击返回', 130, 140);
}

function drawFailed() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = COLORS.RED;
    ctx.font = '18px monospace';
    ctx.fillText('激活超时', 115, 95);

    ctx.fillStyle = '#ff6600';
    ctx.font = '12px monospace';
    ctx.fillText('机甲未能启动', 110, 125);

    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('点击重试', 130, 165);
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
        case GameState.DUST:
            drawDust();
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