// Constants & Endpoint configurations
const API_BASE = '/api';

// DOM elements
const webcamEl = document.getElementById('webcam');
const cameraOverlayEl = document.getElementById('video-overlay-msg');
const btnStartCamera = document.getElementById('btn-start-camera');
const btnToggleStream = document.getElementById('btn-toggle-stream');
const toggleStreamText = document.getElementById('toggle-stream-text');
const btnManualPredict = document.getElementById('btn-manual-predict');
const btnRetrainBackend = document.getElementById('btn-retrain-backend');
const intervalSlider = document.getElementById('interval-slider');
const intervalVal = document.getElementById('interval-val');

// CV Preview Canvas
const cvPreviewCanvas = document.getElementById('cv-preview');
const cvCtx = cvPreviewCanvas.getContext('2d');

// Snapshot generation canvas
const snapshotCanvas = document.getElementById('snapshot-canvas');
const snapCtx = snapshotCanvas.getContext('2d');

// HUD indicators
const predictedLetterEl = document.getElementById('hud-predicted-letter');
const confidenceBarEl = document.getElementById('hud-confidence-bar');
const predictedConfidenceEl = document.getElementById('hud-predicted-confidence');
const retrainNotifyBox = document.getElementById('retrain-notify-box');

// Sentence Builder elements
const sentenceOutputEl = document.getElementById('sentence-output');
const lastAddedCharEl = document.getElementById('last-added-char');
const btnBackspace = document.getElementById('btn-backspace');
const btnSpace = document.getElementById('btn-space');
const btnClearSentence = document.getElementById('btn-clear-sentence');
const btnCopySentence = document.getElementById('btn-copy-sentence');
const btnSpeakSentence = document.getElementById('btn-speak-sentence');
const chkAutoSpace = document.getElementById('auto-space-check');

// TTS details
const voiceSelect = document.getElementById('voice-select');
const rateSlider = document.getElementById('rate-slider');
const rateVal = document.getElementById('rate-val');
const pitchSlider = document.getElementById('pitch-slider');
const pitchVal = document.getElementById('pitch-val');

// Database history elements
const dbLogsTbody = document.getElementById('db-logs-tbody');
const btnClearDb = document.getElementById('btn-clear-db');

// State details
let cameraStream = null;
let captureIntervalId = null;
let isStreamingActive = false;
let scanIntervalTime = 500;

// Prediction processing state variables
let activePrediction = 'None';
let stableCount = 0;
let lastAddedPrediction = '';
let isRequestPending = false;

// Initialize app controls
document.addEventListener('DOMContentLoaded', () => {
    initVoiceSynthesis();
    refreshSystemStatus();
    refreshDatabaseLogs();
    
    // Set up polling checks
    setInterval(refreshSystemStatus, 6000);
    setInterval(refreshDatabaseLogs, 3000); // refresh DB history logs every 3 sec
});

// Event Listeners
btnStartCamera.addEventListener('click', startWebcamAccess);
btnToggleStream.addEventListener('click', toggleFrameCapture);
btnManualPredict.addEventListener('click', triggerManualFrameCapture);
btnRetrainBackend.addEventListener('click', requestModelRetraining);

intervalSlider.addEventListener('input', (e) => {
    scanIntervalTime = parseInt(e.target.value);
    intervalVal.textContent = scanIntervalTime;
    if (isStreamingActive) {
        stopFrameCaptureLoop();
        startFrameCaptureLoop();
    }
});

rateSlider.addEventListener('input', (e) => {
    rateVal.textContent = parseFloat(e.target.value).toFixed(1);
});

pitchSlider.addEventListener('input', (e) => {
    pitchVal.textContent = parseFloat(e.target.value).toFixed(1);
});

// Sentence builder key operations
btnBackspace.addEventListener('click', () => {
    let currentVal = sentenceOutputEl.value;
    if (currentVal.endsWith(' ')) {
        sentenceOutputEl.value = currentVal.trimEnd();
    } else {
        // Remove last word/letter
        const words = currentVal.trim().split(' ');
        if (words.length > 0) {
            words.pop();
            sentenceOutputEl.value = words.join(' ') + (words.length > 0 ? ' ' : '');
        }
    }
    triggerCharBubbleState('');
});

btnSpace.addEventListener('click', () => {
    sentenceOutputEl.value += ' ';
    sentenceOutputEl.focus();
});

btnClearSentence.addEventListener('click', () => {
    sentenceOutputEl.value = '';
    lastAddedPrediction = '';
    triggerCharBubbleState('');
});

