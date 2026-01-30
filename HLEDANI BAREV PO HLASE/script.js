/* ============================================
   DĚTSKÁ HRA - UČENÍ BAREV
   Kompletní JavaScript logika
   ============================================ */

// ============================================
// KONFIGURACE BAREV
// ============================================

const BARVY = {
    lehka: [
        { nazev: 'červená', nazevBezHacku: 'cervena', hex: '#E63946', audio: 'cervena' },
        { nazev: 'zelená', nazevBezHacku: 'zelena', hex: '#06D6A0', audio: 'zelena' },
        { nazev: 'modrá', nazevBezHacku: 'modra', hex: '#118AB2', audio: 'modra' },
        { nazev: 'černá', nazevBezHacku: 'cerna', hex: '#1A1A1A', audio: 'cerna' },
        { nazev: 'bílá', nazevBezHacku: 'bila', hex: '#FFFFFF', audio: 'bila' }
    ]
};

// ============================================
// STAV HRY
// ============================================

let currentDifficulty = null;
let currentColors = [];
let targetColor = null;
let isPlaying = false;
let audioQueue = [];
let isPlayingAudio = false;

// Statistiky
let stats = {
    totalRounds: 0,
    correctFirst: 0,
    colorAttempts: {}, // { 'cervena': { correct: 5, wrong: 2 } }
    currentRoundAttempts: 0
};

// ============================================
// ELEMENTY DOM
// ============================================

const menuScreen = document.getElementById('menuScreen');
const gameScreen = document.getElementById('gameScreen');
const colorGrid = document.getElementById('colorGrid');
const backButton = document.getElementById('backButton');
const repeatButton = document.getElementById('repeatButton');
const parentButton = document.getElementById('parentButton');
const parentMenu = document.getElementById('parentMenu');
const closeParentMenu = document.getElementById('closeParentMenu');
const resetStatsBtn = document.getElementById('resetStats');
const confettiCanvas = document.getElementById('confetti');

// ============================================
// INICIALIZACE
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    setupEventListeners();
    initConfetti();
});

// ============================================
// EVENT LISTENERY
// ============================================

function setupEventListeners() {
    // Tlačítka obtížnosti
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const difficulty = btn.dataset.difficulty;
            playAudio(`obtiznost_${difficulty}`, () => {
                startGame(difficulty);
            });
        });
    });

    // Tlačítko zpět
    backButton.addEventListener('click', () => {
        stopAllAudio();
        goToMenu();
    });

    // Tlačítko zopakovat
    repeatButton.addEventListener('click', () => {
        if (targetColor) {
            playAudio(`najdi_${targetColor.audio}`);
        }
    });

    // Rodičovské menu
    parentButton.addEventListener('click', () => {
        openParentMenu();
    });

    closeParentMenu.addEventListener('click', () => {
        closeParentMenuFunc();
    });

    parentMenu.addEventListener('click', (e) => {
        if (e.target === parentMenu) {
            closeParentMenuFunc();
        }
    });

    // Reset statistik
    resetStatsBtn.addEventListener('click', () => {
        if (confirm('Opravdu chcete vynulovat všechny statistiky?')) {
            resetStats();
            updateStatsDisplay();
        }
    });
}

// ============================================
// NAVIGACE
// ============================================

function startGame(difficulty) {
    currentDifficulty = difficulty;
    currentColors = BARVY[difficulty];
    
    // Inicializace statistik pro barvy
    currentColors.forEach(color => {
        if (!stats.colorAttempts[color.audio]) {
            stats.colorAttempts[color.audio] = { correct: 0, wrong: 0 };
        }
    });

    menuScreen.classList.remove('active');
    gameScreen.classList.add('active');
    backButton.style.display = 'flex';
    repeatButton.classList.add('visible');
    
    createColorGrid();
    startNewRound();
}

function goToMenu() {
    isPlaying = false;
    audioQueue = [];
    
    gameScreen.classList.remove('active');
    menuScreen.classList.add('active');
    backButton.style.display = 'none';
    repeatButton.classList.remove('visible');
    
    colorGrid.innerHTML = '';
}

function openParentMenu() {
    updateStatsDisplay();
    parentMenu.classList.remove('hidden');
    parentMenu.classList.add('visible');
}

function closeParentMenuFunc() {
    parentMenu.classList.remove('visible');
    setTimeout(() => {
        parentMenu.classList.add('hidden');
    }, 300);
}

// ============================================
// VYTVOŘENÍ HERNÍHO POLE
// ============================================

