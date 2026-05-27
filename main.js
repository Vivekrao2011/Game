// UI Elements
const lobbyScreen = document.getElementById('lobby-screen');
const hudScreen = document.getElementById('hud-screen');
const startBtn = document.getElementById('start-btn');
const matchmakingStatus = document.getElementById('matchmaking-status');
const killFeed = document.getElementById('kill-feed');

// Game State
let gameState = 'LOBBY'; // LOBBY, MATCHMAKING, INGAME

// --- UI Logic ---
startBtn.addEventListener('click', () => {
    if (gameState === 'LOBBY') {
        gameState = 'MATCHMAKING';
        startBtn.textContent = 'CANCEL';
        startBtn.style.background = '#888';
        matchmakingStatus.classList.remove('hidden');
        
        // Simulate matchmaking delay
        setTimeout(() => {
            if (gameState === 'MATCHMAKING') {
                startGame();
            }
        }, 3000);
    } else if (gameState === 'MATCHMAKING') {
        gameState = 'LOBBY';
        startBtn.textContent = 'START';
        startBtn.style.background = 'var(--primary-color)';
        matchmakingStatus.classList.add('hidden');
    }
});

function startGame() {
    gameState = 'INGAME';
    lobbyScreen.classList.add('hidden');
    hudScreen.classList.remove('hidden');
    init3DGame();
    
    // Simulate a kill feed message
    setTimeout(() => addKillMessage('GUEST_7734', 'Bot_Sniper99'), 5000);
}

function addKillMessage(killer, victim) {
    const msg = document.createElement('div');
    msg.className = 'kill-message';
    msg.innerHTML = `<span class="killer">${killer}</span> 🔫 <span class="victim">${victim}</span>`;
    killFeed.appendChild(msg);
    setTimeout(() => {
        msg.style.opacity = '0';
        setTimeout(() => msg.remove(), 300);
    }, 4000);
}

// --- Three.js 3D Engine Setup ---
let scene, camera, renderer, playerBox;
let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
let velocity = new THREE.Vector3();
let direction = new THREE.Vector3();
let prevTime = performance.now();

// We need a simple PointerLock controls implementation since we don't have modules
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const PI_2 = Math.PI / 2;

function init3DGame() {
    if (scene) return; // Already initialized

    const container = document.getElementById('game-container');
    const canvas = document.getElementById('game-canvas');

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.Fog(0x050505, 10, 50);

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.y = 1.6; // Player height

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffaa00, 1.5);
    dirLight.position.set(-20, 50, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    // Grid / Ground
    const gridHelper = new THREE.GridHelper(100, 100, 0x00f0ff, 0x222222);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    const groundGeo = new THREE.PlaneGeometry(100, 100);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Obstacles
    const boxGeo = new THREE.BoxGeometry(2, 2, 2);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
    for (let i = 0; i < 50; i++) {
        const box = new THREE.Mesh(boxGeo, boxMat);
        box.position.x = Math.floor(Math.random() * 40 - 20);
        box.position.y = 1;
        box.position.z = Math.floor(Math.random() * 40 - 20);
        box.castShadow = true;
        box.receiveShadow = true;
        scene.add(box);
    }

    // Input Handling
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    
    // Pointer Lock for mouse look
    document.body.addEventListener('click', () => {
        if (gameState === 'INGAME') {
            document.body.requestPointerLock();
        }
    });

    document.addEventListener('mousemove', (event) => {
        if (document.pointerLockElement === document.body) {
            const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
            const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;

            euler.setFromQuaternion(camera.quaternion);
            euler.y -= movementX * 0.002;
            euler.x -= movementY * 0.002;
            euler.x = Math.max(-PI_2, Math.min(PI_2, euler.x));
            camera.quaternion.setFromEuler(euler);
        }
    });

    // Resize handling
    window.addEventListener('resize', onWindowResize);

    // Start loop
    animate();
}

function onKeyDown(event) {
    switch (event.code) {
        case 'ArrowUp':
        case 'KeyW': moveForward = true; break;
        case 'ArrowLeft':
        case 'KeyA': moveLeft = true; break;
        case 'ArrowDown':
        case 'KeyS': moveBackward = true; break;
        case 'ArrowRight':
        case 'KeyD': moveRight = true; break;
        case 'Space': 
            // Simple jump logic
            if (camera.position.y <= 1.61) velocity.y += 10; 
            break;
    }
}

function onKeyUp(event) {
    switch (event.code) {
        case 'ArrowUp':
        case 'KeyW': moveForward = false; break;
        case 'ArrowLeft':
        case 'KeyA': moveLeft = false; break;
        case 'ArrowDown':
        case 'KeyS': moveBackward = false; break;
        case 'ArrowRight':
        case 'KeyD': moveRight = false; break;
    }
}

function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    if (gameState === 'INGAME') {
        const time = performance.now();
        const delta = (time - prevTime) / 1000;

        // Friction
        velocity.x -= velocity.x * 10.0 * delta;
        velocity.z -= velocity.z * 10.0 * delta;
        velocity.y -= 9.8 * 3.0 * delta; // Gravity

        direction.z = Number(moveForward) - Number(moveBackward);
        direction.x = Number(moveRight) - Number(moveLeft);
        direction.normalize();

        if (moveForward || moveBackward) velocity.z -= direction.z * 40.0 * delta;
        if (moveLeft || moveRight) velocity.x -= direction.x * 40.0 * delta;

        // Apply movement relative to camera rotation
        const camRight = new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
        const camForward = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
        
        // Remove vertical component for ground movement
        camRight.y = 0; camRight.normalize();
        camForward.y = 0; camForward.normalize();

        camera.position.addScaledVector(camRight, -velocity.x * delta);
        camera.position.addScaledVector(camForward, -velocity.z * delta);
        camera.position.y += velocity.y * delta;

        // Floor collision
        if (camera.position.y < 1.6) {
            velocity.y = 0;
            camera.position.y = 1.6;
        }

        renderer.render(scene, camera);
        prevTime = time;
    }
}
