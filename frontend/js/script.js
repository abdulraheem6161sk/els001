
"use strict";

/* =========================================
   ELS - EVIDENCE LOCALIZATION SYSTEM
   Frontend upload and results handler
========================================= */

const API_URL = "https://infinity-tizd.onrender.com/api/upload";

let currentType = "image";
let currentFile = null;
let previewURL = null;

const mediaInput = document.getElementById("mediaInput");
const dropZone = document.getElementById("dropZone");
const analyzeBtn = document.getElementById("analyzeBtn");
const uploadMessage = document.getElementById("uploadMessage");
const mediaPreview = document.getElementById("mediaPreview");
const selectedFile = document.getElementById("selectedFile");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const fileIcon = document.getElementById("fileIcon");
const fileInfo = document.getElementById("fileInfo");
const removeFileBtn = document.getElementById("removeFile");
const resultsContainer = document.getElementById("elsResults");

const mediaSettings = {
    image: {
        accept: ".jpg,.jpeg,.png,.webp",
        mime: ["image/jpeg", "image/png", "image/webp"],
        label: "JPG, JPEG, PNG, WEBP",
        maxSize: 10 * 1024 * 1024,
        icon: "🖼️"
    },
    video: {
        accept: ".mp4,.mov,.avi,.mkv",
        mime: ["video/mp4", "video/quicktime", "video/x-msvideo", "video/x-matroska"],
        label: "MP4, MOV, AVI, MKV",
        maxSize: 100 * 1024 * 1024,
        icon: "🎬"
    },
    audio: {
        accept: ".mp3,.wav,.m4a,.ogg,.flac",
        mime: ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/ogg", "audio/flac"],
        label: "MP3, WAV, M4A, OGG, FLAC",
        maxSize: 25 * 1024 * 1024,
        icon: "🎙️"
    }
};

/* =========================================
   SMALL HELPERS
========================================= */

function setMessage(message, type = "normal") {
    if (!uploadMessage) return;

    uploadMessage.textContent = message;
    uploadMessage.className = "upload-message";

    if (type === "success") {
        uploadMessage.style.color = "#16803c";
    } else if (type === "error") {
        uploadMessage.style.color = "#dc2626";
    } else {
        uploadMessage.style.color = "";
    }
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes)) return "Unknown size";

    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clearPreviewURL() {
    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }
}

function clearResults() {
    if (resultsContainer) {
        resultsContainer.innerHTML = "";
    }
}

function isAllowedFile(file, type) {
    const settings = mediaSettings[type];

    if (!settings) return false;

    const extension = file.name.split(".").pop().toLowerCase();
    const allowedExtensions = settings.accept
        .split(",")
        .map(item => item.trim().replace(".", ""));

    return allowedExtensions.includes(extension);
}

/* =========================================
   MEDIA TYPE SELECTION
========================================= */

function setMediaType(type) {
    if (!mediaSettings[type]) return;

    currentType = type;

    document.querySelectorAll(".media-tab").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.type === type);
    });

    if (mediaInput) {
        mediaInput.accept = mediaSettings[type].accept;
    }

    if (fileInfo) {
        fileInfo.textContent = `Supported formats: ${mediaSettings[type].label}`;
    }

    removeSelectedFile();
    setMessage(`Select a ${type} file to continue.`);
}

document.querySelectorAll(".media-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        setMediaType(tab.dataset.type);
    });
});

/* =========================================
   FILE SELECTION
========================================= */

function selectFile(file) {
    if (!file) return;

    const settings = mediaSettings[currentType];

    if (!isAllowedFile(file, currentType)) {
        setMessage(`Unsupported file. Allowed formats: ${settings.label}`, "error");
        return;
    }

    if (file.size > settings.maxSize) {
        setMessage(
            `File is too large. Maximum allowed size is ${formatBytes(settings.maxSize)}.`,
            "error"
        );
        return;
    }

    currentFile = file;

    clearPreviewURL();
    clearResults();

    if (fileName) fileName.textContent = file.name;
    if (fileSize) fileSize.textContent = formatBytes(file.size);
    if (fileIcon) fileIcon.textContent = settings.icon;

    if (selectedFile) {
        selectedFile.hidden = false;
        selectedFile.style.display = "flex";
    }

    if (analyzeBtn) {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Analyze Media →";
    }

    showPreview(file);
    setMessage("File selected successfully. Click Analyze Media to continue.", "success");
}

function removeSelectedFile() {
    currentFile = null;

    if (mediaInput) {
        mediaInput.value = "";
    }

    clearPreviewURL();
    clearResults();

    if (selectedFile) {
        selectedFile.hidden = true;
        selectedFile.style.display = "none";
    }

    if (mediaPreview) {
        mediaPreview.innerHTML = "";
    }

    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyze Media →";
    }

    setMessage("Select a media file to continue.");
}

if (mediaInput) {
    mediaInput.addEventListener("change", event => {
        selectFile(event.target.files[0]);
    });
}

