/*
// Fórmula: tempo_em_segundos = (60 / bpm) * duration

// Exemplo com bpm: 120
// duration: 1.0 → (60/120) * 1.0 = 0.5 segundos
// duration: 2.0 → (60/120) * 2.0 = 1.0 segundo

// Exemplo com bpm: 60 (mais lento)
// duration: 1.0 → (60/60) * 1.0 = 1.0 segundo

*/
class PianoPlayer {
    constructor() {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.currentSong = null;
        this.isPlaying = false;
        this.currentNoteIndex = 0;
        this.timeoutIds = [];
        
        this.initializeKeys();
        this.initializeControls();
    }

    // Frequências das notas musicais
    noteFrequencies = {
        'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56,
        'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00,
        'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
        'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13,
        'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00,
        'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
        'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25,
        'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99
    };

    initializeKeys() {
        const keys = document.querySelectorAll('.key');
        keys.forEach(key => {
            key.addEventListener('click', () => {
                const note = key.getAttribute('data-note');
                this.playNote(note);
                this.highlightKey(note);
            });
        });
    }

    initializeControls() {
        document.getElementById('playBtn').addEventListener('click', () => this.play());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pause());
        document.getElementById('stopBtn').addEventListener('click', () => this.stop());
        document.getElementById('jsonFile').addEventListener('change', (e) => this.loadJSON(e));
    }

    // Função principal para tocar nota(s)
    playNote(notes, duration = 0.3) {
        // Se for um array de notas (acorde), toca todas
        if (Array.isArray(notes)) {
            notes.forEach(note => this.playSingleNote(note, duration));
        } else {
            // Se for uma nota única
            this.playSingleNote(notes, duration);
        }
    }

    // Função que toca uma nota individual
    playSingleNote(note, duration = 0.3) {
        const frequency = this.noteFrequencies[note];
        if (!frequency) {
            console.warn(`Nota ${note} não encontrada`);
            return;
        }

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = 'sine'; // Tipo de onda: sine, square, sawtooth, triangle

        // Envelope ADSR simplificado
        const now = this.audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01); // Attack
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Release

        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    highlightKey(notes, duration = 300) {
        // Se for um array de notas (acorde)
        if (Array.isArray(notes)) {
            notes.forEach(note => this.highlightSingleKey(note, duration));
        } else {
            this.highlightSingleKey(notes, duration);
        }
    }

    highlightSingleKey(note, duration = 300) {
        const key = document.querySelector(`[data-note="${note}"]`);
        if (key) {
            key.classList.add('active');
            setTimeout(() => key.classList.remove('active'), duration);
        }
    }

    loadJSON(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                this.currentSong = JSON.parse(e.target.result);
                console.log('Música carregada:', this.currentSong);
                alert(`Música "${this.currentSong.title}" carregada com sucesso!\nTotal de notas: ${this.currentSong.notes.length}`);
            } catch (error) {
                alert('Erro ao carregar arquivo JSON: ' + error.message);
                console.error(error);
            }
        };
        reader.readAsText(file);
    }

    play() {
        if (!this.currentSong) {
            alert('Por favor, carregue um arquivo JSON primeiro!');
            return;
        }

        if (this.isPlaying) {
            console.log('Já está tocando');
            return;
        }

        this.isPlaying = true;
        this.currentNoteIndex = 0; // Reinicia do começo
        console.log('Iniciando reprodução...');
        this.playSequence();
    }

    playSequence() {
        if (!this.isPlaying) {
            console.log('Reprodução pausada');
            return;
        }

        if (this.currentNoteIndex >= this.currentSong.notes.length) {
            console.log('Música finalizada');
            this.stop();
            return;
        }

        const noteData = this.currentSong.notes[this.currentNoteIndex];
        const note = noteData.note;
        const duration = noteData.duration || 0.5;

        console.log(`Tocando nota ${this.currentNoteIndex + 1}:`, note);

        // Toca a nota
        this.playNote(note, duration);
        this.highlightKey(note, duration * 1000);

        // Agenda a próxima nota
        const timeoutId = setTimeout(() => {
            this.currentNoteIndex++;
            this.playSequence();
        }, duration * 1000);

        this.timeoutIds.push(timeoutId);
    }

    pause() {
        console.log('Pausando reprodução');
        this.isPlaying = false;
        this.timeoutIds.forEach(id => clearTimeout(id));
        this.timeoutIds = [];
    }

    stop() {
        console.log('Parando reprodução');
        this.pause();
        this.currentNoteIndex = 0;
    }
    
}

// ... código anterior do PianoPlayer ...

// ==================== GERADOR DE MÚSICAS ====================

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(tab).classList.add('active');
    });
});

// Converter modo simples
function convertSimple() {
    const input = document.getElementById('simpleInput').value.trim();
    const title = document.getElementById('songTitle').value || 'Música sem título';
    const duration = parseFloat(document.getElementById('defaultDuration').value) || 0.5;
    
    if (!input) {
        alert('Digite as notas primeiro!');
        return;
    }
    
    const notes = input.split(/\s+/).map(note => ({
        note: note.trim(),
        duration: duration
    }));
    
    const json = {
        title: title,
        bpm: 120,
        notes: notes
    };
    
    displayJSON(json);
}

