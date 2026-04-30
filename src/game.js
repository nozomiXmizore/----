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

// 图片素材
const images = {};
let imagesLoaded = 0;
const totalImages = 5;
let imagesChecked = false;

function checkImages() {
    // 检查图片是否加载成功
    const imageList = [
        { name: 'plane', path: 'generated-images/pixel_art_plane_sprite__8_bit__2026-04-30T15-36-55.png' },
        { name: 'helicopter', path: 'generated-images/pixel_art_helicopter__8_bit_mi_2026-04-30T15-37-37.png' },
        { name: 'torii', path: 'generated-images/pixel_art_torii_gate_red_shrin_2026-04-30T15-36-43.png' },
        { name: 'cloud', path: 'generated-images/pixel_art_fluffy_cloud__8_bit__2026-04-30T15-37-39.png' },
        { name: 'bird', path: 'generated-images/pixel_art_tiny_bird_8_bit_2026-04-30T15-39-45.png' }
    ];

    imageList.forEach(item => {
        const img = new Image();
        img.onload = () => {
            images[item.name] = img;
            imagesLoaded++;
        };
        img.onerror = () => {
            imagesLoaded++;
        };
        img.src = item.path;
    });
}

function drawImagePixel(name, x, y, w, h) {
    const img = images[name];
    if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x, y, w, h);
        return true;
    }
    return false;
}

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
let worldY = 0;
let altitude = 5000;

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
for (let i = 0; i < 6; i++) {
    clouds.push({
        x: Math.random() * 280 + 20,
        worldY: Math.random() * 200,
        size: Math.random() * 50 + 30,
        speed: Math.random() * 3 + 2
    });
}

// 飞鸟
const birds = [];
for (let i = 0; i < 4; i++) {
    birds.push({
        x: Math.random() * 280 + 20,
        worldY: Math.random() * 150,
        speed: Math.random() * 3 + 2,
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
        worldY = 0;
        altitude = 5000;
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
                    altitude = 5000;
                }, 1500);
            }
            break;
        }
    }
}

function drawCockpit() {
    const ctx = getContext();

    // 窗外天空背景
    if (isScreenBright) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 140);
        gradient.addColorStop(0, '#4a90d9');
        gradient.addColorStop(1, '#87ceeb');
        ctx.fillStyle = gradient;
    } else {
        ctx.fillStyle = '#1a1a2e';
    }
    ctx.fillRect(80, 40, 160, 120);

    // 窗外元素
    drawOutsideWorld();

    // 顶部金属框架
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

    // 金属支架
    drawRect(75, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(77, 100, 15, 8, COLORS.METAL);
    drawRect(235, 35, 10, 125, COLORS.METAL_LIGHT);
    drawRect(228, 100, 15, 8, COLORS.METAL);

    // 底部控制区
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

function drawOutsideWorld() {
    // 云朵
    for (const cloud of clouds) {
        const screenY = 130 - (cloud.worldY - worldY) * 0.4;
        if (screenY > -60 && screenY < 160) {
            const cx = cloud.x;
            const size = cloud.size;
            ctx.fillStyle = isScreenBright ? '#ffffff' : '#4a5568';

            // 尝试用图片
            if (!drawImagePixel('cloud', cx - size/2, screenY - size/3, size, size * 0.8)) {
                ctx.fillRect(cx - size/2, screenY, size, size * 0.6);
                ctx.fillRect(cx - size/3, screenY - size/4, size * 0.7, size/3);
                ctx.fillRect(cx - size/4, screenY + size/4, size * 0.5, size/4);
            }
        }
        cloud.worldY += cloud.speed;
        if (cloud.worldY - worldY > 350) {
            cloud.worldY = worldY - 50;
        }
    }

    // 飞鸟
    for (const bird of birds) {
        const screenY = 110 - (bird.worldY - worldY) * 0.5;
        if (screenY > -20 && screenY < 140) {
            ctx.fillStyle = isScreenBright ? '#2d3436' : '#4a5568';
            ctx.fillRect(bird.x, screenY, 6, 3);
            if (bird.wing > 5) {
                ctx.fillRect(bird.x + 1, screenY - 2, 4, 2);
            }
        }
        bird.worldY += bird.speed;
        if (bird.worldY - worldY > 300) {
            bird.worldY = worldY - 30;
        }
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

    // 天空渐变
    const skyGradient = ctx.createLinearGradient(0, 0, 0, 240);
    if (descentPhase === 0) {
        skyGradient.addColorStop(0, '#1a3a6e');
        skyGradient.addColorStop(1, '#4a7ab5');
    } else if (descentPhase === 1) {
        skyGradient.addColorStop(0, '#3a4a5a');
        skyGradient.addColorStop(1, '#7a8a9a');
    } else {
        skyGradient.addColorStop(0, '#5d6d7e');
        skyGradient.addColorStop(1, '#9aaebe');
    }
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, 320, 240);

    // 风线
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
        const lineWorldY = worldY * 6 + i * 120;
        const screenY = (lineWorldY % 280) - 10;
        ctx.beginPath();
        ctx.moveTo(50 + i * 100, screenY);
        ctx.lineTo(80 + i * 100, screenY - 50);
        ctx.stroke();
    }

    drawDescentElements();
    drawAltitudeIndicator();

    descentOffset += 2;
    worldY += 4;
    altitude = Math.max(0, altitude - 15);
    descentTimer++;

    // 阶段切换逻辑 - 限制阶段数，到达地面时强制进入下一阶段
    if (descentPhase === 0 && altitude < 3500) {
        descentPhase = 1;
        descentTimer = 0;
    } else if (descentPhase === 1 && altitude < 1500) {
        descentPhase = 2;
        descentTimer = 0;
    } else if (descentPhase === 2 && altitude < 300) {
        descentPhase = 3;
        descentTimer = 0;
    }

    // 到达地面
    if (altitude <= 0 && currentState === GameState.DESCENT) {
        currentState = GameState.DUST;
        dustOpacity = 0;
        descentTimer = 0;
    }
}

