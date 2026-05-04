// Afinaçõices padrão
const standardTunings = {
    'violao_standard': {
        name: 'Violão Standard',
        instrument: 'Violão',
        notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
    },
    'viola_caipira': {
        name: 'Viola Caipira',
        instrument: 'Viola Caipira',
        notes: ['E3', 'B2', 'G3', 'D3', 'A2']
    },
    'ukulele': {
        name: 'Ukulele (C)',
        instrument: 'Ukulele',
        notes: ['G4', 'C4', 'E4', 'A4']
    },
    'cavaquinho': {
        name: 'Cavaco',
        instrument: 'Cavaco',
        notes: ['D4', 'G4', 'B4', 'D5']
    },
    'baixo_4cordas': {
        name: 'Baixo 4 Cordas',
        instrument: 'Baixo',
        notes: ['E1', 'A1', 'D2', 'G2']
    },
    'baixo_5cordas': {
        name: 'Baixo 5 Cordas',
        instrument: 'Baixo',
        notes: ['B0', 'E1', 'A1', 'D2', 'G2']
    }
};

// Notas musicais e suas frequências
const noteFrequencies = {
    'C0': 16.35, 'C#0': 17.32, 'D0': 18.35, 'D#0': 19.45, 'E0': 20.60, 'F0': 21.83,
    'F#0': 23.12, 'G0': 24.50, 'G#0': 25.96, 'A0': 27.50, 'A#0': 29.14, 'B0': 30.87,
    'C1': 32.70, 'C#1': 34.65, 'D1': 36.71, 'D#1': 38.89, 'E1': 41.20, 'F1': 43.65,
    'F#1': 46.25, 'G1': 49.00, 'G#1': 51.91, 'A1': 55.00, 'A#1': 58.27, 'B1': 61.74,
    'C2': 65.41, 'C#2': 69.30, 'D2': 73.42, 'D#2': 77.78, 'E2': 82.41, 'F2': 87.31,
    'F#2': 92.50, 'G2': 98.00, 'G#2': 103.83, 'A2': 110.00, 'A#2': 116.54, 'B2': 123.47,
    'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61,
    'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
    'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23,
    'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
    'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46,
    'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77
};

// Estado da aplicação
const tuner = new GuitarTuner();
let currentTargetNote = null;
let customTunings = JSON.parse(localStorage.getItem('customTunings') || '{}');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    loadPresets();
    updateInstrumentSelect();
});

// Funções de navegação
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[onclick="switchTab('${tabName}')"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    if (tabName !== 'afinador') {
        tuner.stop();
        document.getElementById('startTuner').textContent = 'Iniciar Afinador';
    }
}

// Funções do afinador
async function toggleTuner() {
    const button = document.getElementById('startTuner');
    
    if (!tuner.isRunning) {
        const started = await tuner.start();
        if (started) {
            button.textContent = 'Parar Afinador';
            startMeterUpdate();
        } else {
            alert('Erro ao acessar o microfone. Verifique as permissões.');
        }
    } else {
        tuner.stop();
        button.textContent = 'Iniciar Afinador';
        resetMeter();
    }
}

function startMeterUpdate() {
    function update() {
        if (!tuner.isRunning) return;
        
        const frequency = tuner.getFrequency();
        if (frequency > 0) {
            updateDisplay(frequency);
        }
        
        requestAnimationFrame(update);
    }
    
    requestAnimationFrame(update);
}

function updateDisplay(frequency) {
    // Encontrar nota mais próxima
    let closestNote = null;
    let minDiff = Infinity;
    
    for (const [note, freq] of Object.entries(noteFrequencies)) {
        const diff = Math.abs(frequency - freq);
        if (diff < minDiff) {
            minDiff = diff;
            closestNote = note;
        }
    }
    
    if (closestNote) {
        document.getElementById('detectedNote').textContent = closestNote;
        document.getElementById('detectedFreq').textContent = `${frequency.toFixed(1)} Hz`;
        
        const targetFreq = noteFrequencies[closestNote];
        const cents = 1200 * Math.log2(frequency / targetFreq);
        
        // Atualizar medidor
        const meterFill = document.getElementById('meterFill');
        const normalizedCents = Math.max(-50, Math.min(50, cents));
        const percentage = ((normalizedCents + 50) / 100) * 100;
        meterFill.style.width = `${percentage}%`;
        
        // Mudar cor baseado na precisão
        if (Math.abs(cents) < 5) {
            meterFill.style.background = '#00C851';
        } else if (Math.abs(cents) < 15) {
            meterFill.style.background = '#ffbb33';
        } else {
            meterFill.style.background = '#ff4444';
        }
    }
}

function resetMeter() {
    document.getElementById('detectedNote').textContent = '--';
    document.getElementById('detectedFreq').textContent = '0 Hz';
    document.getElementById('meterFill').style.width = '50%';
    document.getElementById('meterFill').style.background = '#666';
}