if (removeFileBtn) {
    removeFileBtn.addEventListener("click", removeSelectedFile);
}

/* =========================================
   MEDIA PREVIEW
========================================= */

function showPreview(file) {
    if (!mediaPreview) return;

    mediaPreview.innerHTML = "";
    previewURL = URL.createObjectURL(file);

    let element;

    if (currentType === "image") {
        element = document.createElement("img");
        element.alt = "Selected image preview";
        element.src = previewURL;
    } else if (currentType === "video") {
        element = document.createElement("video");
        element.src = previewURL;
        element.controls = true;
        element.preload = "metadata";
    } else {
        element = document.createElement("audio");
        element.src = previewURL;
        element.controls = true;
        element.preload = "metadata";
    }

    element.style.maxWidth = "100%";
    element.style.maxHeight = "350px";
    element.style.display = "block";
    element.style.margin = "15px auto";
    element.style.borderRadius = "12px";

    mediaPreview.appendChild(element);
}

/* =========================================
   DRAG AND DROP
========================================= */

if (dropZone) {
    dropZone.addEventListener("dragover", event => {
        event.preventDefault();
        dropZone.classList.add("drag-over");
    });

    dropZone.addEventListener("dragleave", () => {
        dropZone.classList.remove("drag-over");
    });

    dropZone.addEventListener("drop", event => {
        event.preventDefault();
        dropZone.classList.remove("drag-over");

        const file = event.dataTransfer.files[0];

        if (file) {
            selectFile(file);
        }
    });

    dropZone.addEventListener("click", event => {
        if (
            event.target.closest("button") ||
            event.target.closest("label") ||
            event.target.closest("input")
        ) {
            return;
        }

        if (mediaInput) mediaInput.click();
    });
}

/* =========================================
   SAFE RESULT RENDERING
========================================= */

function addResultHeading(parent, text) {
    const heading = document.createElement("h3");
    heading.textContent = text;
    heading.style.margin = "18px 0 8px";
    parent.appendChild(heading);
}

function addResultValue(parent, label, value) {
    const row = document.createElement("div");

    row.style.padding = "9px 12px";
    row.style.margin = "5px 0";
    row.style.background = "#f7f7fb";
    row.style.borderRadius = "8px";
    row.style.overflowWrap = "anywhere";

    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;

    const span = document.createElement("span");

    if (value === null || value === undefined) {
        span.textContent = "Not available";
    } else if (typeof value === "object") {
        span.textContent = JSON.stringify(value);
    } else {
        span.textContent = String(value);
    }

    row.append(strong, span);
    parent.appendChild(row);
}

function renderObject(parent, object, depth = 0) {
    if (!object || typeof object !== "object" || depth > 5) return;

    Object.entries(object).forEach(([key, value]) => {
        if (
            value === null ||
            value === undefined ||
            key.toLowerCase().includes("base64") ||
            key.toLowerCase().includes("image_data")
        ) {
            return;
        }

        const label = key
            .replaceAll("_", " ")
            .replace(/\b\w/g, letter => letter.toUpperCase());

        if (Array.isArray(value)) {
            addResultHeading(parent, label);

            if (value.length === 0) {
                addResultValue(parent, label, "No entries returned");
                return;
            }

            value.forEach((item, index) => {
                const itemBox = document.createElement("div");
                itemBox.style.padding = "10px";
                itemBox.style.margin = "8px 0";
                itemBox.style.border = "1px solid #e5e7eb";
                itemBox.style.borderRadius = "8px";

                addResultHeading(itemBox, `Entry ${index + 1}`);

                if (item && typeof item === "object") {
                    renderObject(itemBox, item, depth + 1);
                } else {
                    addResultValue(itemBox, "Value", item);
                }

                parent.appendChild(itemBox);
            });

        } else if (typeof value === "object") {
            const nested = document.createElement("div");
            nested.style.margin = "10px 0";
            nested.style.padding = "10px";
            nested.style.borderLeft = "3px solid #6941c6";

            addResultHeading(nested, label);
            renderObject(nested, value, depth + 1);
            parent.appendChild(nested);

        } else {
            addResultValue(parent, label, value);
        }
    });
}

function getScore(processing) {
    const ai = processing?.ai_detection || {};

    let score;

    if (currentType === "audio") {
        score = Number(ai.ai_generated_score);
    } else {
        score = Number(ai.score_percentage);

        if (!Number.isFinite(score)) {
            score = Number(ai.ai_generated_score);
        }

        if (Number.isFinite(score) && score >= 0 && score <= 1) {
            score *= 100;
        }
    }

    return Number.isFinite(score) ? score : null;
}