btnCopySentence.addEventListener('click', () => {
    sentenceOutputEl.select();
    navigator.clipboard.writeText(sentenceOutputEl.value);
    
    const originalText = btnCopySentence.innerHTML;
    btnCopySentence.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
    setTimeout(() => {
        btnCopySentence.innerHTML = originalText;
    }, 1500);
});

btnSpeakSentence.addEventListener('click', () => {
    const text = sentenceOutputEl.value.trim();
    if (text) {
        speakText(text);
    }
});

btnClearDb.addEventListener('click', wipeDatabaseHistory);

// Setup webcam accessibility
async function startWebcamAccess() {
    cameraOverlayEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin camera-prompt-icon"></i><p>Requesting feed source...</p>';
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'user'
            },
            audio: false
        });
        
        webcamEl.srcObject = cameraStream;
        cameraOverlayEl.style.display = 'none';
        
        // Enable controller interfaces
        btnToggleStream.disabled = false;
        btnManualPredict.disabled = false;
        
        // Start capturing streaming loops
        isStreamingActive = true;
        btnToggleStream.classList.remove('btn-secondary');
        btnToggleStream.classList.add('btn-danger');
        
        startFrameCaptureLoop();
    } catch (err) {
        console.error('Camera access failed:', err);
        cameraOverlayEl.innerHTML = `
            <i class="fa-solid fa-circle-exclamation camera-prompt-icon" style="color: var(--accent);"></i>
            <p>Access blocked. Please verify camera connections or browser permissions.</p>
            <button class="btn btn-primary" onclick="startWebcamAccess()">Try Again</button>
        `;
    }
}

// Scanning capture framework
function startFrameCaptureLoop() {
    captureIntervalId = setInterval(captureAndSendFrame, scanIntervalTime);
}

function stopFrameCaptureLoop() {
    if (captureIntervalId) {
        clearInterval(captureIntervalId);
        captureIntervalId = null;
    }
}

function toggleFrameCapture() {
    if (isStreamingActive) {
        stopFrameCaptureLoop();
        isStreamingActive = false;
        toggleStreamText.textContent = 'Resume Auto-Capture';
        btnToggleStream.innerHTML = '<i class="fa-solid fa-play"></i> ' + toggleStreamText.textContent;
        btnToggleStream.classList.remove('btn-danger');
        btnToggleStream.classList.add('btn-primary');
    } else {
        isStreamingActive = true;
        toggleStreamText.textContent = 'Pause Auto-Capture';
        btnToggleStream.innerHTML = '<i class="fa-solid fa-pause"></i> ' + toggleStreamText.textContent;
        btnToggleStream.classList.remove('btn-primary');
        btnToggleStream.classList.add('btn-danger');
        startFrameCaptureLoop();
    }
}

function triggerManualFrameCapture() {
    captureAndSendFrame();
}

// Convert video frame to base64 snapshot and POST backend
function captureAndSendFrame() {
    if (isRequestPending || !cameraStream) return;
    
    // Draw current frame to hidden snapshot canvas
    snapCtx.drawImage(webcamEl, 0, 0, snapshotCanvas.width, snapshotCanvas.height);
    
    // Extract base64 representation string
    const base64Data = snapshotCanvas.toDataURL('image/jpeg', 0.7);
    
    isRequestPending = true;
    
    fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ image: base64Data })
    })
    .then(res => res.json())
    .then(data => {
        isRequestPending = false;
        processAIResponse(data);
    })
    .catch(err => {
        isRequestPending = false;
        console.error('API relay prediction failure:', err);
        updateHUD('Error', 0.0);
    });
}

// Process predictions
function processAIResponse(data) {
    if (!data) return;
    
    const prediction = data.prediction || 'None';
    const confidence = data.confidence || 0.0;
    
    updateHUD(prediction, confidence);
    
    // Visualize processed CV images returned from Canny contour engines
    if (data.processedImage) {
        const img = new Image();
        img.onload = () => {
            cvCtx.clearRect(0,0, cvPreviewCanvas.width, cvPreviewCanvas.height);
            cvCtx.drawImage(img, 0, 0, cvPreviewCanvas.width, cvPreviewCanvas.height);
        };
        img.src = data.processedImage;
    }
    
    // Sentence Constructor Logic & Stabilization
    if (prediction !== 'None' && prediction !== 'Error' && prediction !== 'Offline') {
        if (prediction === activePrediction) {
            stableCount++;
            
            // Require 3 consecutive stable reviews before printing
            if (stableCount === 3) {
                if (prediction !== lastAddedPrediction) {
                    appendResult(prediction);
                    lastAddedPrediction = prediction;
                }
            }
        } else {
            activePrediction = prediction;
            stableCount = 1;
        }
    } else {
        // Reset stability metrics on empty frames
        activePrediction = 'None';
        stableCount = 0;
    }
}

