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

function clear(color = COLORS.BLACK) {
    ctx.fillStyle = color;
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

export {
    init, COLORS, drawPixel, drawRect, drawLine,
    clear, getContext, getWidth, getHeight
};