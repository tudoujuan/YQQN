// 圆球情侣 - 物理益智游戏
// 核心游戏逻辑

// Matter.js 模块别名
const Engine = Matter.Engine;
const Render = Matter.Render;
const World = Matter.World;
const Bodies = Matter.Bodies;
const Body = Matter.Body;
const Events = Matter.Events;
const Composite = Matter.Composite;
const Vector = Matter.Vector;

// 游戏状态
const GameState = {
    START: 'start',
    DRAWING: 'drawing',
    RUNNING: 'running',
    WIN: 'win',
    LOSE: 'lose'
};

// 游戏配置
const Config = {
    canvasWidth: 900,
    canvasHeight: 600,
    ballRadius: 25,
    maxInk: 1000,
    lineThickness: 6,
    gravity: 1.0,
    ballFriction: 0.0005,
    ballFrictionAir: 0.0001,
    ballFrictionStatic: 0.001,
    ballRestitution: 0.9,
    lineFriction: 0.002,
    lineFrictionStatic: 0.005,
    lineRestitution: 0.6
};

// 关卡数据
const Levels = [
    {
        id: 1,
        name: "初次相遇",
        blueBall: { x: 150, y: 300 },
        pinkBall: { x: 750, y: 300 },
        obstacles: [],
        ink: 800
    },
    {
        id: 2,
        name: "跨越障碍",
        blueBall: { x: 150, y: 200 },
        pinkBall: { x: 750, y: 400 },
        obstacles: [
            { x: 450, y: 350, width: 100, height: 200, angle: 0 }
        ],
        ink: 1000
    },
    {
        id: 3,
        name: "上下求索",
        blueBall: { x: 150, y: 500 },
        pinkBall: { x: 750, y: 100 },
        obstacles: [
            { x: 300, y: 250, width: 80, height: 300, angle: 0 },
            { x: 600, y: 350, width: 80, height: 300, angle: 0 }
        ],
        ink: 1200
    },
    {
        id: 4,
        name: "迷宫探险",
        blueBall: { x: 100, y: 100 },
        pinkBall: { x: 800, y: 500 },
        obstacles: [
            { x: 200, y: 200, width: 20, height: 300, angle: 0 },
            { x: 400, y: 400, width: 20, height: 300, angle: 0 },
            { x: 600, y: 200, width: 20, height: 300, angle: 0 },
            { x: 300, y: 100, width: 300, height: 20, angle: 0 },
            { x: 500, y: 300, width: 300, height: 20, angle: 0 }
        ],
        ink: 1500
    },
    {
        id: 5,
        name: "最终挑战",
        blueBall: { x: 150, y: 100 },
        pinkBall: { x: 750, y: 500 },
        obstacles: [
            { x: 300, y: 200, width: 100, height: 20, angle: 0 },
            { x: 450, y: 350, width: 100, height: 20, angle: -15 },
            { x: 600, y: 250, width: 100, height: 20, angle: 15 },
            { x: 450, y: 500, width: 200, height: 20, angle: 0 },
            { x: 150, y: 400, width: 150, height: 20, angle: 0 },
            { x: 750, y: 350, width: 100, height: 20, angle: 0 }
        ],
        ink: 2000
    }
];