function updateInstrumentSelect() {
    const select = document.getElementById('instrumentSelect');
    select.innerHTML = '<option value="">Selecione o instrumento</option>';
    
    for (const [key, tuning] of Object.entries(standardTunings)) {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = tuning.name;
        select.appendChild(option);
    }
    
    // Adicionar afinaçõices personalizadas
    for (const [key, tuning] of Object.entries(customTunings)) {
        const option = document.createElement('option');
        option.value = `custom_${key}`;
        option.textContent = tuning.name + ' (Personalizada)';
        select.appendChild(option);
    }
}

function updateStringSelector() {
    const instrumentKey = document.getElementById('instrumentSelect').value;
    const stringSelect = document.getElementById('stringSelect');
    stringSelect.innerHTML = '<option value="">Selecione a corda</option>';
    
    if (!instrumentKey) return;
    
    let notes;
    if (instrumentKey.startsWith('custom_')) {
        const customKey = instrumentKey.replace('custom_', '');
        notes = customTunings[customKey].notes;
    } else {
        notes = standardTunings[instrumentKey].notes;
    }
    
    notes.forEach((note, index) => {
        const option = document.createElement('option');
        option.value = note;
        option.textContent = `Corda ${index + 1}: ${note}`;
        stringSelect.appendChild(option);
    });
}

function updateTargetNote() {
    const targetNote = document.getElementById('stringSelect').value;
    currentTargetNote = targetNote;
    document.getElementById('targetNote').textContent = targetNote || '--';
}

// Funções de afinações
function loadPresets() {
    const presetsList = document.getElementById('presetsList');
    presetsList.innerHTML = '';
    
    for (const [key, tuning] of Object.entries(standardTunings)) {
        const card = document.createElement('div');
        card.className = 'preset-card';
        card.onclick = () => selectPreset(key);
        card.innerHTML = `
            <h3>${tuning.name} (${tuning.instrument})</h3>
            <div class="notes">${tuning.notes.join(' - ')}</div>
        `;
        presetsList.appendChild(card);
    }
    
    loadCustomTunings();
}

function loadCustomTunings() {
    const customContainer = document.getElementById('customTunings');
    customContainer.innerHTML = '';
    
    for (const [key, tuning] of Object.entries(customTunings)) {
        const card = document.createElement('div');
        card.className = 'preset-card';
        card.style.position = 'relative';
        card.innerHTML = `
            <h3>${tuning.name}</h3>
            <div class="notes">${tuning.notes.join(' - ')}</div>
            <button onclick="deleteCustomTuning('${key}')" 
                    style="position: absolute; top: 5px; right: 5px; background: #ff4444; padding: 5px 10px; font-size: 12px;">
                ×
            </button>
        `;
        card.onclick = (e) => {
            if (e.target.tagName !== 'BUTTON') {
                selectPreset(`custom_${key}`);
            }
        };
        customContainer.appendChild(card);
    }
}

function selectPreset(key) {
    switchTab('afinador');
    
    let selectKey = key;
    if (key.startsWith('custom_')) {
        selectKey = key.replace('custom_', '');
        document.getElementById('instrumentSelect').value = `custom_${selectKey}`;
    } else {
        document.getElementById('instrumentSelect').value = key;
    }
    
    updateStringSelector();
}

function showAddTuningForm() {
    document.getElementById('addTuningModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('addTuningModal').style.display = 'none';
}

function addStringInput() {
    const stringsInput = document.getElementById('stringsInput');
    const newInput = document.createElement('div');
    newInput.className = 'string-input';
    newInput.innerHTML = `
        <input type="text" placeholder="Nota (ex: E2, A3)" maxlength="3">
        <button onclick="removeStringInput(this)">×</button>
    `;
    stringsInput.appendChild(newInput);
}

function removeStringInput(button) {
    button.parentElement.remove();
}

function saveCustomTuning() {
    const name = document.getElementById('tuningName').value.trim();
    const stringInputs = document.querySelectorAll('#stringsInput input');
    const notes = Array.from(stringInputs).map(input => input.value.trim()).filter(note => note);
    
    if (!name || notes.length === 0) {
        alert('Preencha o nome e pelo menos uma nota!');
        return;
    }
    
    const key = name.toLowerCase().replace(/\s+/g, '_');
    customTunings[key] = {
        name: name,
        notes: notes
    };
    
    localStorage.setItem('customTunings', JSON.stringify(customTunings));
    
    loadCustomTunings();
    updateInstrumentSelect();
    closeModal();
    
    // Limpar formulário
    document.getElementById('tuningName').value = '';
    document.getElementById('stringsInput').innerHTML = `
        <div class="string-input">
            <input type="text" placeholder="Nota (ex: E2, A3)" maxlength="3">
            <button onclick="removeStringInput(this)">×</button>
        </div>
    `;
}

function deleteCustomTuning(key) {
    if (confirm('Tem certeza que deseja excluir esta afinação?')) {
        delete customTunings[key];
        localStorage.setItem('customTunings', JSON.stringify(customTunings));
        loadCustomTunings();
        updateInstrumentSelect();
    }
}