function drawDescentElements() {
    const ctx = getContext();

    // 运输机 - 从下方飞入向上移动
    const planeWorldY = 800 - worldY * 5;
    const planeScreenY = planeWorldY;
    const planeX = 40 + Math.sin(worldY * 0.03) * 60;

    if (planeScreenY > -100 && planeScreenY < 280) {
        if (!drawImagePixel('plane', planeX, planeScreenY, 90, 30)) {
            ctx.fillStyle = '#4a5568';
            ctx.fillRect(planeX, planeScreenY, 90, 25);
            ctx.fillRect(planeX + 80, planeScreenY + 5, 20, 15);
            ctx.fillStyle = '#5a6578';
            ctx.fillRect(planeX + 20, planeScreenY - 12, 50, 10);
            ctx.fillRect(planeX + 20, planeScreenY + 25, 50, 10);
        }
    }

    // 直升机
    const heliWorldY = 1000 - worldY * 4;
    const heliScreenY = heliWorldY;
    const heliX = 150 + Math.sin(worldY * 0.05) * 80;

    if (heliScreenY > -80 && heliScreenY < 280) {
        if (!drawImagePixel('helicopter', heliX, heliScreenY, 70, 30)) {
            ctx.fillStyle = '#3d5c3d';
            ctx.fillRect(heliX, heliScreenY, 55, 22);
            ctx.fillRect(heliX + 55, heliScreenY - 5, 30, 8);
        }
    }

    // 建筑群
    const buildingData = [
        { x: 200, worldY: 400, w: 100, h: 130 },
        { x: 30, worldY: 550, w: 85, h: 100 },
        { x: 120, worldY: 480, w: 75, h: 110 },
        { x: 250, worldY: 650, w: 70, h: 90 }
    ];

    for (const b of buildingData) {
        const screenY = 180 - (b.worldY - worldY * 2.5);
        if (screenY > -150 && screenY < 280) {
            ctx.fillStyle = COLORS.BUILDING;
            ctx.fillRect(b.x, screenY, b.w, b.h);
            ctx.fillStyle = '#ffff00';
            for (let wy = 15; wy < b.h - 15; wy += 18) {
                for (let wx = 12; wx < b.w - 18; wx += 20) {
                    if (Math.random() > 0.4) {
                        ctx.fillRect(b.x + wx, screenY + wy, 10, 12);
                    }
                }
            }
            if (b.worldY > 500) {
                ctx.fillStyle = COLORS.BUILDING_DAMAGED;
                ctx.fillRect(b.x + 15, screenY + 30, b.w * 0.5, b.h * 0.4);
                for (let i = 0; i < 5; i++) {
                    const fx = b.x + 25 + i * 12;
                    const fy = screenY + 40 + Math.sin(descentTimer * 0.3 + i) * 10;
                    ctx.fillStyle = COLORS.FIRE;
                    ctx.fillRect(fx, fy, 6, 16);
                }
            }
        }
    }

    // 鸟居
    const toriiWorldY = 700 - worldY * 2;
    const toriiScreenY = toriiWorldY;

    if (toriiScreenY > -100 && toriiScreenY < 200) {
        if (!drawImagePixel('torii', 130, toriiScreenY, 60, 80)) {
            ctx.fillStyle = COLORS.TORII;
            ctx.fillRect(140, toriiScreenY, 8, 90);
            ctx.fillRect(192, toriiScreenY, 8, 90);
            ctx.fillRect(130, toriiScreenY - 12, 78, 12);
            ctx.fillRect(126, toriiScreenY - 20, 86, 8);
        }
    }

    // 靖国神社
    const shrineWorldY = 850 - worldY * 1.5;
    const shrineScreenY = shrineWorldY;

    if (shrineScreenY > -50 && shrineScreenY < 120) {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(70, shrineScreenY, 70, 35);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(85, shrineScreenY - 18, 40, 20);
    }
}

