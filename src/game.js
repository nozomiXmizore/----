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
let timeLimit = 600; // 10秒
let timerActive = false;
let descentOffset = 0;
let dustOpacity = 0;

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
        y: Math.random() * 80 + 30,
        size: Math.random() * 30 + 15,
        speed: Math.random() * 0.5 + 0.2
    });
}

// 飞鸟
const birds = [];
for (let i = 0; i < 4; i++) {
    birds.push({
        x: Math.random() * 320,
        y: Math.random() * 60 + 20,
        speed: Math.random() * 1.5 + 0.5,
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
        timeLimit = 600;
        isScreenBright = false;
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

        // 必须按顺序点击
        if (i === activationSequence && dist < 25 && !ctrl.activated) {
            ctrl.activated = true;
            activationSequence++;

            // 引擎激活后屏幕变亮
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
                }, 1500);
            }
            break;
        }
    }
}

// 绘制驾驶舱
function drawCockpit() {
    const ctx = getContext();

    // 背景（窗外天空）- 根据是否通电决定明暗
    if (isScreenBright) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 140);
        gradient.addColorStop(0, '#4a90d9');
        gradient.addColorStop(1, '#87ceeb');
        ctx.fillStyle = gradient;
    } else {
        ctx.fillStyle = '#1a1a2e';
    }
    ctx.fillRect(80, 40, 160, 120);

    // 云朵
    drawClouds();

    // 飞鸟
    drawBirds();

    // 顶部状态栏
    drawRect(0, 0, 320, 35, COLORS.METAL);

    // 左斜窗口
    ctx.fillStyle = COLORS.METAL;
    ctx.beginPath();
    ctx.moveTo(0, 35);
    ctx.lineTo(80, 35);
    ctx.lineTo(80, 155);
    ctx.lineTo(0, 165);
    ctx.closePath();
    ctx.fill();

    // 右斜窗口
    ctx.beginPath();
    ctx.moveTo(240, 35);
    ctx.lineTo(320, 35);
    ctx.lineTo(320, 165);
    ctx.lineTo(240, 155);
    ctx.closePath();
    ctx.fill();

    // 中央主窗口
    drawRect(80, 35, 160, 120, '#0a1628');

    // 金属支架 - 左
    drawRect(75, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(77, 100, 15, 8, COLORS.METAL);

    // 金属支架 - 右
    drawRect(235, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(228, 100, 15, 8, COLORS.METAL);

    // 底部控制区
    drawRect(0, 160, 320, 80, COLORS.METAL);

    // 状态灯
    drawStatusLights();

    // 计时器条
    if (timerActive) {
        drawTimerBar();
    }

    // 控制组件
    drawControls();

    // 聊天气泡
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

        ctx.fillStyle = isScreenBright ? '#ffffff' : '#4a5568';
        ctx.fillRect(cx - size/2, cy, size, size/2);
        ctx.fillRect(cx - size/3, cy - size/4, size*0.6, size/3);
        ctx.fillRect(cx - size/4, cy + size/4, size*0.5, size/4);

        cloud.x += cloud.speed;
        if (cloud.x > 350) cloud.x = -50;
    }
}

