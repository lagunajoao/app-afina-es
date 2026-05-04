class GuitarTuner {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.isRunning = false;
        this.animationFrame = null;
    }

    async start() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.microphone.connect(this.analyser);
            this.isRunning = true;
            return true;
        } catch (error) {
            console.error('Erro ao acessar microfone:', error);
            return false;
        }
    }

    stop() {
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
            this.analyser = null;
            this.microphone = null;
        }
        this.isRunning = false;
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
    }

    getFrequency() {
        if (!this.analyser) return null;
        
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Float32Array(bufferLength);
        this.analyser.getFloatTimeDomainData(dataArray);
        
        // Correlação automática para encontrar frequência
        const frequency = this.autoCorrelate(dataArray, this.audioContext.sampleRate);
        return frequency;
    }

    autoCorrelate(buffer, sampleRate) {
        // Implementação de autocorrelação para detectar frequência
        const SIZE = buffer.length;
        let rms = 0;
        
        for (let i = 0; i < SIZE; i++) {
            const val = buffer[i];
            rms += val * val;
        }
        rms = Math.sqrt(rms / SIZE);
        if (rms < 0.01) return -1; // Não é alto o suficiente
        
        let r1 = 0, r2 = SIZE - 1;
        const thres = 0.2;
        
        for (let i = 0; i < SIZE / 2; i++) {
            if (Math.abs(buffer[i]) < thres) {
                r1 = i;
                break;
            }
        }
        
        for (let i = 1; i < SIZE / 2; i++) {
            if (Math.abs(buffer[SIZE - i]) < thres) {
                r2 = SIZE - i;
                break;
            }
        }
        
        const trimmed = buffer.slice(r1, r2);
        const trimmedSize = trimmed.length;
        
        const correlations = new Array(trimmedSize).fill(0);
        
        for (let offset = 0; offset < trimmedSize; offset++) {
            let sum = 0;
            for (let i = 0; i < trimmedSize - offset; i++) {
                sum += trimmed[i] * trimmed[i + offset];
            }
            correlations[offset] = sum;
        }
        
        let lastCorrelation = 1;
        let bestOffset = -1;
        let bestCorrelation = 0;
        
        for (let offset = 0; offset < trimmedSize; offset++) {
            const correlation = correlations[offset];
            if (correlation > 0.9 && correlation > bestCorrelation) {
                bestCorrelation = correlation;
                bestOffset = offset;
            }
            lastCorrelation = correlation;
        }
        
        if (bestCorrelation > 0.01) {
            return sampleRate / bestOffset;
        }
        
        return -1;
    }
}