function createColorGrid() {
    colorGrid.innerHTML = '';
    
    // Nastavení třídy pro počet sloupců
    colorGrid.className = 'color-grid';
    colorGrid.classList.add(`cols-${currentColors.length}`);
    
    // Vytvoření barevných políček
    currentColors.forEach(color => {
        const box = document.createElement('div');
        box.className = 'color-box';
        box.style.backgroundColor = color.hex;
        box.dataset.color = color.audio;
        
        box.addEventListener('click', () => handleColorClick(color, box));
        
        colorGrid.appendChild(box);
    });
}

// ============================================
// HERNÍ LOGIKA
// ============================================

function startNewRound() {
    if (!isPlaying) {
        isPlaying = true;
        stats.currentRoundAttempts = 0;
        
        // Náhodný výběr cílové barvy
        targetColor = currentColors[Math.floor(Math.random() * currentColors.length)];
        
        // Odstranění předchozích animací
        document.querySelectorAll('.color-box').forEach(box => {
            box.classList.remove('correct', 'wrong');
        });
        
        // Přehrání instrukce
        setTimeout(() => {
            playAudio(`najdi_${targetColor.audio}`);
        }, 500);
    }
}

function handleColorClick(clickedColor, boxElement) {
    if (!isPlaying) return;
    
    stats.currentRoundAttempts++;
    
    if (clickedColor.audio === targetColor.audio) {
        // SPRÁVNĚ!
        handleCorrectAnswer(boxElement);
    } else {
        // ŠPATNĚ!
        handleWrongAnswer(clickedColor, boxElement);
    }
}

function handleCorrectAnswer(boxElement) {
    isPlaying = false;
    
    // Animace
    boxElement.classList.add('correct');
    
    // Konfety!
    launchConfetti();
    
    // Statistiky
    stats.totalRounds++;
    if (stats.currentRoundAttempts === 1) {
        stats.correctFirst++;
    }
    stats.colorAttempts[targetColor.audio].correct++;
    saveStats();
    
    // Audio sekvence
    const praises = ['spravne', 'vyborne', 'super'];
    const randomPraise = praises[Math.floor(Math.random() * praises.length)];
    
    playAudioSequence([
        randomPraise,
        `vyborne_${targetColor.audio}`
    ], () => {
        // Po 1 sekundě nové kolo
        setTimeout(() => {
            startNewRound();
        }, 1000);
    });
}

function handleWrongAnswer(clickedColor, boxElement) {
    // Animace
    boxElement.classList.add('wrong');
    setTimeout(() => {
        boxElement.classList.remove('wrong');
    }, 400);
    
    // Statistiky
    stats.colorAttempts[clickedColor.audio].wrong++;
    saveStats();
    
    // Audio sekvence: "Tohle je [kliknutá barva]" + "Zkus najít [správná barva]"
    playAudioSequence([
        `tohle_je_${clickedColor.audio}`,
        `zkus_najit_${targetColor.audio}`
    ]);
}

// ============================================
// AUDIO SYSTÉM
// ============================================

// Debug režim - nastavte na true pro testování BEZ audio souborů
const DEBUG_MODE = false;

function playAudio(filename, callback) {
    // Debug režim - přeskočí audio
    if (DEBUG_MODE) {
        console.log('🎵 [DEBUG] Přehrávám:', filename);
        if (callback) setTimeout(callback, 800);
        return;
    }
    
    const audio = new Audio(`audio/${filename}.mp3`);
    
    audio.addEventListener('ended', () => {
        if (callback) callback();
    });
    
    audio.addEventListener('error', (e) => {
        console.error(`❌ Chyba při přehrávání: audio/${filename}.mp3`);
        console.error('💡 Tip: Zkontrolujte, že soubor existuje a je správně pojmenovaný');
        console.error('📋 Seznam všech potřebných souborů je v CHECKLIST.md');
        // Pokračuj i při chybě, aby hra nezamrzla
        if (callback) setTimeout(callback, 500);
    });
    
    audio.play().catch(err => {
        console.error(`❌ Nelze přehrát audio: ${filename}`, err);
        console.error('💡 Možné příčiny:');
        console.error('   1. Soubor neexistuje ve složce audio/');
        console.error('   2. Špatný formát souboru (musí být MP3)');
        console.error('   3. Špatný název souboru (zkontrolujte CHECKLIST.md)');
        // Pokračuj i při chybě
        if (callback) setTimeout(callback, 500);
    });
}

function playAudioSequence(filenames, finalCallback) {
    audioQueue = [...filenames];
    playNextInQueue(finalCallback);
}

function playNextInQueue(finalCallback) {
    if (audioQueue.length === 0) {
        if (finalCallback) finalCallback();
        return;
    }
    
    const nextFile = audioQueue.shift();
    playAudio(nextFile, () => {
        // Krátká pauza mezi nahrávkami
        setTimeout(() => {
            playNextInQueue(finalCallback);
        }, 300);
    });
}

function stopAllAudio() {
    audioQueue = [];
    // Zastavení všech audio elementů
    document.querySelectorAll('audio').forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
    });
}

