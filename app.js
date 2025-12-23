/**
 * Gemini Transcriber - 音声文字起こしアプリ
 * Gemini APIを使用してブラウザから直接文字起こし
 */

class GeminiTranscriber {
    constructor() {
        // DOM Elements
        this.apiKeyInput = document.getElementById('apiKeyInput');
        this.toggleApiKeyBtn = document.getElementById('toggleApiKey');
        this.saveApiKeyBtn = document.getElementById('saveApiKey');
        this.apiKeyFile = document.getElementById('apiKeyFile');
        this.apiKeyStatus = document.getElementById('apiKeyStatus');
        this.dropzone = document.getElementById('dropzone');
        this.audioFileInput = document.getElementById('audioFileInput');
        this.fileList = document.getElementById('fileList');
        this.transcribeBtn = document.getElementById('transcribeBtn');
        this.progressSection = document.getElementById('progressSection');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.resultsSection = document.getElementById('resultsSection');
        this.resultsList = document.getElementById('resultsList');

        // State
        this.files = [];
        this.apiKey = '';
        this.isProcessing = false;

        this.init();
    }

    init() {
        // API Key events
        this.apiKeyInput.addEventListener('input', () => this.onApiKeyInput());
        this.toggleApiKeyBtn.addEventListener('click', () => this.toggleApiKeyVisibility());
        this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
        this.apiKeyFile.addEventListener('change', (e) => this.loadApiKeyFile(e));

        // File upload events
        this.dropzone.addEventListener('click', () => this.audioFileInput.click());
        this.dropzone.addEventListener('dragover', (e) => this.onDragOver(e));
        this.dropzone.addEventListener('dragleave', () => this.onDragLeave());
        this.dropzone.addEventListener('drop', (e) => this.onDrop(e));
        this.audioFileInput.addEventListener('change', (e) => this.onFileSelect(e));

        // Transcribe button
        this.transcribeBtn.addEventListener('click', () => this.startTranscription());

        // Load saved API key
        const savedKey = localStorage.getItem('gemini_api_key');
        if (savedKey) {
            this.apiKeyInput.value = savedKey;
            this.apiKey = savedKey;
            this.updateApiKeyStatus(true);
        }
    }

    // ===== API Key Methods =====

    onApiKeyInput() {
        this.apiKey = this.apiKeyInput.value.trim();
        // 入力中は保存しない（保存ボタンで保存）
        this.updateTranscribeButton();
    }

    saveApiKey() {
        this.apiKey = this.apiKeyInput.value.trim();
        if (this.apiKey) {
            localStorage.setItem('gemini_api_key', this.apiKey);
            this.updateApiKeyStatus(true, '✓ 保存しました！');
            this.saveApiKeyBtn.classList.add('saved');
            this.saveApiKeyBtn.textContent = '✓ 保存済';
            setTimeout(() => {
                this.saveApiKeyBtn.classList.remove('saved');
                this.saveApiKeyBtn.innerHTML = '💾 保存';
            }, 2000);
        } else {
            this.updateApiKeyStatus(false, 'APIキーを入力してください');
        }
        this.updateTranscribeButton();
    }

    toggleApiKeyVisibility() {
        if (this.apiKeyInput.type === 'password') {
            this.apiKeyInput.type = 'text';
            this.toggleApiKeyBtn.textContent = '🙈';
        } else {
            this.apiKeyInput.type = 'password';
            this.toggleApiKeyBtn.textContent = '👁️';
        }
    }

