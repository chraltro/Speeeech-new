// Speeeech - AI Audio Transcription App
class SpeechApp {
    constructor() {
        this.audioContext = null;
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.isRecording = false;
        this.recordingStartTime = null;
        this.currentAudio = null;
        this.transcriptionData = null;
        this.apiKey = null;
        this.settings = this.loadSettings();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupFileUpload();
        this.loadAPIKey();
        this.updateTranscriptionCount();
        this.setupAudioContext();
    }

    // Settings Management
    loadSettings() {
        const defaultSettings = {
            apiKey: '',
            customPrompt: '',
            saveTranscriptions: true,
            autoStructure: false,
            language: 'auto',
            model: 'gpt-4o-transcribe'
        };
        
        const saved = localStorage.getItem('speeeech-settings');
        return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
    }

    saveSettings() {
        localStorage.setItem('speeeech-settings', JSON.stringify(this.settings));
    }

    loadAPIKey() {
        this.apiKey = this.settings.apiKey;
        this.updateAPIStatus();
        
        if (this.apiKey) {
            document.getElementById('apiKeyInput').value = this.apiKey;
        }
    }

    updateAPIStatus() {
        const statusElement = document.getElementById('apiStatus');
        const indicator = statusElement.querySelector('.status-indicator');
        const text = statusElement.querySelector('.status-text');
        
        if (this.apiKey && this.apiKey.startsWith('sk-')) {
            indicator.classList.add('connected');
            text.textContent = 'API: Connected';
        } else {
            indicator.classList.remove('connected');
            text.textContent = 'API: Not Connected';
        }
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Recording controls
        document.getElementById('recordBtn').addEventListener('click', () => this.startRecording());
        document.getElementById('stopRecordBtn').addEventListener('click', () => this.stopRecording());
        document.getElementById('clearRecordBtn').addEventListener('click', () => this.clearRecording());

        // Transcription
        document.getElementById('transcribeBtn').addEventListener('click', () => this.transcribeAudio());

        // Settings modal
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
        document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());
        document.getElementById('saveSettings').addEventListener('click', () => this.saveSettingsFromModal());
        document.getElementById('cancelSettings').addEventListener('click', () => this.closeSettings());

        // Export modal
        document.getElementById('exportBtn').addEventListener('click', () => this.openExport());
        document.getElementById('closeExport').addEventListener('click', () => this.closeExport());
        document.querySelectorAll('.export-option').forEach(btn => {
            btn.addEventListener('click', (e) => this.exportTranscription(e.currentTarget.dataset.format));
        });

        // Results controls
        document.getElementById('structureBtn').addEventListener('click', () => this.structureText());
        document.getElementById('clearResultsBtn').addEventListener('click', () => this.clearResults());

        // Model change handling
        document.getElementById('modelSelect').addEventListener('change', (e) => {
            this.settings.model = e.target.value;
            this.saveSettings();
        });

        // Language change handling
        document.getElementById('languageSelect').addEventListener('change', (e) => {
            this.settings.language = e.target.value;
            this.saveSettings();
        });