function displayProcessingResults(result) {
    if (!resultsContainer) return;

    resultsContainer.innerHTML = "";

    const card = document.createElement("section");

    card.style.marginTop = "25px";
    card.style.padding = "20px";
    card.style.background = "#ffffff";
    card.style.border = "1px solid #e5e7eb";
    card.style.borderRadius = "14px";
    card.style.boxShadow = "0 4px 16px rgba(0,0,0,0.05)";

    const title = document.createElement("h2");
    title.textContent = "ELS Analysis Report";
    card.appendChild(title);

    const status = result.analysis_status ||
        result.status ||
        "Response received";

    addResultValue(card, "Analysis Status", status);
    addResultValue(card, "Media Type", result.media_type || currentType);
    addResultValue(card, "File Name", result.filename || currentFile?.name || "Unknown");

    const processing = result.processing || {};

    const score = getScore(processing);

    addResultHeading(card, "Detection Summary");

    if (score !== null) {
        addResultValue(card, "AI-generated score", `${score.toFixed(2)}%`);
    } else {
        addResultValue(card, "AI-generated score", "Not returned by detector");
    }

    if (processing.message) {
        addResultValue(card, "Processing Message", processing.message);
    }

    if (processing.detection_status) {
        addResultValue(card, "Detection Status", processing.detection_status);
    }

    if (processing.localization_status) {
        addResultValue(card, "Localization Status", processing.localization_status);
    }

    if (processing.evidence_localization) {
        addResultHeading(card, "Evidence Localization");
        renderObject(card, processing.evidence_localization);
    }

    if (processing.evidence_report) {
        addResultHeading(card, "Evidence Report");
        renderObject(card, processing.evidence_report);
    }

    if (processing.ai_detection) {
        addResultHeading(card, "AI Detection Details");
        renderObject(card, processing.ai_detection);
    }

    if (processing.audio_intervals) {
        addResultHeading(card, "Audio Evidence Intervals");
        renderObject(card, processing.audio_intervals);
    }

    if (processing.frame_analysis) {
        addResultHeading(card, "Video Frame Analysis");
        renderObject(card, processing.frame_analysis);
    }

    if (processing.image_information) {
        addResultHeading(card, "Image Information");
        renderObject(card, processing.image_information);
    }

    if (processing.specialized_evidence) {
        addResultHeading(card, "Specialized Evidence");
        renderObject(card, processing.specialized_evidence);
    }

    if (processing.region_fusion) {
        addResultHeading(card, "Evidence Fusion");
        renderObject(card, processing.region_fusion);
    }

    // Show a selected video frame if the backend returns base64 image data.
    if (processing.selected_frame_image) {
        addResultHeading(card, "Selected Video Frame");

        const image = document.createElement("img");
        image.alt = "Selected video frame";
        image.style.maxWidth = "100%";
        image.style.borderRadius = "10px";

        const frameData = processing.selected_frame_image;

        image.src = frameData.startsWith("data:")
            ? frameData
            : `data:image/jpeg;base64,${frameData}`;

        card.appendChild(image);
    }

    // Keep the complete backend response available for debugging.
    const details = document.createElement("details");
    details.style.marginTop = "20px";

    const summary = document.createElement("summary");
    summary.textContent = "View Complete Backend Response";
    summary.style.cursor = "pointer";

    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(result, null, 2);
    pre.style.whiteSpace = "pre-wrap";
    pre.style.overflowWrap = "anywhere";
    pre.style.padding = "12px";
    pre.style.background = "#f3f4f6";
    pre.style.borderRadius = "8px";
    pre.style.fontSize = "12px";
    pre.style.maxHeight = "450px";
    pre.style.overflow = "auto";

    details.append(summary, pre);
    card.appendChild(details);

    resultsContainer.appendChild(card);

    resultsContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   UPLOAD AND ANALYSIS
========================================= */

async function analyzeMedia() {
    if (!currentFile) {
        setMessage("Please select a file first.", "error");
        return;
    }

    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing...";
    }

    clearResults();
    setMessage("Uploading media to ELS server. Please wait...");

    const formData = new FormData();

    // These names must match the Flask upload route.
    formData.append("file", currentFile);
    formData.append("media_type", currentType);

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            body: formData
        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Server returned a non-JSON response (HTTP ${response.status}).`
            );
        }

        if (!response.ok) {
            throw new Error(
                result.error ||
                result.message ||
                `Server error: HTTP ${response.status}`
            );
        }

        displayProcessingResults(result);

        setMessage(
            "Server response received. Check the analysis report below.",
            "success"
        );

    } catch (error) {
        console.error("ELS upload error:", error);

        setMessage(
            `Analysis failed: ${error.message}. Check your internet connection and backend status.`,
            "error"
        );

    } finally {
        if (analyzeBtn) {
            analyzeBtn.disabled = !currentFile;
            analyzeBtn.textContent = "Analyze Media →";
        }
    }
}

if (analyzeBtn) {
    analyzeBtn.addEventListener("click", analyzeMedia);
}

/* =========================================
   PAGE INITIALIZATION
========================================= */

if (mediaInput) {
    mediaInput.accept = mediaSettings.image.accept;
}

if (selectedFile) {
    selectedFile.hidden = true;
    selectedFile.style.display = "none";
}

console.log("ELS frontend initialized successfully.");