// Converter modo avançado
function convertAdvanced() {
    const input = document.getElementById('advancedInput').value.trim();
    const title = document.getElementById('songTitleAdv').value || 'Música sem título';
    
    if (!input) {
        alert('Digite as notas primeiro!');
        return;
    }
    
    const notes = [];
    const parts = input.split(/\s+/);
    
    parts.forEach(part => {
        try {
            // Verifica se é um acorde [C4,E4,G4]:1.0
            if (part.startsWith('[')) {
                const match = part.match(/\[([^\]]+)\]:([0-9.]+)/);
                if (match) {
                    const chord = match[1].split(',').map(n => n.trim());
                    const duration = parseFloat(match[2]);
                    notes.push({ note: chord, duration: duration });
                }
            } else {
                // Nota simples C4:0.5
                const [note, duration] = part.split(':');
                notes.push({
                    note: note.trim(),
                    duration: parseFloat(duration) || 0.5
                });
            }
        } catch (e) {
            console.error('Erro ao processar:', part, e);
        }
    });
    
    const json = {
        title: title,
        bpm: 120,
        notes: notes
    };
    
    displayJSON(json);
}

// Exibir JSON
function displayJSON(json) {
    const output = document.getElementById('jsonOutput');
    output.value = JSON.stringify(json, null, 2);
}

// Copiar JSON
function copyJSON() {
    const output = document.getElementById('jsonOutput');
    output.select();
    document.execCommand('copy');
    alert('JSON copiado para a área de transferência!');
}

// Baixar JSON
function downloadJSON() {
    const output = document.getElementById('jsonOutput').value;
    if (!output) {
        alert('Gere o JSON primeiro!');
        return;
    }
    
    const json = JSON.parse(output);
    const blob = new Blob([output], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${json.title.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Carregar JSON gerado diretamente
function loadGeneratedJSON() {
    const output = document.getElementById('jsonOutput').value;
    if (!output) {
        alert('Gere o JSON primeiro!');
        return;
    }
    
    try {
        piano.currentSong = JSON.parse(output);
        alert('Música carregada! Clique em "Tocar" para ouvir.');
    } catch (e) {
        alert('Erro ao carregar JSON: ' + e.message);
    }
}

// ==================== BIBLIOTECA DE MÚSICAS ====================

const musicLibrary = {
    parabens: {
        title: "Parabéns pra Você",
        bpm: 100,
        notes: [
            {"note": "C4", "duration": 0.3},
            {"note": "C4", "duration": 0.3},
            {"note": "D4", "duration": 0.6},
            {"note": "C4", "duration": 0.6},
            {"note": "F4", "duration": 0.6},
            {"note": "E4", "duration": 1.2},
            {"note": "C4", "duration": 0.3},
            {"note": "C4", "duration": 0.3},
            {"note": "D4", "duration": 0.6},
            {"note": "C4", "duration": 0.6},
            {"note": "G4", "duration": 0.6},
            {"note": "F4", "duration": 1.2}
        ]
    },
    
    estrelinha: {
        title: "Brilha Brilha Estrelinha",
        bpm: 120,
        notes: [
            {"note": "C4", "duration": 0.5},
            {"note": "C4", "duration": 0.5},
            {"note": "G4", "duration": 0.5},
            {"note": "G4", "duration": 0.5},
            {"note": "A4", "duration": 0.5},
            {"note": "A4", "duration": 0.5},
            {"note": "G4", "duration": 1.0},
            {"note": "F4", "duration": 0.5},
            {"note": "F4", "duration": 0.5},
            {"note": "E4", "duration": 0.5},
            {"note": "E4", "duration": 0.5},
            {"note": "D4", "duration": 0.5},
            {"note": "D4", "duration": 0.5},
            {"note": "C4", "duration": 1.0}
        ]
    },
    
    jingle: {
        title: "Jingle Bells",
        bpm: 140,
        notes: [
            {"note": "E4", "duration": 0.4},
            {"note": "E4", "duration": 0.4},
            {"note": "E4", "duration": 0.8},
            {"note": "E4", "duration": 0.4},
            {"note": "E4", "duration": 0.4},
            {"note": "E4", "duration": 0.8},
            {"note": "E4", "duration": 0.4},
            {"note": "G4", "duration": 0.4},
            {"note": "C4", "duration": 0.4},
            {"note": "D4", "duration": 0.4},
            {"note": "E4", "duration": 1.2}
        ]
    },
    
    asa_branca: {
        title: "Asa Branca",
        bpm: 100,
        notes: [
            {"note": "G4", "duration": 0.5},
            {"note": "A4", "duration": 0.5},
            {"note": "B4", "duration": 0.5},
            {"note": "C5", "duration": 0.5},
            {"note": "B4", "duration": 0.5},
            {"note": "A4", "duration": 0.5},
            {"note": "G4", "duration": 1.0}
        ]
    },
    
    mario: {
        title: "Super Mario Bros",
        bpm: 180,
        notes: [
            {"note": "E4", "duration": 0.2},
            {"note": "E4", "duration": 0.2},
            {"note": "E4", "duration": 0.4},
            {"note": "C4", "duration": 0.2},
            {"note": "E4", "duration": 0.4},
            {"note": "G4", "duration": 0.8},
            {"note": "G3", "duration": 0.8}
        ]
    }
};

function loadPredefinedMusic() {
    const select = document.getElementById('musicSelect');
    const musicKey = select.value;
    
    if (!musicKey) return;
    
    const music = musicLibrary[musicKey];
    piano.currentSong = music;
    
    // Mostra o JSON também
    displayJSON(music);
    
    alert(`"${music.title}" carregada! Clique em "Tocar" para ouvir.`);
}
// Inicializa o piano quando a página carregar
const piano = new PianoPlayer();