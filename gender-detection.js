// ============================================
// DETECÇÃO DE GÊNERO DE VOZ (MINIMALISTA)
// ============================================

class VoiceGenderDetector {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.source = null;
        this.pitchHistory = [];
        this.maxHistorySize = 50;
        this.isListening = false;
        this.currentGender = 'unknown';
        this.genderStabilityCount = 0;
        this.minStabilityCount = 5;
        
        // Thresholds para classificação (em Hz)
        this.thresholds = {
            male: { min: 85, max: 175 },
            female: { min: 175, max: 300 },
            child: { min: 300, max: 500 }
        };
    }

    async init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.analyser.smoothingTimeConstant = 0.8;
            return true;
        } catch (error) {
            console.error('❌ Erro ao inicializar detector de gênero:', error);
            return false;
        }
    }

    async startListening(stream) {
        if (!this.audioContext) {
            await this.init();
        }

        try {
            this.source = this.audioContext.createMediaStreamSource(stream);
            this.source.connect(this.analyser);
            this.isListening = true;
            this.analyzePitch();
        } catch (error) {
            console.error('❌ Erro ao iniciar análise de gênero:', error);
        }
    }

    stopListening() {
        if (this.source) {
            this.source.disconnect();
            this.source = null;
        }
        this.isListening = false;
        this.pitchHistory = [];
    }

    analyzePitch() {
        if (!this.isListening) return;

        const bufferLength = this.analyser.frequencyBinCount;
        const buffer = new Float32Array(bufferLength);
        this.analyser.getFloatTimeDomainData(buffer);

        const pitch = this.autoCorrelate(buffer, this.audioContext.sampleRate);

        if (pitch > 0 && pitch < 500) {
            this.pitchHistory.push(pitch);
            if (this.pitchHistory.length > this.maxHistorySize) {
                this.pitchHistory.shift();
            }

            if (this.pitchHistory.length >= 10) {
                const gender = this.classifyGender();
                if (gender !== this.currentGender) {
                    this.currentGender = gender;
                    console.log(`🎤 Gênero detectado: ${gender}`);
                }
            }
        }

        requestAnimationFrame(() => this.analyzePitch());
    }

    autoCorrelate(buffer, sampleRate) {
        const SIZE = buffer.length;
        const MAX_SAMPLES = Math.floor(SIZE / 2);
        let bestOffset = -1;
        let bestCorrelation = 0;
        let rms = 0;
        let foundGoodCorrelation = false;
        let correlations = new Array(MAX_SAMPLES);

        for (let i = 0; i < SIZE; i++) {
            const val = buffer[i];
            rms += val * val;
        }
        rms = Math.sqrt(rms / SIZE);

        if (rms < 0.01) return -1;

        let lastCorrelation = 1;
        for (let offset = 0; offset < MAX_SAMPLES; offset++) {
            let correlation = 0;

            for (let i = 0; i < MAX_SAMPLES; i++) {
                correlation += Math.abs((buffer[i]) - (buffer[i + offset]));
            }
            correlation = 1 - (correlation / MAX_SAMPLES);
            correlations[offset] = correlation;

            if ((correlation > 0.9) && (correlation > lastCorrelation)) {
                foundGoodCorrelation = true;
                if (correlation > bestCorrelation) {
                    bestCorrelation = correlation;
                    bestOffset = offset;
                }
            } else if (foundGoodCorrelation) {
                const shift = (correlations[bestOffset + 1] - correlations[bestOffset - 1]) / correlations[bestOffset];
                return sampleRate / (bestOffset + (8 * shift));
            }
            lastCorrelation = correlation;
        }

        if (bestCorrelation > 0.01) {
            return sampleRate / bestOffset;
        }
        return -1;
    }

    classifyGender() {
        if (this.pitchHistory.length < 10) return 'unknown';

        const sorted = [...this.pitchHistory].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];

        let currentGender;
        if (median >= this.thresholds.male.min && median < this.thresholds.male.max) {
            currentGender = 'male';
        } else if (median >= this.thresholds.female.min && median < this.thresholds.female.max) {
            currentGender = 'female';
        } else if (median >= this.thresholds.child.min) {
            currentGender = 'child';
        } else {
            currentGender = 'unknown';
        }

        if (currentGender === this.currentGender) {
            this.genderStabilityCount++;
        } else {
            this.genderStabilityCount = 0;
        }

        if (this.genderStabilityCount >= this.minStabilityCount) {
            return currentGender;
        }

        return this.currentGender || 'unknown';
    }

    getGender() {
        return this.currentGender;
    }

    getHonorific() {
        if (this.currentGender === 'female') return 'senhora';
        if (this.currentGender === 'male') return 'senhor';
        return 'senhor'; // Default
    }
}

window.genderDetector = new VoiceGenderDetector();