    async loadApiKeyFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            this.apiKey = text.trim();
            this.apiKeyInput.value = this.apiKey;
            localStorage.setItem('gemini_api_key', this.apiKey);
            this.updateApiKeyStatus(true, 'ファイルから読み込み完了');
            this.updateTranscribeButton();
        } catch (err) {
            console.error('APIキーファイル読み込みエラー:', err);
            this.updateApiKeyStatus(false, '読み込み失敗');
        }
    }

    updateApiKeyStatus(success, message = '') {
        if (success) {
            this.apiKeyStatus.textContent = message || '✓ 設定済み';
            this.apiKeyStatus.className = 'status-badge success';
        } else if (message) {
            this.apiKeyStatus.textContent = message;
            this.apiKeyStatus.className = 'status-badge error';
        } else {
            this.apiKeyStatus.textContent = '';
            this.apiKeyStatus.className = 'status-badge';
        }
    }

    // ===== File Upload Methods =====

    onDragOver(e) {
        e.preventDefault();
        this.dropzone.classList.add('dragover');
    }

    onDragLeave() {
        this.dropzone.classList.remove('dragover');
    }

    onDrop(e) {
        e.preventDefault();
        this.dropzone.classList.remove('dragover');

        const files = Array.from(e.dataTransfer.files);
        this.addFiles(files);
    }

    onFileSelect(e) {
        const files = Array.from(e.target.files);
        this.addFiles(files);
        e.target.value = ''; // Reset input
    }

    addFiles(files) {
        const audioFiles = files.filter(file =>
            file.type.startsWith('audio/') ||
            file.type.startsWith('video/') ||
            /\.(mp3|wav|m4a|webm|ogg|mp4|flac)$/i.test(file.name)
        );

        this.files.push(...audioFiles);
        this.renderFileList();
        this.updateTranscribeButton();
    }

    removeFile(index) {
        this.files.splice(index, 1);
        this.renderFileList();
        this.updateTranscribeButton();
    }

    renderFileList() {
        if (this.files.length === 0) {
            this.fileList.innerHTML = '';
            return;
        }

        this.fileList.innerHTML = this.files.map((file, index) => `
            <div class="file-item">
                <div class="file-item-info">
                    <span class="file-item-icon">🎵</span>
                    <div>
                        <div class="file-item-name">${file.name}</div>
                        <div class="file-item-size">${this.formatFileSize(file.size)}</div>
                    </div>
                </div>
                <button class="file-item-remove" onclick="transcriber.removeFile(${index})" title="削除">✕</button>
            </div>
        `).join('');
    }

    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    updateTranscribeButton() {
        this.transcribeBtn.disabled = !this.apiKey || this.files.length === 0 || this.isProcessing;
    }

    // ===== Transcription Methods =====

    async startTranscription() {
        if (this.isProcessing) return;

        this.isProcessing = true;
        this.updateTranscribeButton();
        this.progressSection.style.display = 'block';
        this.resultsSection.style.display = 'block';
        this.resultsList.innerHTML = '';

        const totalFiles = this.files.length;

        for (let i = 0; i < totalFiles; i++) {
            const file = this.files[i];
            const progress = ((i) / totalFiles) * 100;
            this.progressFill.style.width = `${progress}%`;
            this.progressText.textContent = `処理中: ${file.name} (${i + 1}/${totalFiles})`;

            await this.transcribeFile(file, i);
        }

        this.progressFill.style.width = '100%';
        this.progressText.textContent = `完了！ ${totalFiles}ファイルを処理しました`;

        this.isProcessing = false;
        this.files = [];
        this.renderFileList();
        this.updateTranscribeButton();
    }

    async transcribeFile(file, index) {
        const resultId = `result-${index}`;

        // プレースホルダーを追加
        this.resultsList.innerHTML += `
            <div class="result-item" id="${resultId}">
                <div class="result-header">
                    <span class="result-filename">📄 ${file.name}</span>
                    <span class="result-status">処理中...</span>
                </div>
                <div class="result-text">文字起こし中...</div>
            </div>
        `;

        try {
            // ファイルをBase64に変換
            const base64Data = await this.fileToBase64(file);
            const mimeType = file.type || 'audio/mpeg';

            // Gemini APIにリクエスト
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${this.apiKey}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                {
                                    text: "以下の音声を日本語で文字起こししてください。話者ラベルやタイムスタンプは不要で、読みやすい段落で出力してください。最後まで諦めずに生成してください。"
                                },
                                {
                                    inline_data: {
                                        mime_type: mimeType,
                                        data: base64Data
                                    }
                                }
                            ]
                        }]
                    })
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || `API Error: ${response.status}`);
            }

            const data = await response.json();
            const transcription = data.candidates?.[0]?.content?.parts?.[0]?.text || '文字起こし結果がありません';

            // 結果を更新
            this.updateResult(resultId, file.name, transcription, true);

        } catch (error) {
            console.error(`Error transcribing ${file.name}:`, error);
            this.updateResult(resultId, file.name, error.message, false);
        }
    }

    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    updateResult(resultId, filename, content, success) {
        const resultElement = document.getElementById(resultId);
        if (!resultElement) return;

        const textFilename = filename.replace(/\.[^.]+$/, '.txt');

        if (success) {
            resultElement.innerHTML = `
                <div class="result-header">
                    <span class="result-filename">📄 ${filename}</span>
                    <div class="result-actions">
                        <button class="result-btn" onclick="transcriber.copyToClipboard('${resultId}')">📋 コピー</button>
                        <button class="result-btn" onclick="transcriber.downloadResult('${textFilename}', '${resultId}')">💾 保存</button>
                    </div>
                </div>
                <div class="result-text" id="${resultId}-text">${this.escapeHtml(content)}</div>
            `;
        } else {
            resultElement.innerHTML = `
                <div class="result-header">
                    <span class="result-filename">📄 ${filename}</span>
                </div>
                <div class="result-error">❌ エラー: ${this.escapeHtml(content)}</div>
            `;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    copyToClipboard(resultId) {
        const textElement = document.getElementById(`${resultId}-text`);
        if (!textElement) return;

        navigator.clipboard.writeText(textElement.textContent)
            .then(() => alert('クリップボードにコピーしました！'))
            .catch(err => console.error('コピー失敗:', err));
    }

    downloadResult(filename, resultId) {
        const textElement = document.getElementById(`${resultId}-text`);
        if (!textElement) return;

        const blob = new Blob([textElement.textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Initialize
let transcriber;
document.addEventListener('DOMContentLoaded', () => {
    transcriber = new GeminiTranscriber();
});