// ============================================
// STATISTIKY
// ============================================

function loadStats() {
    const saved = localStorage.getItem('colorGameStats');
    if (saved) {
        stats = JSON.parse(saved);
    }
}

function saveStats() {
    localStorage.setItem('colorGameStats', JSON.stringify(stats));
}

function resetStats() {
    stats = {
        totalRounds: 0,
        correctFirst: 0,
        colorAttempts: {},
        currentRoundAttempts: 0
    };
    saveStats();
}

function updateStatsDisplay() {
    // Základní statistiky
    document.getElementById('totalRounds').textContent = stats.totalRounds;
    document.getElementById('correctFirst').textContent = stats.correctFirst;
    
    const successRate = stats.totalRounds > 0 
        ? Math.round((stats.correctFirst / stats.totalRounds) * 100) 
        : 0;
    document.getElementById('successRate').textContent = successRate + '%';
    
    // Nejtěžší barva
    let hardestColor = '—';
    let maxWrong = 0;
    
    Object.keys(stats.colorAttempts).forEach(colorAudio => {
        const attempts = stats.colorAttempts[colorAudio];
        if (attempts.wrong > maxWrong) {
            maxWrong = attempts.wrong;
            // Najít název barvy
            const colorObj = Object.values(BARVY).flat().find(c => c.audio === colorAudio);
            hardestColor = colorObj ? colorObj.nazev : colorAudio;
        }
    });
    
    document.getElementById('hardestColor').textContent = hardestColor;
    
    // Statistiky podle barev
    const colorStatsContainer = document.getElementById('colorStats');
    colorStatsContainer.innerHTML = '';
    
    if (currentColors) {
        currentColors.forEach(color => {
            const attempts = stats.colorAttempts[color.audio] || { correct: 0, wrong: 0 };
            const total = attempts.correct + attempts.wrong;
            const rate = total > 0 ? Math.round((attempts.correct / total) * 100) : 0;
            
            const item = document.createElement('div');
            item.className = 'color-stat-item';
            item.innerHTML = `
                <div class="color-stat-box" style="background-color: ${color.hex}"></div>
                <div class="color-stat-name">${color.nazev}</div>
                <div class="color-stat-value">${rate}%</div>
            `;
            colorStatsContainer.appendChild(item);
        });
    }
}

// ============================================
// KONFETY ANIMACE
// ============================================

let confettiCtx;
let confettiParticles = [];

function initConfetti() {
    confettiCtx = confettiCanvas.getContext('2d');
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    });
}

function launchConfetti() {
    const colors = ['#E63946', '#06D6A0', '#118AB2', '#FFD166', '#FF6B35', '#9B5DE5'];
    
    // Vytvoření 50 konfet
    for (let i = 0; i < 50; i++) {
        confettiParticles.push({
            x: Math.random() * confettiCanvas.width,
            y: -20,
            vx: (Math.random() - 0.5) * 8,
            vy: Math.random() * 5 + 5,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4
        });
    }
    
    animateConfetti();
}

function animateConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    
    confettiParticles = confettiParticles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.3; // Gravitace
        p.rotation += p.rotationSpeed;
        
        // Vykreslení konfety
        confettiCtx.save();
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate((p.rotation * Math.PI) / 180);
        confettiCtx.fillStyle = p.color;
        confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        confettiCtx.restore();
        
        // Odstranění konfety mimo obrazovku
        return p.y < confettiCanvas.height;
    });
    
    if (confettiParticles.length > 0) {
        requestAnimationFrame(animateConfetti);
    }
}

// ============================================
// UTILITY
// ============================================

// Prevence scrollování na mobilech
document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) {
        e.preventDefault();
    }
}, { passive: false });

// Prevence zoom na dvojklik
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);

console.log('🎨 Hra načtena! Verze: 1.0 - Lehký režim');
console.log('');
console.log('📁 KONTROLA AUDIO SOUBORŮ:');
console.log('   Složka: audio/');
console.log('   Potřeba: 26 MP3 souborů');
console.log('');
console.log('📋 Seznam potřebných souborů viz: CHECKLIST.md');
console.log('');
console.log('💡 POKUD HRA NEFUNGUJE:');
console.log('   1. Zkontrolujte, že máte všechny audio soubory ve složce audio/');
console.log('   2. Zkontrolujte názvy souborů (viz CHECKLIST.md)');
console.log('   3. Otevřete konzoli (F12) a podívejte se na chyby');
console.log('');
console.log('🧪 DEBUG REŽIM:', DEBUG_MODE ? '✅ ZAPNUTÝ (testování bez audio)' : '❌ VYPNUTÝ (normální provoz)');
console.log('');
console.log('🚀 Hra je připravená! Klikněte na tlačítko pro start.');