// Update UI Panels
function updateHUD(prediction, confidence) {
    predictedLetterEl.textContent = prediction;
    
    // Animate meter widths
    const percentage = Math.round(confidence * 100);
    confidenceBarEl.style.width = `${percentage}%`;
    predictedConfidenceEl.textContent = `CONFIDENCE: ${percentage}%`;
    
    // Visual colors based on values
    if (prediction === 'None' || prediction === '-') {
        predictedLetterEl.style.color = 'var(--text-muted)';
        confidenceBarEl.style.background = 'var(--text-muted)';
    } else if (prediction === 'Error' || prediction === 'Offline') {
        predictedLetterEl.style.color = 'var(--accent)';
        confidenceBarEl.style.background = 'var(--accent)';
    } else {
        predictedLetterEl.style.color = 'var(--primary)';
        confidenceBarEl.style.background = 'linear-gradient(90deg, var(--secondary), var(--primary))';
    }
}

// Append identified inputs to output texts
function appendResult(val) {
    let text = sentenceOutputEl.value;
    
    // Format phrases vs letters
    const isWord = val === 'Hello' || val === 'Thank You';
    
    if (isWord) {
        if (chkAutoSpace.checked && text.length > 0 && !text.endsWith(' ')) {
            text += ' ';
        }
        text += val;
        if (chkAutoSpace.checked) {
            text += ' ';
        }
    } else {
        // A, B, C etc.
        text += val;
    }
    
    sentenceOutputEl.value = text;
    sentenceOutputEl.scrollTop = sentenceOutputEl.scrollHeight; // auto scroll
    
    // Highlight character bubble preview popups
    triggerCharBubbleState(val);
    
    // Play voice speech audio cue for current input if it's a word
    if (isWord) {
        speakText(val);
    }
}

// Animate popping visual overlays
function triggerCharBubbleState(char) {
    if (!char) {
        lastAddedCharEl.classList.remove('pop');
        return;
    }
    lastAddedCharEl.textContent = char;
    lastAddedCharEl.classList.add('pop');
    
    setTimeout(() => {
        lastAddedCharEl.classList.remove('pop');
    }, 1200);
}

// Speech Synthesizers
let speechVoices = [];

function initVoiceSynthesis() {
    if ('speechSynthesis' in window) {
        // Populate selection box
        const loadVoices = () => {
            speechVoices = window.speechSynthesis.getVoices();
            voiceSelect.innerHTML = '<option value="">Default OS Voice</option>';
            
            speechVoices.forEach((voice, index) => {
                const option = document.createElement('option');
                option.value = index;
                option.textContent = `${voice.name} (${voice.lang})`;
                voiceSelect.appendChild(option);
            });
        };
        
        loadVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }
    } else {
        console.warn('Speech synthesis not supported on this browser.');
        document.querySelector('.voice-settings').style.display = 'none';
    }
}

function speakText(text) {
    if (!('speechSynthesis' in window)) return;
    
    // Cancel ongoing speech sounds
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Load adjustments
    const selectedVoiceIndex = voiceSelect.value;
    if (selectedVoiceIndex !== "") {
        utterance.voice = speechVoices[parseInt(selectedVoiceIndex)];
    }
    
    utterance.rate = parseFloat(rateSlider.value);
    utterance.pitch = parseFloat(pitchSlider.value);
    
    window.speechSynthesis.speak(utterance);
}