function drawAltitudeIndicator() {
    const ctx = getContext();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(295, 50, 20, 140);

    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText('ALT', 297, 55);

    const altPercent = Math.max(0, Math.min(1, altitude / 5000));
    ctx.fillStyle = '#333';
    ctx.fillRect(298, 60, 14, 120);

    const altColor = altitude > 3000 ? '#00ff00' : altitude > 1000 ? '#ffff00' : '#ff0000';
    ctx.fillStyle = altColor;
    ctx.fillRect(298, 60, 14, 120 * altPercent);

    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText(Math.floor(altitude) + 'm', 292, 200);
}

function drawDust() {
    const ctx = getContext();

    dustOpacity = Math.min(1, dustOpacity + 0.012);

    ctx.fillStyle = '#a89060';
    ctx.fillRect(0, 0, 320, 240);

    for (let i = 0; i < 60; i++) {
        const x = (i * 47 + descentTimer * 4) % 340 - 10;
        const y = (i * 31 + descentTimer * 3) % 250;
        const size = (i % 5) + 3;
        ctx.fillStyle = `rgba(160, 140, 100, ${dustOpacity * 0.85})`;
        ctx.fillRect(x, y, size, size);
    }

    ctx.strokeStyle = `rgba(200, 180, 140, ${dustOpacity * 0.5})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
        const y = 80 + i * 60;
        ctx.beginPath();
        ctx.moveTo(0, y + descentTimer % 20);
        ctx.lineTo(320, y + 50 + descentTimer % 20);
        ctx.stroke();
    }

    descentTimer++;

    if (descentTimer > 150) {
        dustOpacity -= 0.02;
        if (dustOpacity <= 0) {
            currentState = GameState.BATTLE;
            chatBubble = '开始歼灭';
            chatTimer = 150;
        }
    }

    if (dustOpacity < 0.5) {
        const fadeIn = 1 - dustOpacity / 0.5;
        ctx.globalAlpha = fadeIn;
        drawStreet();
        ctx.globalAlpha = 1;
    }
}

function drawStreet() {
    const ctx = getContext();

    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, 195, 320, 45);

    ctx.fillStyle = '#ffff00';
    for (let i = 0; i < 6; i++) {
        const lineY = 205 + (worldY * 3 + i * 18) % 25;
        ctx.fillRect(155, lineY, 10, 12);
    }

    ctx.fillStyle = COLORS.BUILDING;
    ctx.fillRect(10, 125, 80, 75);
    ctx.fillRect(20, 105, 30, 25);

    ctx.fillRect(230, 115, 85, 85);
    ctx.fillRect(255, 90, 35, 30);

    const toriiY = 55;
    ctx.fillStyle = COLORS.TORII;
    ctx.fillRect(140, toriiY, 8, 95);
    ctx.fillRect(192, toriiY, 8, 95);
    ctx.fillRect(130, toriiY - 12, 78, 12);
    ctx.fillRect(126, toriiY - 20, 86, 8);

    ctx.fillStyle = '#6b4423';
    ctx.fillRect(60, 30, 70, 40);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(78, 18, 35, 18);

    for (let i = 0; i < 15; i++) {
        const fx = 20 + i * 22;
        const fy = 155 + Math.sin(worldY * 0.15 + i) * 12;
        ctx.fillStyle = COLORS.FIRE;
        ctx.fillRect(fx, fy, 6, 18);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(fx + 1, fy + 3, 4, 10);
    }

    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(65, 205, 28, 9);
    ctx.fillRect(175, 210, 20, 7);
    ctx.fillRect(255, 200, 25, 8);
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
    checkImages();
    canvas = document.getElementById('game');
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('mousemove', handleMouseMove);
    gameLoop();
}

document.addEventListener('DOMContentLoaded', startGame);