// 游戏类
class BallCoupleGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.state = GameState.START;
        this.currentLevel = 0;
        this.ink = 0;
        this.maxInk = 0;
        
        this.isDrawing = false;
        this.currentLine = [];
        this.drawnLines = [];
        
        this.blueBall = null;
        this.pinkBall = null;
        this.obstacles = [];
        this.lineBodies = [];
        
        this.engine = null;
        this.world = null;
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.setupPhysics();
        this.setupEventListeners();
        this.gameLoop();
    }
    
    setupCanvas() {
        this.canvas.width = Config.canvasWidth;
        this.canvas.height = Config.canvasHeight;
    }
    
    setupPhysics() {
        this.engine = Engine.create();
        this.world = this.engine.world;
        this.world.gravity.y = Config.gravity;
        
        const ground = Bodies.rectangle(
            Config.canvasWidth / 2,
            Config.canvasHeight + 50,
            Config.canvasWidth,
            100,
            { 
                isStatic: true, 
                label: 'ground',
                friction: Config.lineFriction,
                frictionStatic: Config.lineFrictionStatic,
                restitution: Config.lineRestitution
            }
        );
        
        const leftWall = Bodies.rectangle(
            -50,
            Config.canvasHeight / 2,
            100,
            Config.canvasHeight,
            { 
                isStatic: true, 
                label: 'wall',
                friction: Config.lineFriction,
                frictionStatic: Config.lineFrictionStatic,
                restitution: Config.lineRestitution
            }
        );
        
        const rightWall = Bodies.rectangle(
            Config.canvasWidth + 50,
            Config.canvasHeight / 2,
            100,
            Config.canvasHeight,
            { 
                isStatic: true, 
                label: 'wall',
                friction: Config.lineFriction,
                frictionStatic: Config.lineFrictionStatic,
                restitution: Config.lineRestitution
            }
        );
        
        const ceiling = Bodies.rectangle(
            Config.canvasWidth / 2,
            -50,
            Config.canvasWidth,
            100,
            { 
                isStatic: true, 
                label: 'ceiling',
                friction: Config.lineFriction,
                frictionStatic: Config.lineFrictionStatic,
                restitution: Config.lineRestitution
            }
        );
        
        World.add(this.world, [ground, leftWall, rightWall, ceiling]);
    }
    
    setupEventListeners() {
        // 开始按钮
        document.getElementById('play-btn').addEventListener('click', () => {
            document.getElementById('start-screen').style.display = 'none';
            this.startLevel(0);
        });
        
        // 重置按钮
        document.getElementById('reset-btn').addEventListener('click', () => {
            this.resetLevel();
        });
        
        // 开始物理模拟按钮
        document.getElementById('start-btn').addEventListener('click', () => {
            this.startSimulation();
        });
        
        // 下一关按钮
        document.getElementById('next-btn').addEventListener('click', () => {
            this.nextLevel();
        });
        
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
    }
    
    handleMouseDown(e) {
        if (this.state !== GameState.DRAWING) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.isDrawing = true;
        this.currentLine = [{ x, y }];
    }
    
    handleMouseMove(e) {
        if (!this.isDrawing || this.state !== GameState.DRAWING) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const lastPoint = this.currentLine[this.currentLine.length - 1];
        const distance = Math.sqrt(
            Math.pow(x - lastPoint.x, 2) + Math.pow(y - lastPoint.y, 2)
        );
        
        if (distance > 5) {
            const inkCost = distance * 2;
            if (this.ink + inkCost <= this.maxInk) {
                this.ink += inkCost;
                this.currentLine.push({ x, y });
                this.updateInkDisplay();
            }
        }
    }
    
    handleMouseUp(e) {
        if (!this.isDrawing || this.state !== GameState.DRAWING) return;
        
        this.isDrawing = false;
        
        if (this.currentLine.length >= 2) {
            this.drawnLines.push([...this.currentLine]);
            this.createLineBodies(this.currentLine);
        }
        
        this.currentLine = [];
    }
    
    handleTouchStart(e) {
        e.preventDefault();
        const touch = e.touches[0];
        this.handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    handleTouchMove(e) {
        e.preventDefault();
        const touch = e.touches[0];
        this.handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    handleTouchEnd(e) {
        e.preventDefault();
        this.handleMouseUp({});
    }
    
    createLineBodies(points) {
        if (points.length < 2) return;
        
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];
            
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx);
            
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            
            const lineBody = Bodies.rectangle(
                midX,
                midY,
                length,
                Config.lineThickness,
                {
                    isStatic: true,
                    angle: angle,
                    friction: Config.lineFriction,
                    frictionStatic: Config.lineFrictionStatic,
                    restitution: Config.lineRestitution,
                    label: 'drawnLine',
                    render: {
                        fillStyle: '#333',
                        strokeStyle: '#222'
                    }
                }
            );
            
            this.lineBodies.push(lineBody);
            World.add(this.world, lineBody);
        }
    }
    
    startLevel(levelIndex) {
        this.currentLevel = levelIndex;
        const level = Levels[levelIndex];
        
        this.clearLevel();
        
        this.state = GameState.DRAWING;
        this.ink = 0;
        this.maxInk = level.ink;
        this.drawnLines = [];
        this.currentLine = [];
        
        document.getElementById('current-level').textContent = `关卡: ${level.id}`;
        this.updateInkDisplay();
        document.getElementById('start-btn').style.display = 'inline';
        document.getElementById('next-btn').style.display = 'none';
        document.getElementById('game-message').style.display = 'none';
        
        this.blueBall = Bodies.circle(
            level.blueBall.x,
            level.blueBall.y,
            Config.ballRadius,
            {
                isStatic: true,
                friction: Config.ballFriction,
                frictionAir: Config.ballFrictionAir,
                frictionStatic: Config.ballFrictionStatic,
                restitution: Config.ballRestitution,
                density: 0.001,
                label: 'blueBall'
            }
        );
        
        this.pinkBall = Bodies.circle(
            level.pinkBall.x,
            level.pinkBall.y,
            Config.ballRadius,
            {
                isStatic: true,
                friction: Config.ballFriction,
                frictionAir: Config.ballFrictionAir,
                frictionStatic: Config.ballFrictionStatic,
                restitution: Config.ballRestitution,
                density: 0.001,
                label: 'pinkBall'
            }
        );
        
        this.obstacles = [];
        level.obstacles.forEach(obs => {
            const obstacle = Bodies.rectangle(
                obs.x,
                obs.y,
                obs.width,
                obs.height,
                {
                    isStatic: true,
                    angle: obs.angle * Math.PI / 180,
                    label: 'obstacle',
                    friction: Config.lineFriction,
                    frictionStatic: Config.lineFrictionStatic,
                    restitution: Config.lineRestitution
                }
            );
            this.obstacles.push(obstacle);
            World.add(this.world, obstacle);
        });
        
        World.add(this.world, [this.blueBall, this.pinkBall]);
    }
    
    clearLevel() {
        if (this.blueBall) {
            World.remove(this.world, this.blueBall);
        }
        if (this.pinkBall) {
            World.remove(this.world, this.pinkBall);
        }
        
        this.obstacles.forEach(obs => {
            World.remove(this.world, obs);
        });
        
        this.lineBodies.forEach(line => {
            World.remove(this.world, line);
        });
        
        this.obstacles = [];
        this.lineBodies = [];
        this.drawnLines = [];
    }
    
    resetLevel() {
        this.startLevel(this.currentLevel);
    }
    
    nextLevel() {
        if (this.currentLevel < Levels.length - 1) {
            this.startLevel(this.currentLevel + 1);
        } else {
            this.showMessage('恭喜通关！你是真正的媒人！');
            document.getElementById('next-btn').style.display = 'none';
        }
    }
    
    startSimulation() {
        if (this.state !== GameState.DRAWING) return;
        
        this.state = GameState.RUNNING;
        document.getElementById('start-btn').style.display = 'none';
        
        Body.setStatic(this.blueBall, false);
        Body.setStatic(this.pinkBall, false);
    }
    
    updateInkDisplay() {
        const percentage = Math.round((1 - this.ink / this.maxInk) * 100);
        document.getElementById('ink-level').textContent = `墨水: ${percentage}%`;
    }
    
    showMessage(msg) {
        const msgEl = document.getElementById('game-message');
        msgEl.textContent = msg;
        msgEl.style.display = 'block';
    }
    
    checkCollision() {
        if (this.state !== GameState.RUNNING) return;
        
        if (!this.blueBall || !this.pinkBall) return;
        
        const dx = this.blueBall.position.x - this.pinkBall.position.x;
        const dy = this.blueBall.position.y - this.pinkBall.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < Config.ballRadius * 2) {
            this.state = GameState.WIN;
            this.showMessage('相遇成功！');
            document.getElementById('next-btn').style.display = 'inline';
        }
    }
    
    update() {
        if (this.state === GameState.RUNNING) {
            Engine.update(this.engine, 1000 / 60);
            this.checkCollision();
        }
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.renderGrid();
        
        if (this.state === GameState.START) return;
        
        this.renderObstacles();
        
        this.renderDrawnLines();
        
        if (this.currentLine.length > 1) {
            this.renderLine(this.currentLine, '#e91e63');
        }
        
        this.renderBalls();
    }
    
    renderGrid() {
        this.ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x < this.canvas.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.canvas.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    renderObstacles() {
        this.ctx.fillStyle = '#607d8b';
        this.ctx.strokeStyle = '#455a64';
        this.ctx.lineWidth = 2;
        
        this.obstacles.forEach(obs => {
            this.ctx.save();
            this.ctx.translate(obs.position.x, obs.position.y);
            this.ctx.rotate(obs.angle);
            
            const width = Math.max(...obs.vertices.map(v => v.x)) - Math.min(...obs.vertices.map(v => v.x));
            const height = Math.max(...obs.vertices.map(v => v.y)) - Math.min(...obs.vertices.map(v => v.y));
            
            this.ctx.fillRect(-width / 2, -height / 2, width, height);
            this.ctx.strokeRect(-width / 2, -height / 2, width, height);
            this.ctx.restore();
        });
    }
    
    renderDrawnLines() {
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.lineBodies.forEach(line => {
            this.ctx.save();
            this.ctx.translate(line.position.x, line.position.y);
            this.ctx.rotate(line.angle);
            
            const width = line.bounds.max.x - line.bounds.min.x;
            
            this.ctx.fillStyle = '#333';
            this.ctx.fillRect(-width / 2, -Config.lineThickness / 2, width, Config.lineThickness);
            
            this.ctx.fillStyle = '#555';
            this.ctx.fillRect(-width / 2, -Config.lineThickness / 2 + 1, width, Config.lineThickness / 2);
            
            this.ctx.restore();
        });
    }
    
    renderLine(points, color) {
        if (points.length < 2) return;
        
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = Config.lineThickness;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, points[0].y);
        
        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(points[i].x, points[i].y);
        }
        
        this.ctx.stroke();
    }
    
    renderBalls() {
        if (!this.blueBall || !this.pinkBall) return;
        
        this.renderBall(this.blueBall, '#2196f3', '#1565c0');
        this.renderBall(this.pinkBall, '#e91e63', '#c2185b');
    }
    
    renderBall(ball, mainColor, shadowColor) {
        const x = ball.position.x;
        const y = ball.position.y;
        const radius = Config.ballRadius;
        
        this.ctx.save();
        
        this.ctx.beginPath();
        this.ctx.arc(x + 3, y + 3, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fill();
        
        const gradient = this.ctx.createRadialGradient(
            x - radius * 0.3,
            y - radius * 0.3,
            0,
            x,
            y,
            radius
        );
        gradient.addColorStop(0, 'white');
        gradient.addColorStop(0.3, mainColor);
        gradient.addColorStop(1, shadowColor);
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.strokeStyle = shadowColor;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        this.ctx.restore();
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 页面加载完成后初始化游戏
window.addEventListener('load', () => {
    new BallCoupleGame();
});