// System network checks (polling)
function refreshSystemStatus() {
    fetch(`${API_BASE}/status`)
    .then(res => res.json())
    .then(data => {
        // 1. Java check
        const javaInd = document.getElementById('java-status');
        if (data.javaStatus === 'online') {
            updateStatusPulse(javaInd, 'green', 'Java API: Online');
        } else {
            updateStatusPulse(javaInd, 'red', 'Java API: Error');
        }
        
        // 2. MySQL DB check
        const dbInd = document.getElementById('db-status');
        if (data.databaseConnected) {
            updateStatusPulse(dbInd, 'green', 'MySQL DB: Connected');
        } else {
            updateStatusPulse(dbInd, 'red', 'MySQL DB: Offline');
        }
        
        // 3. Python status parse
        const pyInd = document.getElementById('python-status');
        let parsedPy = {};
        try {
            parsedPy = typeof data.pythonStatus === 'string' ? JSON.parse(data.pythonStatus) : data.pythonStatus;
        } catch(e) {
            parsedPy = { status: 'offline' };
        }
        
        if (parsedPy.status === 'online') {
            updateStatusPulse(pyInd, 'green', 'Python AI: Online');
            retrainNotifyBox.innerHTML = `
                <p><i class="fa-solid fa-circle-check" style="color: var(--success);"></i> TensorFlow model is active and loaded.</p>
                <button class="btn btn-small btn-outline" id="btn-retrain-backend"><i class="fa-solid fa-dumbbell"></i> Retrain Model</button>
            `;
            // Re-assign retraining attachments
            document.getElementById('btn-retrain-backend').addEventListener('click', requestModelRetraining);
        } else {
            updateStatusPulse(pyInd, 'red', 'Python AI: Offline');
            retrainNotifyBox.innerHTML = `
                <p><i class="fa-solid fa-circle-exclamation" style="color: var(--accent);"></i> Python AI service is currently unreachable.</p>
                <p class="small text-danger">Please ensure localhost:5000 is online.</p>
            `;
        }
    })
    .catch(err => {
        console.error('System API status fetch failure:', err);
        // Wipe all statuses
        updateStatusPulse(document.getElementById('java-status'), 'red', 'Java API: Offline');
        updateStatusPulse(document.getElementById('db-status'), 'red', 'MySQL DB: Offline');
        updateStatusPulse(document.getElementById('python-status'), 'red', 'Python AI: Offline');
    });
}

function updateStatusPulse(element, color, label) {
    if (!element) return;
    const pulse = element.querySelector('.pulse');
    const lbl = element.querySelector('.label');
    
    pulse.className = `pulse ${color}`;
    lbl.textContent = label;
}

// Fetch database records
function refreshDatabaseLogs() {
    fetch(`${API_BASE}/history`)
    .then(res => res.json())
    .then(data => {
        if (!data || data.length === 0) {
            dbLogsTbody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">No database records located.</td>
                </tr>
            `;
            return;
        }
        
        let htmlRows = '';
        data.forEach(log => {
            const date = new Date(log.timestamp);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const confidencePercentage = Math.round(log.confidence * 100);
            
            htmlRows += `
                <tr>
                    <td>${log.id}</td>
                    <td><strong>${log.predictedSign}</strong></td>
                    <td>
                        <span style="color: ${confidencePercentage > 75 ? 'var(--success)' : 'var(--warning)'}; font-weight:600;">
                            ${confidencePercentage}%
                        </span>
                    </td>
                    <td>${timeStr}</td>
                </tr>
            `;
        });
        dbLogsTbody.innerHTML = htmlRows;
    })
    .catch(err => {
        console.error('Failed to fetch DB logs:', err);
    });
}

// Delete databases logs
function wipeDatabaseHistory() {
    if (confirm('Are you sure you want to delete all database prediction records?')) {
        fetch(`${API_BASE}/history`, {
            method: 'DELETE'
        })
        .then(res => res.json())
        .then(() => {
            refreshDatabaseLogs();
        })
        .catch(err => {
            console.error('Failed to clear database registry:', err);
        });
    }
}

// Request Force retraining
function requestModelRetraining() {
    btnRetrainBackend.disabled = true;
    btnRetrainBackend.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Compiling CNN...';
    
    // Stop streams during heavy tensorflow compiles
    let wasStreaming = isStreamingActive;
    if (isStreamingActive) {
        toggleFrameCapture();
    }
    
    fetch(`${API_BASE}/train`, {
        method: 'POST'
    })
    .then(res => res.json())
    .then(data => {
        btnRetrainBackend.disabled = false;
        btnRetrainBackend.innerHTML = '<i class="fa-solid fa-dumbbell"></i> Retrain Model';
        
        let msg = '';
        try {
            const parsed = typeof data === 'string' ? JSON.parse(data) : data;
            msg = parsed.message || 'Succesfully trained.';
        } catch(e) {
            msg = 'Succesfully trained.';
        }
        
        alert(`Model retrained successfully!\nDetail: ${msg}`);
        
        // Re-authenticate system status
        refreshSystemStatus();
        
        // Restart capture streams if they were running
        if (wasStreaming) {
            toggleFrameCapture();
        }
    })
    .catch(err => {
        btnRetrainBackend.disabled = false;
        btnRetrainBackend.innerHTML = '<i class="fa-solid fa-dumbbell"></i> Retrain Model';
        console.error('Failed to train model:', err);
        alert('Model retraining request failed. Please check Python console logs.');
        
        if (wasStreaming) {
            toggleFrameCapture();
        }
    });
}
