// テーマ切替
const themeToggle = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
    document.body.classList.add('dark');
}

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
});

// グローバル変数
let videoFile = null;
let videoDuration = 0;
let startTime = 0;
let endTime = 0;
let extractedImages = [];
let isDragging = null;

// DOM要素
const elements = {
    stepUpload: document.getElementById('step-upload'),
    stepRange: document.getElementById('step-range'),
    stepSettings: document.getElementById('step-settings'),
    stepProcessing: document.getElementById('step-processing'),
    stepComplete: document.getElementById('step-complete'),
    uploadArea: document.getElementById('upload-area'),
    videoInput: document.getElementById('video-input'),
    previewVideo: document.getElementById('preview-video'),
    fileName: document.getElementById('file-name'),
    videoDurationDisplay: document.getElementById('video-duration'),
    rangeTrack: document.getElementById('range-track'),
    rangeSelected: document.getElementById('range-selected'),
    handleStart: document.getElementById('handle-start'),
    handleEnd: document.getElementById('handle-end'),
    startTimeDisplay: document.getElementById('start-time-display'),
    endTimeDisplay: document.getElementById('end-time-display'),
    durationDisplay: document.getElementById('duration-display'),
    btnBackUpload: document.getElementById('btn-back-upload'),
    btnNextSettings: document.getElementById('btn-next-settings'),
    btnBackRange: document.getElementById('btn-back-range'),
    btnStartConvert: document.getElementById('btn-start-convert'),
    btnDownload: document.getElementById('btn-download'),
    btnRestart: document.getElementById('btn-restart'),
    frameCount: document.getElementById('frame-count'),
    jpegQuality: document.getElementById('jpeg-quality'),
    qualityValue: document.getElementById('quality-value'),
    customSize: document.getElementById('custom-size'),
    outputWidth: document.getElementById('output-width'),
    outputHeight: document.getElementById('output-height'),
    keepAspect: document.getElementById('keep-aspect'),
    progressFill: document.getElementById('progress-fill'),
    progressPercent: document.getElementById('progress-percent'),
    statusMessage: document.getElementById('status-message'),
    outputCount: document.getElementById('output-count'),
    previewGrid: document.getElementById('preview-grid')
};

// ユーティリティ関数
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1);
    return `${mins}:${secs.padStart(4, '0')}`;
}

function showStep(stepId) {
    document.querySelectorAll('.step').forEach(step => step.classList.remove('active'));
    document.getElementById(stepId).classList.add('active');
}

function updateProgress(percent, message) {
    elements.progressFill.style.width = `${percent}%`;
    elements.progressPercent.textContent = Math.round(percent);
    if (message) elements.statusMessage.textContent = message;
}

// アップロード処理
elements.uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
});

elements.uploadArea.addEventListener('dragleave', () => {
    elements.uploadArea.classList.remove('dragover');
});

elements.uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) {
        handleVideoFile(file);
    }
});

elements.uploadArea.addEventListener('click', (e) => {
    if (e.target.tagName === 'LABEL' || e.target.tagName === 'INPUT') return;
    elements.videoInput.click();
});

elements.videoInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleVideoFile(e.target.files[0]);
});

function handleVideoFile(file) {
    videoFile = file;
    const url = URL.createObjectURL(file);
    elements.previewVideo.src = url;
    elements.fileName.textContent = file.name;

    elements.previewVideo.onloadedmetadata = () => {
        videoDuration = elements.previewVideo.duration;
        startTime = 0;
        endTime = videoDuration;

        elements.videoDurationDisplay.textContent = formatTime(videoDuration);
        elements.outputWidth.value = elements.previewVideo.videoWidth;
        elements.outputHeight.value = elements.previewVideo.videoHeight;

        updateRangeUI();
        showStep('step-range');
    };
}