function drawBirds() {
    for (const bird of birds) {
        ctx.fillStyle = isScreenBright ? '#2d3436' : '#4a5568';
        ctx.fillRect(bird.x, bird.y, 5, 2);
        if (bird.wing > 5) {
            ctx.fillRect(bird.x + 1, bird.y - 2, 3, 2);
        }

        bird.x += bird.speed;
        if (bird.x > 330) bird.x = -10;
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
            // 电闸拉杆 - 两个柄
            const baseX = ctrl.x - 15;
            const baseY = ctrl.y;

            // 拉杆底座
            ctx.fillStyle = '#2d2d2d';
            ctx.fillRect(baseX, baseY, 30, 8);

            // 拉杆支柱
            ctx.fillStyle = COLORS.METAL_LIGHT;
            ctx.fillRect(ctrl.x - 2, ctrl.y - 40, 4, 45);

            // 两个手柄
            const handleY = ctrl.activated ? ctrl.y - 10 : ctrl.y - 35;
            ctx.fillStyle = ctrl.activated ? COLORS.RED : '#888888';
            ctx.fillRect(ctrl.x - 12, handleY, 8, 20); // 左柄
            ctx.fillRect(ctrl.x + 4, handleY, 8, 20);  // 右柄

        } else {
            // 按钮
            const btnX = ctrl.x - 12;
            const btnY = ctrl.y - 12;

            // 有罩子的按钮
            if (ctrl.cover && !ctrl.activated) {
                // 保护罩
                ctx.fillStyle = '#555555';
                ctx.fillRect(btnX - 4, btnY - 4, 32, 28);
                ctx.fillStyle = '#333333';
                ctx.fillRect(btnX - 2, btnY - 2, 28, 24);
            }

            // 按钮本身
            ctx.fillStyle = ctrl.activated ? COLORS.RED : (ctrl.isRed ? '#cc0000' : COLORS.GREEN);
            ctx.fillRect(btnX + 2, btnY + 2, 20, 20);

            // 按钮高亮
            if (!ctrl.activated) {
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.fillRect(btnX + 2, btnY + 2, 20, 5);
            }
        }

        // 下一个待点击的按钮闪烁提示
        if (isNext && !ctrl.activated) {
            const blink = Math.sin(Date.now() * 0.01) > 0;
            if (blink) {
                ctx.strokeStyle = '#ffff00';
                ctx.lineWidth = 2;
                ctx.strokeRect(ctrl.x - 15, ctrl.y - 15, 30, 30);
            }
        }

        // 悬停效果
        if (isHover && !ctrl.activated) {
            ctx.fillStyle = 'rgba(255,255,0,0.3)';
            ctx.fillRect(ctrl.x - 15, ctrl.y - 15, 30, 30);
        }

        // 文字标签
        ctx.fillStyle = '#ffffff';
        ctx.font = '8px monospace';
        ctx.fillText(ctrl.label, ctrl.x - 10, ctrl.y + 25);
    }
}

function drawChatBubble() {
    const ctx = getContext();
    // 气泡背景
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(80, 50, 160, 35);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(80, 50, 160, 35);

    // 气泡内容
    ctx.fillStyle = '#000000';
    ctx.font = '12px monospace';
    ctx.fillText(chatBubble, 95, 70);
}

function drawDescentScene() {
    const ctx = getContext();

    // 天空
    const gradient = ctx.createLinearGradient(0, 0, 0, 240);
    gradient.addColorStop(0, '#4a90d9');
    gradient.addColorStop(1, '#87ceeb');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 320, 240);

    // 风线
    for (let i = 0; i < 15; i++) {
        const y = (descentOffset * 4 + i * 25) % 240;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30 + i * 20, y);
        ctx.lineTo(35 + i * 20, y - 25);
        ctx.stroke();
    }

    // 场景阶段
    if (descentPhase === 0) {
        drawPlane();
    } else if (descentPhase === 1) {
        drawHelicopter();
        drawDamagedBuilding();
    } else if (descentPhase >= 2) {
        drawStreet();
    }

    descentOffset += 3;
    descentTimer++;

    if (descentTimer > 250 && descentPhase < 3) {
        descentPhase++;
        descentTimer = 0;
    }

    // 进入沙尘阶段
    if (descentPhase >= 3 && descentTimer > 150) {
        currentState = GameState.DUST;
        dustOpacity = 0;
    }

    drawClouds();
    drawBirds();
}

