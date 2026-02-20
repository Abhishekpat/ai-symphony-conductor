class AudioAnalyzer {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.dataArray = null;
        this.bufferLength = null;
        this.isListening = false;
        this.animationId = null;

        this.frequencyHistory = [];
        this.volumeHistory = [];
        this.peakTimes = [];
        this.lastPeakTime = 0;

        this.historySize = 20;
        this.volumeThreshold = 5;

        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.statusDiv = document.getElementById('status');
        this.frequencyDiv = document.getElementById('frequency');
        this.volumeDiv = document.getElementById('volume');
        this.rhythmDiv = document.getElementById('rhythm');
        this.volumeBar = document.getElementById('volumeBar');
        this.feedbackDiv = document.getElementById('feedback');
        this.canvas = document.getElementById('waveform');
        this.canvasCtx = this.canvas.getContext('2d');
    }

    attachEventListeners() {
        this.startBtn.addEventListener('click', () => this.start());
        this.stopBtn.addEventListener('click', () => this.stop());
    }

    async start() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: false
                }
            });

            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 4096;
            this.analyser.smoothingTimeConstant = 0.8;

            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.microphone.connect(this.analyser);

            this.bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(this.bufferLength);

            this.isListening = true;
            this.startBtn.disabled = true;
            this.stopBtn.disabled = false;
            this.statusDiv.textContent = 'Listening...';
            this.statusDiv.classList.add('listening');

            this.analyze();

        } catch (error) {
            console.error('Error accessing microphone:', error);
            this.showError(error);
        }
    }

    stop() {
        this.isListening = false;

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        if (this.microphone) {
            this.microphone.disconnect();
            this.microphone = null;
        }

        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }

        this.startBtn.disabled = false;
        this.stopBtn.disabled = true;
        this.statusDiv.textContent = 'Stopped';
        this.statusDiv.classList.remove('listening');

        this.resetDisplay();
    }

    showError(error) {
        let message = 'Could not access microphone. ';

        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            message += 'Please grant microphone permission and try again.';
        } else if (error.name === 'NotFoundError') {
            message += 'No microphone found on this device.';
        } else {
            message += 'Please check your microphone settings.';
        }

        this.statusDiv.textContent = message;
        this.statusDiv.style.background = '#f8d7da';
        this.statusDiv.style.color = '#721c24';

        this.feedbackDiv.innerHTML = `
            <div class="feedback-message warning">
                ${message}
            </div>
        `;
    }

    analyze() {
        if (!this.isListening) return;

        this.analyser.getByteFrequencyData(this.dataArray);

        const frequency = this.detectPitch();
        const volume = this.calculateVolume();
        const rhythm = this.analyzeRhythm(volume);

        this.updateDisplay(frequency, volume, rhythm);
        this.drawWaveform();
        this.generateFeedback(frequency, volume, rhythm);

        this.animationId = requestAnimationFrame(() => this.analyze());
    }

    detectPitch() {
        let maxValue = 0;
        let maxIndex = 0;

        for (let i = 0; i < this.bufferLength; i++) {
            if (this.dataArray[i] > maxValue) {
                maxValue = this.dataArray[i];
                maxIndex = i;
            }
        }

        if (maxValue < 50) {
            return 0;
        }

        const nyquist = this.audioContext.sampleRate / 2;
        const frequency = (maxIndex * nyquist) / this.bufferLength;

        this.frequencyHistory.push(frequency);
        if (this.frequencyHistory.length > this.historySize) {
            this.frequencyHistory.shift();
        }

        return Math.round(frequency);
    }

    calculateVolume() {
        let sum = 0;
        for (let i = 0; i < this.bufferLength; i++) {
            sum += this.dataArray[i];
        }
        const average = sum / this.bufferLength;
        const volume = Math.round((average / 255) * 100);

        this.volumeHistory.push(volume);
        if (this.volumeHistory.length > this.historySize) {
            this.volumeHistory.shift();
        }

        return volume;
    }

    analyzeRhythm(volume) {
        const currentTime = Date.now();

        if (volume > 30 && (currentTime - this.lastPeakTime) > 200) {
            this.peakTimes.push(currentTime);
            this.lastPeakTime = currentTime;

            if (this.peakTimes.length > 10) {
                this.peakTimes.shift();
            }
        }

        if (this.peakTimes.length < 3) {
            return { status: 'Insufficient data', consistency: 0 };
        }

        const intervals = [];
        for (let i = 1; i < this.peakTimes.length; i++) {
            intervals.push(this.peakTimes[i] - this.peakTimes[i - 1]);
        }

        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const variance = intervals.reduce((sum, interval) => {
            return sum + Math.pow(interval - avgInterval, 2);
        }, 0) / intervals.length;

        const stdDev = Math.sqrt(variance);
        const consistency = Math.max(0, 100 - (stdDev / avgInterval * 100));

        let status = 'Stable';
        if (consistency < 50) {
            status = 'Inconsistent';
        } else if (consistency < 75) {
            status = 'Moderate';
        }

        return { status, consistency: Math.round(consistency) };
    }

    updateDisplay(frequency, volume, rhythm) {
        this.frequencyDiv.textContent = frequency > 0 ? `${frequency} Hz` : '-- Hz';
        this.volumeDiv.textContent = `${volume}%`;
        this.volumeBar.style.width = `${volume}%`;
        this.rhythmDiv.textContent = rhythm.consistency > 0 ? `${rhythm.status} (${rhythm.consistency}%)` : '--';
    }

    drawWaveform() {
        const width = this.canvas.width;
        const height = this.canvas.height;

        this.canvasCtx.fillStyle = '#f8f9fa';
        this.canvasCtx.fillRect(0, 0, width, height);

        this.canvasCtx.lineWidth = 2;
        this.canvasCtx.strokeStyle = '#667eea';
        this.canvasCtx.beginPath();

        const sliceWidth = width / this.bufferLength;
        let x = 0;

        for (let i = 0; i < this.bufferLength; i++) {
            const v = this.dataArray[i] / 255.0;
            const y = v * height;

            if (i === 0) {
                this.canvasCtx.moveTo(x, y);
            } else {
                this.canvasCtx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        this.canvasCtx.lineTo(width, height / 2);
        this.canvasCtx.stroke();
    }

    generateFeedback(frequency, volume, rhythm) {
        const feedback = [];

        if (volume < this.volumeThreshold) {
            feedback.push({
                message: 'Volume too low - try speaking louder or moving closer to the microphone',
                type: 'warning'
            });
        } else if (volume > 80) {
            feedback.push({
                message: 'Excellent volume projection',
                type: 'positive'
            });
        } else if (volume > 40) {
            feedback.push({
                message: 'Good volume level',
                type: 'positive'
            });
        }

        if (frequency > 0) {
            const pitchVariance = this.calculateVariance(this.frequencyHistory);

            if (pitchVariance < 50) {
                feedback.push({
                    message: 'Pitch stable - excellent consistency',
                    type: 'positive'
                });
            } else if (pitchVariance < 150) {
                feedback.push({
                    message: 'Pitch moderately stable',
                    type: 'info'
                });
            } else {
                feedback.push({
                    message: 'Pitch fluctuating - try maintaining a steady tone',
                    type: 'warning'
                });
            }
        }

        if (rhythm.consistency > 0) {
            if (rhythm.consistency > 75) {
                feedback.push({
                    message: 'Timing is very consistent - great rhythm',
                    type: 'positive'
                });
            } else if (rhythm.consistency > 50) {
                feedback.push({
                    message: 'Timing is moderately consistent',
                    type: 'info'
                });
            } else {
                feedback.push({
                    message: 'Timing inconsistent - work on rhythm stability',
                    type: 'warning'
                });
            }
        }

        if (feedback.length === 0) {
            feedback.push({
                message: 'Listening for audio input...',
                type: 'neutral'
            });
        }

        this.displayFeedback(feedback);
    }

    calculateVariance(array) {
        if (array.length === 0) return 0;

        const validValues = array.filter(v => v > 0);
        if (validValues.length === 0) return 0;

        const mean = validValues.reduce((a, b) => a + b, 0) / validValues.length;
        const variance = validValues.reduce((sum, value) => {
            return sum + Math.pow(value - mean, 2);
        }, 0) / validValues.length;

        return Math.sqrt(variance);
    }

    displayFeedback(feedback) {
        this.feedbackDiv.innerHTML = feedback.map(item =>
            `<div class="feedback-message ${item.type}">${item.message}</div>`
        ).join('');
    }

    resetDisplay() {
        this.frequencyDiv.textContent = '-- Hz';
        this.volumeDiv.textContent = '--%';
        this.volumeBar.style.width = '0%';
        this.rhythmDiv.textContent = '--';
        this.feedbackDiv.innerHTML = '<div class="feedback-message neutral">Ready to listen</div>';

        this.canvasCtx.fillStyle = '#f8f9fa';
        this.canvasCtx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.frequencyHistory = [];
        this.volumeHistory = [];
        this.peakTimes = [];
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AudioAnalyzer();
});