        // Set initial values
        document.getElementById('modelSelect').value = this.settings.model;
        document.getElementById('languageSelect').value = this.settings.language;
    }

    setupFileUpload() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        uploadArea.addEventListener('click', () => fileInput.click());
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) {
                this.handleFileSelect(files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelect(e.target.files[0]);
            }
        });
    }

    async setupAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            console.error('Audio context setup failed:', error);
            this.showStatus('Audio context not supported', 'error');
        }
    }

    // Tab Management
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });
    }

    // File Handling
    handleFileSelect(file) {
        if (!this.isValidAudioFile(file)) {
            this.showStatus('Invalid file type. Please select an audio file.', 'error');
            return;
        }

        if (file.size > 25 * 1024 * 1024) { // 25MB limit
            this.showStatus('File too large. Maximum size is 25MB.', 'error');
            return;
        }

        this.currentAudio = file;
        this.updateUploadDisplay(file);
        this.enableTranscription();
        this.showStatus(`File selected: ${file.name}`, 'success');
    }

    isValidAudioFile(file) {
        const validTypes = ['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/m4a', 'audio/webm', 'audio/x-m4a'];
        const validExtensions = ['.mp3', '.mp4', '.wav', '.m4a', '.webm', '.mpeg', '.mpga'];
        
        return validTypes.includes(file.type) || 
               validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    }

    updateUploadDisplay(file) {
        const uploadContent = document.querySelector('.upload-content');
        uploadContent.innerHTML = `
            <div class="upload-icon">✅</div>
            <p><strong>${file.name}</strong></p>
            <p class="file-types">Size: ${this.formatFileSize(file.size)} | Type: ${file.type || 'Unknown'}</p>
        `;
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Audio Recording
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
            });

            this.recordedChunks = [];
            this.isRecording = true;
            this.recordingStartTime = Date.now();

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.createAudioFromRecording();
            };

            this.mediaRecorder.start(100); // Collect data every 100ms
            this.updateRecordingUI(true);
            this.startRecordingTimer();
            this.showStatus('Recording started...', 'success');

        } catch (error) {
            console.error('Recording failed:', error);
            this.showStatus('Recording failed. Please check microphone permissions.', 'error');
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
            this.isRecording = false;
            this.updateRecordingUI(false);
            this.showStatus('Recording stopped', 'success');
        }
    }

    clearRecording() {
        this.stopRecording();
        this.recordedChunks = [];
        this.currentAudio = null;
        this.updateRecordingUI(false);
        this.disableTranscription();
        document.getElementById('recordTimer').textContent = '00:00';
        this.showStatus('Recording cleared', 'success');
    }

    createAudioFromRecording() {
        if (this.recordedChunks.length === 0) return;

        const blob = new Blob(this.recordedChunks, { 
            type: this.mediaRecorder.mimeType 
        });
        
        this.currentAudio = new File([blob], `recording-${Date.now()}.webm`, {
            type: blob.type
        });

        this.enableTranscription();
        this.showStatus(`Recording ready (${this.formatFileSize(blob.size)})`, 'success');
    }

    updateRecordingUI(recording) {
        const recordBtn = document.getElementById('recordBtn');
        const stopBtn = document.getElementById('stopRecordBtn');
        const waveform = document.getElementById('waveform');

        recordBtn.disabled = recording;
        stopBtn.disabled = !recording;
        
        if (recording) {
            waveform.classList.add('recording');
            recordBtn.innerHTML = '🔴 RECORDING...';
        } else {
            waveform.classList.remove('recording');
            recordBtn.innerHTML = '🎤 START RECORDING';
        }
    }

    startRecordingTimer() {
        const timerElement = document.getElementById('recordTimer');
        const updateTimer = () => {
            if (this.isRecording) {
                const elapsed = Math.floor((Date.now() - this.recordingStartTime) / 1000);
                const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
                const seconds = (elapsed % 60).toString().padStart(2, '0');
                timerElement.textContent = `${minutes}:${seconds}`;
                setTimeout(updateTimer, 1000);
            }
        };
        updateTimer();
    }

    // Transcription
    enableTranscription() {
        document.getElementById('transcribeBtn').disabled = false;
    }

    disableTranscription() {
        document.getElementById('transcribeBtn').disabled = true;
    }

    async transcribeAudio() {
        if (!this.currentAudio) {
            this.showStatus('No audio file selected', 'error');
            return;
        }

        if (!this.apiKey) {
            this.showStatus('Please set your OpenAI API key in settings', 'error');
            this.openSettings();
            return;
        }

        this.setTranscriptionLoading(true);
        this.showStatus('Transcribing audio...', 'success');

        try {
            const result = await this.callOpenAITranscription();
            this.transcriptionData = result;
            this.displayTranscription(result);
            this.showResults();
            
            if (this.settings.saveTranscriptions) {
                this.saveTranscription(result);
            }

            if (this.settings.autoStructure) {
                setTimeout(() => this.structureText(), 1000);
            }

            this.updateTranscriptionCount();
            this.showStatus('Transcription completed successfully!', 'success');

        } catch (error) {
            console.error('Transcription failed:', error);
            this.showStatus(`Transcription failed: ${error.message}`, 'error');
        } finally {
            this.setTranscriptionLoading(false);
        }
    }

    async callOpenAITranscription() {
        const formData = new FormData();
        formData.append('file', this.currentAudio);
        formData.append('model', this.settings.model);
        
        // Handle language setting
        if (this.settings.language !== 'auto') {
            formData.append('language', this.settings.language);
        }

        // Add custom prompt if provided
        if (this.settings.customPrompt.trim()) {
            formData.append('prompt', this.settings.customPrompt);
        }

        // Set response format based on model capabilities
        if (this.settings.model === 'whisper-1') {
            formData.append('response_format', 'verbose_json');
            formData.append('timestamp_granularities[]', 'word');
        } else {
            formData.append('response_format', 'json');
        }

        const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `HTTP ${response.status}`);
        }

        const result = await response.json();
        
        // Process result based on model type
        if (this.settings.model === 'whisper-1' && result.words) {
            return {
                text: result.text,
                words: result.words,
                language: result.language,
                hasWordTimestamps: true
            };
        } else {
            // For GPT-4o models, we need to detect language separately if not specified
            return {
                text: result.text,
                words: null,
                language: await this.detectLanguage(result.text),
                hasWordTimestamps: false
            };
        }
    }

    async detectLanguage(text) {
        if (this.settings.language !== 'auto') {
            return this.settings.language;
        }

        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [{
                        role: 'user',
                        content: `Detect the language of this text and respond with only the ISO 639-1 language code: "${text.substring(0, 500)}"`
                    }],
                    max_tokens: 10,
                    temperature: 0
                })
            });

            if (response.ok) {
                const result = await response.json();
                return result.choices[0].message.content.trim().toLowerCase();
            }
        } catch (error) {
            console.error('Language detection failed:', error);
        }
        
        return 'unknown';
    }

    setTranscriptionLoading(loading) {
        const btn = document.getElementById('transcribeBtn');
        const text = btn.querySelector('.btn-text');
        const spinner = btn.querySelector('.loading-spinner');

        btn.disabled = loading;
        text.hidden = loading;
        spinner.hidden = !loading;

        if (loading) {
            btn.classList.add('loading');
        } else {
            btn.classList.remove('loading');
        }
    }

    displayTranscription(data) {
        const container = document.getElementById('transcriptionText');
        
        if (data.hasWordTimestamps && data.words) {
            // Display with clickable words
            container.innerHTML = data.words.map((word, index) => `
                <span class="word ${this.getConfidenceClass(word.confidence || 1)}" 
                      data-start="${word.start}" 
                      data-end="${word.end}"
                      data-index="${index}">
                    ${word.word}
                </span>
            `).join(' ');

            // Add click listeners for word playback
            container.querySelectorAll('.word').forEach(wordEl => {
                wordEl.addEventListener('click', () => this.playWordSegment(wordEl));
            });
        } else {
            // Display as regular text with artificial word boundaries
            const words = data.text.split(/\s+/);
            container.innerHTML = words.map((word, index) => `
                <span class="word high-confidence" data-index="${index}">
                    ${word}
                </span>
            `).join(' ');
        }

        // Set up audio player
        this.setupAudioPlayer();
    }

    getConfidenceClass(confidence) {
        if (confidence >= 0.8) return 'high-confidence';
        if (confidence >= 0.6) return 'medium-confidence';
        return 'low-confidence';
    }

    setupAudioPlayer() {
        const audioElement = document.getElementById('audioElement');
        const audioUrl = URL.createObjectURL(this.currentAudio);
        audioElement.src = audioUrl;

        // Update progress bar
        audioElement.addEventListener('timeupdate', () => {
            const progress = (audioElement.currentTime / audioElement.duration) * 100;
            document.getElementById('progressFill').style.width = `${progress}%`;
            document.getElementById('currentTime').textContent = this.formatTime(audioElement.currentTime);
        });

        audioElement.addEventListener('loadedmetadata', () => {
            document.getElementById('totalTime').textContent = this.formatTime(audioElement.duration);
        });
    }

    playWordSegment(wordElement) {
        const audioElement = document.getElementById('audioElement');
        const startTime = parseFloat(wordElement.dataset.start);
        const endTime = parseFloat(wordElement.dataset.end);

        if (!isNaN(startTime)) {
            // Highlight the word
            document.querySelectorAll('.word.playing').forEach(el => {
                el.classList.remove('playing');
            });
            wordElement.classList.add('playing');

            // Play the segment
            audioElement.currentTime = startTime;
            audioElement.play();

            // Stop at end time if available
            if (!isNaN(endTime)) {
                const stopHandler = () => {
                    if (audioElement.currentTime >= endTime) {
                        audioElement.pause();
                        wordElement.classList.remove('playing');
                        audioElement.removeEventListener('timeupdate', stopHandler);
                    }
                };
                audioElement.addEventListener('timeupdate', stopHandler);
            }
        }
    }

    formatTime(seconds) {
        if (isNaN(seconds)) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    showResults() {
        document.getElementById('resultsSection').hidden = false;
        document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
    }

    clearResults() {
        document.getElementById('resultsSection').hidden = true;
        document.getElementById('structuredContent').hidden = true;
        this.transcriptionData = null;
        
        // Clean up audio URL
        const audioElement = document.getElementById('audioElement');
        if (audioElement.src) {
            URL.revokeObjectURL(audioElement.src);
            audioElement.src = '';
        }
        
        this.showStatus('Results cleared', 'success');
    }

    // Text Structuring with ChatGPT
    async structureText() {
        if (!this.transcriptionData) {
            this.showStatus('No transcription data available', 'error');
            return;
        }

        if (!this.apiKey) {
            this.showStatus('Please set your OpenAI API key in settings', 'error');
            return;
        }

        this.showStatus('Structuring text with AI...', 'success');

        try {
            const structured = await this.callOpenAIStructuring();
            this.displayStructuredContent(structured);
            document.getElementById('structuredContent').hidden = false;
            this.showStatus('Text structured successfully!', 'success');
        } catch (error) {
            console.error('Structuring failed:', error);
            this.showStatus(`Structuring failed: ${error.message}`, 'error');
        }
    }

    async callOpenAIStructuring() {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-4',
                messages: [{
                    role: 'system',
                    content: `You are an expert at structuring transcribed text into logical sections. 
                    Analyze the following transcription and divide it into coherent sections with titles.
                    Return your response as a JSON array of objects, each with 'title' and 'content' properties.
                    Make sure each section has a clear, descriptive title and contains the relevant content.`
                }, {
                    role: 'user',
                    content: this.transcriptionData.text
                }],
                temperature: 0.3,
                max_tokens: 2000
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `HTTP ${response.status}`);
        }

        const result = await response.json();
        const content = result.choices[0].message.content;
        
        try {
            return JSON.parse(content);
        } catch (parseError) {
            // Fallback: create a simple structure
            return [{
                title: 'Full Transcription',
                content: this.transcriptionData.text
            }];
        }
    }

    displayStructuredContent(sections) {
        const container = document.getElementById('structureDisplay');
        container.innerHTML = sections.map(section => `
            <div class="section">
                <h4 class="section-title">${section.title}</h4>
                <div class="section-content">${section.content}</div>
            </div>
        `).join('');
    }

    // Export Functionality
    openExport() {
        if (!this.transcriptionData) {
            this.showStatus('No transcription data to export', 'error');
            return;
        }
        document.getElementById('exportModal').hidden = false;
    }

    closeExport() {
        document.getElementById('exportModal').hidden = true;
    }

    async exportTranscription(format) {
        if (!this.transcriptionData) {
            this.showStatus('No transcription data to export', 'error');
            return;
        }

        this.closeExport();
        this.showStatus(`Exporting as ${format.toUpperCase()}...`, 'success');

        try {
            let content, mimeType, extension;

            switch (format) {
                case 'txt':
                    content = this.transcriptionData.text;
                    mimeType = 'text/plain';
                    extension = 'txt';
                    break;

                case 'json':
                    content = JSON.stringify(this.transcriptionData, null, 2);
                    mimeType = 'application/json';
                    extension = 'json';
                    break;

                case 'srt':
                    content = this.generateSRT();
                    mimeType = 'text/plain';
                    extension = 'srt';
                    break;

                case 'vtt':
                    content = this.generateVTT();
                    mimeType = 'text/vtt';
                    extension = 'vtt';
                    break;

                case 'docx':
                    await this.exportAsDocx();
                    return;

                case 'pdf':
                    await this.exportAsPDF();
                    return;

                default:
                    throw new Error('Unsupported format');
            }

            this.downloadFile(content, `transcription-${Date.now()}.${extension}`, mimeType);
            this.showStatus(`Export completed as ${format.toUpperCase()}`, 'success');

        } catch (error) {
            console.error('Export failed:', error);
            this.showStatus(`Export failed: ${error.message}`, 'error');
        }
    }

    generateSRT() {
        if (!this.transcriptionData.hasWordTimestamps || !this.transcriptionData.words) {
            // Create simple SRT without timestamps
            return `1\n00:00:00,000 --> 99:99:99,999\n${this.transcriptionData.text}\n`;
        }

        let srt = '';
        let subtitleIndex = 1;
        const wordsPerSubtitle = 10;
        
        for (let i = 0; i < this.transcriptionData.words.length; i += wordsPerSubtitle) {
            const chunk = this.transcriptionData.words.slice(i, i + wordsPerSubtitle);
            const startTime = this.formatSRTTime(chunk[0].start);
            const endTime = this.formatSRTTime(chunk[chunk.length - 1].end);
            const text = chunk.map(w => w.word).join(' ');
            
            srt += `${subtitleIndex}\n${startTime} --> ${endTime}\n${text}\n\n`;
            subtitleIndex++;
        }
        
        return srt;
    }

    generateVTT() {
        const srt = this.generateSRT();
        return 'WEBVTT\n\n' + srt.replace(/(\d+)\n(\d{2}:\d{2}:\d{2}),(\d{3}) --> (\d{2}:\d{2}:\d{2}),(\d{3})/g, 
            '$2.$3 --> $4.$5');
    }

    formatSRTTime(seconds) {
        const date = new Date(seconds * 1000);
        const hours = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        const secs = date.getUTCSeconds().toString().padStart(2, '0');
        const ms = date.getUTCMilliseconds().toString().padStart(3, '0');
        return `${hours}:${minutes}:${secs},${ms}`;
    }

    async exportAsDocx() {
        // Simple DOCX generation using XML
        const docxContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
            <w:body>
                <w:p>
                    <w:r>
                        <w:t>${this.transcriptionData.text}</w:t>
                    </w:r>
                </w:p>
            </w:body>
        </w:document>`;
        
        this.downloadFile(docxContent, `transcription-${Date.now()}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    }

    async exportAsPDF() {
        // Create a simple PDF-like text file (would need a PDF library for real PDF)
        const pdfContent = `TRANSCRIPTION REPORT
Generated: ${new Date().toLocaleString()}
Language: ${this.transcriptionData.language || 'Unknown'}

${this.transcriptionData.text}`;
        
        this.downloadFile(pdfContent, `transcription-${Date.now()}.txt`, 'text/plain');
        this.showStatus('Note: Basic text export (PDF library not included)', 'warning');
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Local Storage Management
    saveTranscription(data) {
        const transcriptions = this.getStoredTranscriptions();
        const newTranscription = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            filename: this.currentAudio.name || 'Recording',
            language: data.language,
            text: data.text,
            hasWordTimestamps: data.hasWordTimestamps,
            words: data.words
        };
        
        transcriptions.unshift(newTranscription);
        
        // Keep only last 50 transcriptions
        if (transcriptions.length > 50) {
            transcriptions.splice(50);
        }
        
        localStorage.setItem('speeeech-transcriptions', JSON.stringify(transcriptions));
    }

    getStoredTranscriptions() {
        const stored = localStorage.getItem('speeeech-transcriptions');
        return stored ? JSON.parse(stored) : [];
    }

    updateTranscriptionCount() {
        const count = this.getStoredTranscriptions().length;
        document.getElementById('transcriptionCount').textContent = `Transcriptions: ${count}`;
    }

    // Settings Modal Management
    openSettings() {
        const modal = document.getElementById('settingsModal');
        const apiKeyInput = document.getElementById('apiKeyInput');
        const promptInput = document.getElementById('promptInput');
        const saveTranscriptions = document.getElementById('saveTranscriptions');
        const autoStructure = document.getElementById('autoStructure');

        apiKeyInput.value = this.settings.apiKey;
        promptInput.value = this.settings.customPrompt;
        saveTranscriptions.checked = this.settings.saveTranscriptions;
        autoStructure.checked = this.settings.autoStructure;

        modal.hidden = false;
    }

    closeSettings() {
        document.getElementById('settingsModal').hidden = true;
    }

    saveSettingsFromModal() {
        const apiKeyInput = document.getElementById('apiKeyInput');
        const promptInput = document.getElementById('promptInput');
        const saveTranscriptions = document.getElementById('saveTranscriptions');
        const autoStructure = document.getElementById('autoStructure');

        this.settings.apiKey = apiKeyInput.value.trim();
        this.settings.customPrompt = promptInput.value.trim();
        this.settings.saveTranscriptions = saveTranscriptions.checked;
        this.settings.autoStructure = autoStructure.checked;

        this.apiKey = this.settings.apiKey;
        this.saveSettings();
        this.updateAPIStatus();
        this.closeSettings();
        
        this.showStatus('Settings saved successfully', 'success');
    }

    // Utility Methods
    showStatus(message, type = 'info') {
        const statusElement = document.getElementById('statusText');
        statusElement.textContent = message;
        statusElement.className = `text-${type}`;
        
        // Auto-clear status after 5 seconds
        setTimeout(() => {
            if (statusElement.textContent === message) {
                statusElement.textContent = 'Ready to transcribe';
                statusElement.className = '';
            }
        }, 5000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SpeechApp();
});