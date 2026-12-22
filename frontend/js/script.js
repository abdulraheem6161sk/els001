
// ELS - Evidence Localization System
// Frontend to Flask Backend Integration

const API_URL = "https://infinity-tizd.onrender.com/api/upload";

const dropZone = document.getElementById("dropZone");
const mediaInput = document.getElementById("mediaInput");
const fileInfo = document.getElementById("fileInfo");
const selectedFile = document.getElementById("selectedFile");
const fileIcon = document.getElementById("fileIcon");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const removeFile = document.getElementById("removeFile");
const mediaPreview = document.getElementById("mediaPreview");
const analyzeBtn = document.getElementById("analyzeBtn");
const uploadMessage = document.getElementById("uploadMessage");

let currentType = "image";
let currentFile = null;
let previewURL = null;

const mediaFormats = {
    image: {
        extensions: ["jpg", "jpeg", "png", "webp"],
        maxSize: 10 * 1024 * 1024,
        accept: ".jpg,.jpeg,.png,.webp"
    },
    video: {
        extensions: ["mp4", "mov", "avi"],
        maxSize: 100 * 1024 * 1024,
        accept: ".mp4,.mov,.avi"
    },
    audio: {
        extensions: ["mp3", "wav", "m4a", "ogg"],
        maxSize: 25 * 1024 * 1024,
        accept: ".mp3,.wav,.m4a,.ogg"
    }
};

// Display file size
function formatFileSize(bytes) {
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

// Display upload messages
function showMessage(message, type = "info") {
    uploadMessage.textContent = message;
    uploadMessage.dataset.status = type;
}
// Display backend processing results
function displayProcessingResults(result) {

    // Remove previous results
    const oldResults = document.getElementById("elsResults");

    if (oldResults) {
        oldResults.remove();
    }

    const resultsContainer = document.createElement("section");
    resultsContainer.id = "elsResults";

    resultsContainer.style.marginTop = "25px";
    resultsContainer.style.padding = "20px";
    resultsContainer.style.border = "1px solid #ddd";
    resultsContainer.style.borderRadius = "12px";
    resultsContainer.style.background = "#ffffff";

    const heading = document.createElement("h2");
    heading.textContent = "ELS Analysis Report";
    resultsContainer.appendChild(heading);

    const status = document.createElement("p");
    status.textContent = "Preprocessing: " +
        (result.analysis_status || "Completed");
    resultsContainer.appendChild(status);

    const detection = document.createElement("p");
    detection.textContent = "Deepfake Detection: " +
        (result.detection_status || "Not implemented yet");
    resultsContainer.appendChild(detection);

    const processing = result.processing;

    if (processing) {
        const processingHeading = document.createElement("h3");
        processingHeading.textContent = "Processing Results";
        resultsContainer.appendChild(processingHeading);

        // Display nested objects and arrays safely
        function addDetails(parent, data) {

            if (Array.isArray(data)) {
                const list = document.createElement("ul");

                data.forEach(item => {
                    const listItem = document.createElement("li");

                    if (typeof item === "object" && item !== null) {
                        addDetails(listItem, item);
                    } else {
                        listItem.textContent = String(item);
                    }

                    list.appendChild(listItem);
                });

                parent.appendChild(list);
                return;
            }

            if (typeof data === "object" && data !== null) {
                const list = document.createElement("ul");

                Object.entries(data).forEach(([key, value]) => {
                    const item = document.createElement("li");

                    const label = document.createElement("strong");

                    label.textContent = key
                        .replaceAll("_", " ")
                        .replace(/\b\w/g, letter => letter.toUpperCase())
                        + ": ";

                    item.appendChild(label);

                    if (typeof value === "object" && value !== null) {
                        addDetails(item, value);
                    } else {
                        item.appendChild(
                            document.createTextNode(String(value))
                        );
                    }

                    list.appendChild(item);
                });

                parent.appendChild(list);
            }
        }

        addDetails(resultsContainer, processing);
    }

    uploadMessage.insertAdjacentElement(
        "afterend",
        resultsContainer
    );
}

// Clear previous preview
function clearPreview() {
    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    mediaPreview.innerHTML = "";
    mediaPreview.style.display = "none";
}

// Reset selected file
function resetFile() {
    const oldResults = document.getElementById("elsResults");

if (oldResults) {
    oldResults.remove();
}
    currentFile = null;
    mediaInput.value = "";

    selectedFile.style.display = "none";
    analyzeBtn.disabled = true;

    clearPreview();

    showMessage("Select a media file to continue.");
}

// Select media category
document.querySelectorAll(".media-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".media-tab").forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        currentType = tab.dataset.type;

        mediaInput.accept = mediaFormats[currentType].accept;

        resetFile();
    });
});

// Validate and display selected file
function handleFile(file) {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();
    const settings = mediaFormats[currentType];

    if (!settings.extensions.includes(extension)) {
        showMessage(
            "Invalid file format for " + currentType + ".",
            "error"
        );
        return;
    }

    if (file.size === 0) {
        showMessage("The selected file is empty.", "error");
        return;
    }

    if (file.size > settings.maxSize) {
        showMessage(
            "File exceeds the allowed size limit.",
            "error"
        );
        return;
    }

    clearPreview();

    currentFile = file;

    selectedFile.style.display = "flex";
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);

    const icons = {
        image: "🖼️",
        video: "🎬",
        audio: "🎵"
    };

    fileIcon.textContent = icons[currentType];

    previewURL = URL.createObjectURL(file);

    let previewElement;

    if (currentType === "image") {
        previewElement = document.createElement("img");
        previewElement.alt = "Selected image preview";
    } else if (currentType === "video") {
        previewElement = document.createElement("video");
        previewElement.controls = true;
    } else {
        previewElement = document.createElement("audio");
        previewElement.controls = true;
    }

    previewElement.src = previewURL;
    mediaPreview.appendChild(previewElement);
    mediaPreview.style.display = "block";

    analyzeBtn.disabled = false;

    showMessage("File ready to upload.");
}

// Browse and select file
mediaInput.addEventListener("change", event => {
    handleFile(event.target.files[0]);
});

// Open file picker from upload area
dropZone.addEventListener("click", event => {
    if (event.target.closest("#removeFile")) return;
    if (event.target.closest("#mediaInput")) return;

    mediaInput.click();
});

// Drag and drop support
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

    handleFile(file);
});

// Remove selected file
removeFile.addEventListener("click", event => {
    event.stopPropagation();
    resetFile();
});

// Upload file to Flask backend
analyzeBtn.addEventListener("click", async () => {

    if (!currentFile) {
        showMessage("Please select a file first.", "error");
        return;
    }

    const formData = new FormData();

    // Flask expects the field name "file"
    formData.append("file", currentFile);

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Uploading...";

    showMessage("Uploading your media to ELS backend...");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Upload failed.");
        }

        showMessage(
    "Media uploaded and preprocessing completed successfully!",
    "success"
);

console.log("ELS Upload Response:", result);

// Display actual backend results
displayProcessingResults(result);

analyzeBtn.textContent = "Analysis Completed";

    } catch (error) {

        console.error("ELS Upload Error:", error);

        showMessage(
            "Upload error: " + error.message,
            "error"
        );

        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Upload & Analyze";
    }
});

// Initial setup
mediaInput.accept = mediaFormats.image.accept;
selectedFile.style.display = "none";
mediaPreview.style.display = "none";

console.log("ELS frontend connected to Flask backend.");
