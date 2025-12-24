/**
 * Gemini Transcriber - 音声文字起こしアプリ (File API版)
 * Gemini File APIを使用して大容量ファイルにも対応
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
        console.log('Initializing GeminiTranscriber...');
        
        // API Key events
        this.apiKeyInput.addEventListener('input', () => this.onApiKeyInput());
        this.toggleApiKeyBtn.addEventListener('click', () => this.toggleApiKeyVisibility());
        this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
        this.apiKeyFile.addEventListener('change', (e) => this.loadApiKeyFile(e));

        // File upload events
        this.dropzone.addEventListener('click', (e) => {
            // label内のクリックを除外
            if (e.target.closest('.file-select-btn')) return;
            this.audioFileInput.click();
        });
        this.dropzone.addEventListener('dragover', (e) => this.onDragOver(e));
        this.dropzone.addEventListener('dragleave', () => this.onDragLeave());
        this.dropzone.addEventListener('drop', (e) => this.onDrop(e));
        this.audioFileInput.addEventListener('change', (e) => this.onFileSelect(e));

        // Transcribe button
        this.transcribeBtn.addEventListener('click', () => this.startTranscription());

        // Load saved API key
        try {
            const savedKey = localStorage.getItem('gemini_api_key');
            if (savedKey) {
                this.apiKeyInput.value = savedKey;
                this.apiKey = savedKey;
                this.updateApiKeyStatus(true);
                console.log('API key loaded from localStorage');
            }
        } catch (e) {
            console.error('localStorage error:', e);
        }
    }

    // ===== API Key Methods =====

    onApiKeyInput() {
        this.apiKey = this.apiKeyInput.value.trim();
        this.updateTranscribeButton();
    }

    saveApiKey() {
        this.apiKey = this.apiKeyInput.value.trim();
        if (this.apiKey) {
            try {
                localStorage.setItem('gemini_api_key', this.apiKey);
                this.updateApiKeyStatus(true, '✓ 保存しました！');
                this.saveApiKeyBtn.classList.add('saved');
                this.saveApiKeyBtn.textContent = '✓ 保存済';
                setTimeout(() => {
                    this.saveApiKeyBtn.classList.remove('saved');
                    this.saveApiKeyBtn.innerHTML = '💾 保存';
                }, 2000);
                console.log('API key saved');
            } catch (e) {
                console.error('localStorage save error:', e);
                this.updateApiKeyStatus(false, '保存に失敗しました');
            }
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
            console.log('API key loaded from file');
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
        console.log('File selected:', e.target.files);
        const files = Array.from(e.target.files);
        this.addFiles(files);
        e.target.value = '';
    }

    addFiles(files) {
        const audioFiles = files.filter(file =>
            file.type.startsWith('audio/') ||
            file.type.startsWith('video/') ||
            /\.(mp3|wav|m4a|webm|ogg|mp4|flac)$/i.test(file.name)
        );

        console.log('Audio files filtered:', audioFiles.length);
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
                        <div class="file-item-name">${this.escapeHtml(file.name)}</div>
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
        console.log('Button state:', {
            apiKey: !!this.apiKey,
            filesCount: this.files.length,
            isProcessing: this.isProcessing,
            disabled: this.transcribeBtn.disabled
        });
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
                    <span class="result-filename">📄 ${this.escapeHtml(file.name)}</span>
                    <span class="result-status">アップロード中...</span>
                </div>
                <div class="result-text">ファイルをアップロードしています...</div>
            </div>
        `;

        try {
            // ステップ1: File APIでファイルをアップロード
            const uploadedFile = await this.uploadFileToGemini(file, resultId);
            
            // ステップ2: アップロードしたファイルを使って文字起こし
            await this.transcribeWithFileApi(file, uploadedFile, resultId);

        } catch (error) {
            console.error(`Error transcribing ${file.name}:`, error);
            this.updateResult(resultId, file.name, error.message, false);
        }
    }

    async uploadFileToGemini(file, resultId) {
        // ステータス更新
        const statusElement = document.querySelector(`#${resultId} .result-status`);
        if (statusElement) {
            statusElement.textContent = 'アップロード中...';
        }

        // FormDataを使用してファイルをアップロード
        const formData = new FormData();
        formData.append('file', file);

        const uploadResponse = await fetch(
            `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${this.apiKey}`,
            {
                method: 'POST',
                body: formData
            }
        );

        if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json();
            throw new Error(errorData.error?.message || `Upload failed: ${uploadResponse.status}`);
        }

        const uploadData = await uploadResponse.json();
        console.log('Uploaded file:', uploadData);

        // ファイルの処理完了を待つ
        const fileUri = uploadData.file.uri;
        const fileName = uploadData.file.name;
        
        if (statusElement) {
            statusElement.textContent = 'ファイル処理中...';
        }

        await this.waitForFileProcessing(fileName);

        return { uri: fileUri, name: fileName };
    }

    async waitForFileProcessing(fileName) {
        // ファイルがGemini側で処理されるまで待機
        let attempts = 0;
        const maxAttempts = 60; // 最大60回試行（約60秒）

        while (attempts < maxAttempts) {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${this.apiKey}`,
                { method: 'GET' }
            );

            if (response.ok) {
                const fileData = await response.json();
                console.log('File state:', fileData.state);
                if (fileData.state === 'ACTIVE') {
                    return; // 処理完了
                }
                if (fileData.state === 'FAILED') {
                    throw new Error('File processing failed');
                }
            }

            // 1秒待機
            await new Promise(resolve => setTimeout(resolve, 1000));
            attempts++;
        }

        throw new Error('File processing timeout');
    }

    async transcribeWithFileApi(file, uploadedFile, resultId) {
        // ステータス更新
        const statusElement = document.querySelector(`#${resultId} .result-status`);
        const textElement = document.querySelector(`#${resultId} .result-text`);
        
        if (statusElement) {
            statusElement.textContent = '文字起こし中...';
        }
        if (textElement) {
            textElement.textContent = 'AI処理中...';
        }

        // Gemini APIにリクエスト（File URIを使用）
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${this.apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            {
                                text: "あなたは音声文字起こしの専門家です。以下の音声/動画を日本語で文字起こししてください。

## 重要なルール
- 話者分離を行い、各発言に話者ラベルを付けてください
- 話者は ${n} 人です。使用する話者ラベル: ${labels}
- 文字起こし以外の説明やコメントは一切不要です
- タイムスタンプは不要です
- 音声の最初から最後まで全て文字起こししてください

## 出力形式
必ず以下のJSON形式のみで出力してください。マークダウンのコードブロックは使わないでください。

{"segments":[{"speaker":"話者1","text":"発言内容"},{"speaker":"話者2","text":"発言内容"}]}`;
  }
"
                            },
                            {
                                file_data: {
                                    mime_type: file.type || 'audio/mpeg',
                                    file_uri: uploadedFile.uri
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

        // アップロードしたファイルを削除（オプション）
        try {
            await fetch(
                `https://generativelanguage.googleapis.com/v1beta/${uploadedFile.name}?key=${this.apiKey}`,
                { method: 'DELETE' }
            );
            console.log('File deleted:', uploadedFile.name);
        } catch (e) {
            console.log('File cleanup failed:', e);
        }
    }

    updateResult(resultId, filename, content, success) {
        const resultElement = document.getElementById(resultId);
        if (!resultElement) return;

        const textFilename = filename.replace(/\.[^.]+$/, '.txt');
        const safeId = resultId.replace(/[^a-zA-Z0-9-]/g, '_');

        if (success) {
            resultElement.innerHTML = `
                <div class="result-header">
                    <span class="result-filename">📄 ${this.escapeHtml(filename)}</span>
                    <div class="result-actions">
                        <button class="result-btn" onclick="transcriber.copyToClipboard('${safeId}')">📋 コピー</button>
                        <button class="result-btn" onclick="transcriber.downloadResult('${this.escapeHtml(textFilename)}', '${safeId}')">💾 保存</button>
                    </div>
                </div>
                <div class="result-text" id="${safeId}-text">${this.escapeHtml(content)}</div>
            `;
        } else {
            resultElement.innerHTML = `
                <div class="result-header">
                    <span class="result-filename">📄 ${this.escapeHtml(filename)}</span>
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