// 範囲スライダー処理
function updateRangeUI() {
    const startPercent = (startTime / videoDuration) * 100;
    const endPercent = (endTime / videoDuration) * 100;

    elements.handleStart.style.left = `${startPercent}%`;
    elements.handleEnd.style.left = `${endPercent}%`;
    elements.rangeSelected.style.left = `${startPercent}%`;
    elements.rangeSelected.style.width = `${endPercent - startPercent}%`;

    elements.startTimeDisplay.textContent = formatTime(startTime);
    elements.endTimeDisplay.textContent = formatTime(endTime);
    elements.durationDisplay.textContent = formatTime(endTime - startTime);
}

function getPositionFromEvent(e, element) {
    const rect = element.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    let percent = (clientX - rect.left) / rect.width;
    percent = Math.max(0, Math.min(1, percent));
    return percent * videoDuration;
}

// ハンドルのドラッグ
elements.handleStart.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isDragging = 'start';
});

elements.handleEnd.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isDragging = 'end';
});

elements.handleStart.addEventListener('touchstart', (e) => {
    isDragging = 'start';
});

elements.handleEnd.addEventListener('touchstart', (e) => {
    isDragging = 'end';
});

document.addEventListener('mousemove', handleDrag);
document.addEventListener('touchmove', handleDrag);

document.addEventListener('mouseup', () => { isDragging = null; });
document.addEventListener('touchend', () => { isDragging = null; });

function handleDrag(e) {
    if (!isDragging) return;

    const time = getPositionFromEvent(e, elements.rangeTrack);

    if (isDragging === 'start') {
        startTime = Math.min(time, endTime - 0.1);
        elements.previewVideo.currentTime = startTime;
    } else {
        endTime = Math.max(time, startTime + 0.1);
        elements.previewVideo.currentTime = endTime;
    }

    updateRangeUI();
}

// トラッククリックでシーク
elements.rangeTrack.addEventListener('click', (e) => {
    if (e.target.classList.contains('range-handle')) return;

    const time = getPositionFromEvent(e, elements.rangeTrack);
    elements.previewVideo.currentTime = time;

    // クリック位置に近い方のハンドルを移動
    const distToStart = Math.abs(time - startTime);
    const distToEnd = Math.abs(time - endTime);

    if (distToStart < distToEnd) {
        startTime = Math.min(time, endTime - 0.1);
    } else {
        endTime = Math.max(time, startTime + 0.1);
    }

    updateRangeUI();
});

// ナビゲーション
elements.btnBackUpload.addEventListener('click', () => {
    showStep('step-upload');
});

elements.btnNextSettings.addEventListener('click', () => {
    showStep('step-settings');
});

elements.btnBackRange.addEventListener('click', () => {
    showStep('step-range');
});

// 設定画面
document.querySelectorAll('input[name="size-mode"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
        elements.customSize.classList.toggle('hidden', e.target.value !== 'custom');
    });
});

let aspectRatio = 1;
elements.outputWidth.addEventListener('focus', () => {
    if (elements.outputWidth.value && elements.outputHeight.value) {
        aspectRatio = elements.outputWidth.value / elements.outputHeight.value;
    }
});

elements.outputWidth.addEventListener('input', () => {
    if (elements.keepAspect.checked && elements.outputWidth.value) {
        elements.outputHeight.value = Math.round(elements.outputWidth.value / aspectRatio);
    }
});

elements.outputHeight.addEventListener('input', () => {
    if (elements.keepAspect.checked && elements.outputHeight.value) {
        elements.outputWidth.value = Math.round(elements.outputHeight.value * aspectRatio);
    }
});

elements.jpegQuality.addEventListener('input', (e) => {
    elements.qualityValue.textContent = e.target.value;
});

// 変換開始
elements.btnStartConvert.addEventListener('click', async () => {
    showStep('step-processing');
    await extractFrames();
});

