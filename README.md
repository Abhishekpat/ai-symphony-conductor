# AI Symphony Conductor

A real-time voice and audio analysis web application that uses the **Web Audio API** to capture microphone input and provide instant visual feedback on pitch, volume, and rhythm.

> **Live Demo:** [https://ai-symphony-conductor.netlify.app](https://ai-symphony-conductor.netlify.app)

---

## Features

- **Pitch Detection** -- Identifies the dominant frequency from your voice or instrument in real-time
- **Volume Metering** -- Displays current audio level with a responsive progress bar
- **Rhythm Analysis** -- Measures timing consistency between audio peaks and rates stability
- **Live Waveform Visualization** -- Canvas-based frequency spectrum drawn every animation frame
- **Real-time Feedback** -- Context-aware messages that coach you on volume, pitch stability, and timing
- **Works Offline** -- No backend required; everything runs in the browser
- **Responsive Design** -- Fully usable on desktop and mobile devices

---

## Screenshots

| Dashboard | Listening Mode |
|-----------|---------------|
| Clean control panel with Start/Stop buttons and metric cards | Live waveform, frequency readout, and coaching feedback |

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| HTML5 | Semantic structure |
| CSS3 | Gradient styling, animations, responsive grid |
| JavaScript (ES6+) | Audio analysis logic via Web Audio API |
| Web Audio API | Microphone capture, FFT analysis, pitch detection |
| Canvas API | Real-time waveform rendering |

---

## Getting Started

### Prerequisites

- A modern browser (Chrome, Edge, Firefox, Safari) with microphone support
- A working microphone

### Run Locally

1. **Clone the repository**

   ```bash
   git clone https://github.com/Abhishekpat/ai-symphony-conductor.git
   cd ai-symphony-conductor
   ```

2. **Open in browser**

   Simply open `index.html` in your browser, or use a local server:

   ```bash
   npx serve .
   ```

3. **Grant microphone access** when prompted and click **Start Listening**

---

## How It Works

1. **Microphone Capture** -- The app requests microphone access via `navigator.mediaDevices.getUserMedia` with echo cancellation and noise suppression enabled.
2. **FFT Analysis** -- An `AnalyserNode` with `fftSize = 4096` processes audio data into frequency bins at 60 fps.
3. **Pitch Detection** -- The bin with the highest magnitude is mapped to a frequency value using the Nyquist theorem.
4. **Volume Calculation** -- The mean of all frequency bin values is normalized to a 0--100% scale.
5. **Rhythm Tracking** -- Peak timestamps are recorded and their interval variance is computed to produce a consistency score.
6. **Feedback Engine** -- Thresholds on volume, pitch variance, and rhythm consistency generate real-time coaching messages.

---

## Project Structure

```
ai-symphony-conductor/
├── index.html          # Main HTML page
├── style.css           # All styles (gradients, grid, animations)
├── script.js           # AudioAnalyzer class and all logic
├── netlify.toml        # Netlify deployment configuration
└── README.md           # This file
```

---

## Deployment

The app is deployed on **Netlify** with zero build steps (static site).

[![Netlify Status](https://api.netlify.com/api/v1/badges/58940957-fea8-4152-b0b7-980d75ed26d6/deploy-status)](https://ai-symphony-conductor.netlify.app)

---

## License

This project is open source and available under the [MIT License](LICENSE).

---

## Acknowledgements

- [Web Audio API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) for the audio processing documentation
- Built with vanilla JavaScript -- no frameworks, no dependencies
