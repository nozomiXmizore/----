import { init, COLORS, drawPixel, drawRect, drawLine, clear, getContext, getWidth, getHeight } from './renderer.js';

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
let timeLimit = 300; // 5秒 * 60fps
let timerActive = false;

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

// 下降参考物
let descentOffset = 0;

// 初始化
function initGame() {
    init();
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('mousemove', handleMouseMove);
    gameLoop();
}

// 鼠标状态
let mouseX = 0, mouseY = 0;

// 鼠标移动处理
function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) / 3;
    mouseY = (e.clientY - rect.top) / 3;
}

// 点击处理
function handleClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / 3;
    const y = (e.clientY - rect.top) / 3;

    if (currentState === GameState.TITLE) {
        currentState = GameState.COCKPIT_ACTIVATION;
        activationSequence = 0;
        timerActive = true;
        timeLimit = 300;
        // 重置控制组件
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

// 检查控制按钮点击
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
    // 背景（窗外天空）
    const gradient = getContext().createLinearGradient(0, 0, 0, 120);
    gradient.addColorStop(0, COLORS.SKY_TOP);
    gradient.addColorStop(1, COLORS.SKY_BOTTOM);
    getContext().fillStyle = gradient;
    getContext().fillRect(80, 40, 160, 120);

    // 云朵
    drawClouds();

    // 鸟
    drawBirds();

    // 金属框架
    drawRect(0, 0, 320, 40, COLORS.METAL); // 顶部状态栏
    drawRect(0, 160, 80, 80, COLORS.METAL); // 左侧
    drawRect(240, 160, 80, 80, COLORS.METAL); // 右侧
    drawRect(80, 160, 160, 30, COLORS.METAL); // 底部控制区

    // 中央窗口金属支架
    drawRect(75, 35, 8, 130, COLORS.METAL_LIGHT);
    drawRect(237, 35, 8, 130, COLORS.METAL_LIGHT);

    // 左右斜窗口金属分隔
    drawLine(0, 160, 80, 200, COLORS.METAL_LIGHT);
    drawLine(320, 160, 240, 200, COLORS.METAL_LIGHT);

    // 状态灯
    drawStatusLights();

    // 计时器条
    if (timerActive) {
        drawTimerBar();
    }

    // 机械臂
    drawLeftArm();
    drawRightArm();

    // 拉杆和按钮
    drawControls();

    // 聊天气泡
    if (chatTimer > 0) {
        drawChatBubble();
        chatTimer--;
    }
}

// 绘制云朵
function drawClouds() {
    for (const cloud of clouds) {
        const cx = cloud.x;
        const cy = cloud.y;
        const size = cloud.size;

        // 简单像素云
        drawRect(cx - size/2, cy, size, size/2, COLORS.CLOUD);
        drawRect(cx - size/3, cy - size/4, size*0.6, size/3, COLORS.CLOUD);
        drawRect(cx - size/4, cy + size/4, size*0.5, size/4, COLORS.CLOUD);

        // 移动
        cloud.x += cloud.speed;
        if (cloud.x > 350) cloud.x = -50;
    }
}

// 绘制飞鸟
function drawBirds() {
    for (const bird of birds) {
        // 像素鸟
        drawPixel(bird.x, bird.y, COLORS.BIRD);
        drawPixel(bird.x + 2, bird.y - 1, COLORS.BIRD);
        drawPixel(bird.x + 4, bird.y, COLORS.BIRD);

        // 翅膀动画
        if (bird.wing > 5) {
            drawPixel(bird.x + 1, bird.y - 2, COLORS.BIRD);
            drawPixel(bird.x + 3, bird.y - 2, COLORS.BIRD);
        }

        bird.x += bird.speed;
        if (bird.x > 330) bird.x = -10;
        bird.wing = (bird.wing + 1) % 10;
    }
}

// 绘制状态灯
function drawStatusLights() {
    const startX = 30;
    const y = 15;

    for (let i = 0; i < 8; i++) {
        const color = i < activationSequence ? COLORS.RED : COLORS.GREEN;
        drawRect(startX + i * 35, y, 20, 10, color);
    }
}