// フレーム抽出
async function extractFrames() {
    try {
        const frameCount = parseInt(elements.frameCount.value) || 50;
        const quality = (parseInt(elements.jpegQuality.value) || 95) / 100;
        const sizeMode = document.querySelector('input[name="size-mode"]:checked').value;
        const duration = endTime - startTime;

        if (duration <= 0) {
            throw new Error('範囲が無効です');
        }

        let outputWidth = elements.previewVideo.videoWidth;
        let outputHeight = elements.previewVideo.videoHeight;
        if (sizeMode === 'custom') {
            outputWidth = parseInt(elements.outputWidth.value) || outputWidth;
            outputHeight = parseInt(elements.outputHeight.value) || outputHeight;
        }

        const canvas = document.createElement('canvas');
        canvas.width = outputWidth;
        canvas.height = outputHeight;
        const ctx = canvas.getContext('2d');

        const video = document.createElement('video');
        video.src = URL.createObjectURL(videoFile);
        video.muted = true;

        await new Promise((resolve) => {
            video.onloadedmetadata = resolve;
        });

        extractedImages = [];
        const interval = duration / frameCount;

        // タイムスタンプ生成
        const now = new Date();
        const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;

        updateProgress(0, 'フレームを抽出中...');

        for (let i = 0; i < frameCount; i++) {
            const time = startTime + (i * interval);

            await new Promise((resolve) => {
                video.currentTime = time;
                video.onseeked = resolve;
            });

            ctx.drawImage(video, 0, 0, outputWidth, outputHeight);

            const blob = await new Promise((resolve) => {
                canvas.toBlob(resolve, 'image/jpeg', quality);
            });

            const arrayBuffer = await blob.arrayBuffer();
            extractedImages.push({
                name: `frame_${timestamp}_${String(i + 1).padStart(4, '0')}.jpg`,
                data: new Uint8Array(arrayBuffer)
            });

            updateProgress((i + 1) / frameCount * 100, `フレーム ${i + 1}/${frameCount}`);
        }

        URL.revokeObjectURL(video.src);

        showPreview();
        showStep('step-complete');
        elements.outputCount.textContent = extractedImages.length;

    } catch (error) {
        console.error('抽出エラー:', error);
        elements.statusMessage.textContent = `エラー: ${error.message}`;
        elements.statusMessage.style.color = '#c00';
    }
}

function showPreview() {
    elements.previewGrid.innerHTML = '';
    const step = Math.max(1, Math.floor(extractedImages.length / 12));

    for (let i = 0; i < extractedImages.length && elements.previewGrid.children.length < 12; i += step) {
        const img = document.createElement('img');
        const blob = new Blob([extractedImages[i].data], { type: 'image/jpeg' });
        img.src = URL.createObjectURL(blob);
        img.alt = extractedImages[i].name;
        elements.previewGrid.appendChild(img);
    }
}

// ZIPダウンロード
elements.btnDownload.addEventListener('click', async () => {
    elements.btnDownload.disabled = true;
    elements.btnDownload.textContent = 'ZIP作成中...';

    try {
        const zip = new JSZip();
        const folder = zip.folder('frames');

        extractedImages.forEach((img) => {
            folder.file(img.name, img.data);
        });

        const content = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 }
        });

        // 日付と時間でファイル名を生成
        const now = new Date();
        const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;

        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `frames_${timestamp}.zip`;
        link.click();

    } catch (error) {
        console.error('ZIP作成エラー:', error);
        alert('ZIPファイルの作成に失敗しました');
    }

    elements.btnDownload.disabled = false;
    elements.btnDownload.textContent = 'ZIPでダウンロード';
});

// リスタート
elements.btnRestart.addEventListener('click', () => {
    videoFile = null;
    videoDuration = 0;
    startTime = 0;
    endTime = 0;
    extractedImages = [];

    elements.previewVideo.src = '';
    elements.previewGrid.innerHTML = '';
    elements.progressFill.style.width = '0%';
    elements.progressPercent.textContent = '0';
    elements.statusMessage.textContent = '';
    elements.statusMessage.style.color = '';

    showStep('step-upload');
});