function drawDust() {
    const ctx = getContext();

    // 天空
    ctx.fillStyle = '#c2b280';
    ctx.fillRect(0, 0, 320, 240);

    // 沙尘效果增强
    dustOpacity = Math.min(1, dustOpacity + 0.02);

    // 扬尘粒子
    for (let i = 0; i < 50; i++) {
        const x = Math.random() * 320;
        const y = Math.random() * 240;
        const size = Math.random() * 4 + 2;
        ctx.fillStyle = `rgba(194, 178, 128, ${dustOpacity * 0.8})`;
        ctx.fillRect(x, y, size, size);
    }

    // 风线
    for (let i = 0; i < 20; i++) {
        const y = Math.random() * 240;
        ctx.strokeStyle = `rgba(255, 255, 255, ${dustOpacity * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(320, y + 50);
        ctx.stroke();
    }

    descentTimer++;

    // 沙尘消散，露出街道
    if (descentTimer > 180) {
        dustOpacity -= 0.03;
        if (dustOpacity <= 0) {
            currentState = GameState.BATTLE;
            chatBubble = '开始歼灭';
            chatTimer = 120;
        }
    }

    // 逐渐露出街道
    if (dustOpacity < 0.5 && dustOpacity > 0) {
        drawStreet();
    }
}

function drawPlane() {
    const x = (400 - descentOffset * 8) % 500 - 80;
    // 运输机
    ctx.fillStyle = '#606060';
    ctx.fillRect(x, 70, 60, 15);
    ctx.fillRect(x + 20, 65, 20, 8);
    // 机翼
    ctx.fillRect(x + 10, 85, 35, 5);
    ctx.fillRect(x + 10, 55, 35, 5);
}

function drawHelicopter() {
    const x = (descentOffset * 4) % 400 - 60;
    ctx.fillStyle = '#505050';
    ctx.fillRect(x, 50, 35, 15);
    ctx.fillRect(x + 30, 48, 20, 5); // 螺旋桨
    ctx.fillRect(x + 5, 65, 4, 12); // 尾翼
}

function drawDamagedBuilding() {
    const y = 130;
    ctx.fillStyle = COLORS.BUILDING;
    ctx.fillRect(180, y, 100, 110);
    // 炸毁部分
    ctx.fillStyle = COLORS.BUILDING_DAMAGED;
    ctx.fillRect(200, y + 30, 50, 50);
    // 火焰
    for (let i = 0; i < 6; i++) {
        const fx = 210 + i * 10;
        const fy = y + 40 + Math.sin(descentTimer * 0.2 + i) * 8;
        ctx.fillStyle = COLORS.FIRE;
        ctx.fillRect(fx, fy, 4, 10);
    }
}

function drawStreet() {
    const ctx = getContext();

    // 地面
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(0, 180, 320, 60);

    // 街道中心线
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(155, 190, 10, 40);

    // 左建筑
    ctx.fillStyle = COLORS.BUILDING;
    ctx.fillRect(10, 120, 80, 60);
    ctx.fillRect(15, 100, 30, 25);

    // 右建筑
    ctx.fillRect(230, 110, 80, 70);
    ctx.fillRect(250, 90, 25, 25);

    // 鸟居
    const toriiX = 140;
    const toriiY = 70;
    ctx.fillStyle = COLORS.TORII;
    ctx.fillRect(toriiX, toriiY, 5, 60);
    ctx.fillRect(toriiX + 50, toriiY, 5, 60);
    ctx.fillRect(toriiX - 8, toriiY - 8, 66, 8);

    // 靖国神社轮廓
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(70, 50, 50, 25);
    ctx.fillRect(85, 40, 20, 15);

    // 火焰
    for (let i = 0; i < 10; i++) {
        const fx = 30 + i * 28;
        const fy = 160 - Math.abs(Math.sin(descentTimer * 0.15 + i)) * 20;
        ctx.fillStyle = COLORS.FIRE;
        ctx.fillRect(fx, fy, 5, 12);
    }

    // 炸坑
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(80, 200, 20, 6);
    ctx.fillRect(180, 205, 15, 5);
    ctx.fillRect(260, 195, 18, 7);
}

function drawTitle() {
    const ctx = getContext();
    ctx.fillStyle = COLORS.BLACK;
    ctx.fillRect(0, 0, 320, 240);

    // 标题
    ctx.fillStyle = COLORS.GREEN;
    ctx.font = '24px monospace';
    ctx.fillText('战略投放', 100, 80);

    // 副标题
    ctx.fillStyle = COLORS.METAL_LIGHT;
    ctx.font = '12px monospace';
    ctx.fillText('第一视角机甲投放游戏', 90, 110);

    // 开始提示
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText('点击开始', 125, 160);

    // 闪烁效果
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