// 绘制计时器条
function drawTimerBar() {
    const ctx = getContext();
    const barWidth = 260;
    const barHeight = 6;
    const startX = 30;
    const startY = 30;

    // 背景
    ctx.fillStyle = '#333';
    ctx.fillRect(startX, startY, barWidth, barHeight);

    // 剩余时间
    const remaining = Math.max(0, timeLimit) / 300;
    const color = remaining > 0.5 ? '#00ff00' : remaining > 0.25 ? '#ffff00' : '#ff0000';
    ctx.fillStyle = color;
    ctx.fillRect(startX, startY, barWidth * remaining, barHeight);

    // 时间更新
    if (timerActive && currentState === GameState.COCKPIT_ACTIVATION) {
        timeLimit--;
        if (timeLimit <= 0) {
            currentState = GameState.FAILED;
            timerActive = false;
        }
    }
}

// 绘制控制组件
function drawControls() {
    for (const ctrl of controls) {
        if (ctrl.type === 'lever') {
            // 拉杆
            drawRect(ctrl.x - 3, ctrl.y - 20, 6, 25, COLORS.METAL_LIGHT);
            const handleY = ctrl.activated ? ctrl.y - 5 : ctrl.y - 15;
            drawRect(ctrl.x - 6, handleY - 5, 12, 10, ctrl.activated ? COLORS.RED : COLORS.METAL);
        } else {
            // 按钮
            const color = ctrl.activated ? COLORS.RED : COLORS.GREEN;
            drawRect(ctrl.x - 5, ctrl.y - 5, 10, 10, color);
        }

        // 鼠标悬停效果
        const dx = mouseX - ctrl.x;
        const dy = mouseY - ctrl.y;
        if (Math.sqrt(dx*dx + dy*dy) < 20 && !ctrl.activated) {
            drawRect(ctrl.x - 8, ctrl.y - 8, 16, 16, 'rgba(255,255,0,0.3)');
        }
    }
}

// 绘制聊天气泡
function drawChatBubble() {
    const ctx = getContext();
    ctx.fillStyle = 'white';
    ctx.fillRect(100, 60, 120, 30);
    ctx.fillStyle = 'black';
    ctx.font = '12px monospace';
    ctx.fillText(chatBubble, 110, 80);
}

// 绘制左手盾牌
function drawLeftArm() {
    const ctx = getContext();
    // 盾牌 - 左上角区域
    const shieldX = 10;
    const shieldY = 170;

    // 盾牌背景
    ctx.fillStyle = '#3a5a40';
    ctx.fillRect(shieldX, shieldY, 50, 40);

    // 盾牌边框
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(shieldX, shieldY, 50, 4);
    ctx.fillRect(shieldX, shieldY + 36, 50, 4);
    ctx.fillRect(shieldX, shieldY, 4, 40);
    ctx.fillRect(shieldX + 46, shieldY, 4, 40);

    // 盾牌中心符号
    ctx.fillStyle = '#daa520';
    ctx.fillRect(shieldX + 20, shieldY + 12, 10, 16);

    // 机械臂连接
    ctx.fillStyle = COLORS.METAL;
    ctx.fillRect(shieldX + 50, shieldY + 10, 30, 8);
    ctx.fillRect(shieldX + 70, shieldY + 5, 8, 30);
}

// 绘制右手榴弹炮
function drawRightArm() {
    const ctx = getContext();
    // 榴弹炮 - 右上角区域
    const gunX = 260;
    const gunY = 170;

    // 炮管
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(gunX - 40, gunY + 5, 45, 12);

    // 炮管口
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(gunX - 45, gunY + 3, 8, 16);

    // 炮塔
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(gunX, gunY + 8, 25, 20);

    // 装弹口
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(gunX + 5, gunY + 12, 8, 12);

    // 机械臂连接
    ctx.fillStyle = COLORS.METAL;
    ctx.fillRect(gunX + 25, gunY + 12, 25, 8);
}

// 绘制下降场景
function drawDescentScene() {
    const ctx = getContext();

    // 天空渐变（随下降变化）
    if (descentPhase < 2) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 240);
        gradient.addColorStop(0, '#4a90d9');
        gradient.addColorStop(1, '#87ceeb');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 320, 240);
    } else {
        // 进入城市区域
        ctx.fillStyle = '#f4a460';
        ctx.fillRect(0, 0, 320, 240);
    }

    // 风线效果
    for (let i = 0; i < 10; i++) {
        const y = (descentOffset * 3 + i * 30) % 240;
        drawLine(50 + i * 25, y, 55 + i * 25, y - 20, 'rgba(255,255,255,0.5)');
    }

    // 场景阶段
    if (descentPhase === 0) {
        // 飞机飞过
        drawPlane();
    } else if (descentPhase === 1) {
        // 直升机炸楼
        drawHelicopter();
        drawDamagedBuilding();
    } else if (descentPhase >= 2) {
        // 街道场景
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

    // 云和鸟
    drawClouds();
    drawBirds();

    // 聊天气泡
    if (chatTimer > 0) {
        drawChatBubble();
        chatTimer--;
    }
}

// 绘制飞机
function drawPlane() {
    const x = (320 - descentOffset * 5) % 400 - 50;
    drawRect(x, 80, 40, 8, '#c0c0c0');
    drawRect(x + 15, 75, 10, 5, '#808080');
    // 机翼
    drawRect(x + 5, 88, 25, 3, '#a0a0a0');
}

// 绘制直升机
function drawHelicopter() {
    const x = (descentOffset * 2) % 400 - 50;
    drawRect(x, 60, 30, 12, '#505050');
    drawRect(x + 25, 58, 15, 4, '#404040'); // 螺旋桨
    drawRect(x + 5, 72, 3, 8, '#303030'); // 尾翼
}

// 绘制被炸毁建筑
function drawDamagedBuilding() {
    const y = 150;
    // 建筑主体
    drawRect(200, y, 80, 90, COLORS.BUILDING);
    // 炸毁部分
    drawRect(220, y + 20, 40, 40, COLORS.BUILDING_DAMAGED);
    // 火焰
    for (let i = 0; i < 5; i++) {
        drawPixel(225 + i * 8, y + 30 + Math.sin(descentTimer * 0.2 + i) * 5, COLORS.FIRE);
    }
}

// 绘制街道
function drawStreet() {
    const ctx = getContext();

    // 地面/街道
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(0, 200, 320, 40);

    // 街道中心线
    drawRect(155, 205, 10, 30, '#ffff00');

    // 左侧建筑
    drawRect(20, 140, 60, 60, COLORS.BUILDING);
    drawRect(25, 120, 20, 20, COLORS.BUILDING); // 上面部分

    // 右侧建筑
    drawRect(240, 130, 70, 70, COLORS.BUILDING);

    // 鸟居
    const toriiX = 180;
    const toriiY = 100;
    drawRect(toriiX, toriiY, 4, 50, COLORS.TORII); // 左柱
    drawRect(toriiX + 40, toriiY, 4, 50, COLORS.TORII); // 右柱
    drawRect(toriiX - 5, toriiY - 5, 54, 6, COLORS.TORII); // 横梁

    // 靖国神社轮廓（远景）
    drawRect(100, 80, 60, 20, '#8b4513');

    // 火焰效果
    for (let i = 0; i < 8; i++) {
        const fx = 50 + i * 30;
        const fy = 180 - Math.abs(Math.sin(descentTimer * 0.15 + i)) * 15;
        drawRect(fx, fy, 4, 8, COLORS.FIRE);
    }

    // 炸坑
    drawRect(100, 210, 15, 5, '#2d2d2d');
    drawRect(200, 215, 10, 3, '#2d2d2d');
}

// 绘制标题画面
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

// 绘制结束画面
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

// 绘制失败画面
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

// 游戏主循环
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

// 启动游戏
initGame();