
/* =================================
   ELS MEDIA UPLOAD SYSTEM
================================= */

console.log("ELS Application Loaded Successfully!");


// ELEMENTS

const mediaInput = document.getElementById("mediaInput");

const dropZone = document.getElementById("dropZone");

const mediaTabs = document.querySelectorAll(".media-tab");

const fileInfo = document.getElementById("fileInfo");

const selectedFile = document.getElementById("selectedFile");

const fileName = document.getElementById("fileName");

const fileSize = document.getElementById("fileSize");

const fileIcon = document.getElementById("fileIcon");

const mediaPreview = document.getElementById("mediaPreview");

const removeFile = document.getElementById("removeFile");

const analyzeBtn = document.getElementById("analyzeBtn");

const uploadMessage = document.getElementById("uploadMessage");


// CURRENT STATE

let currentType = "image";

let currentFile = null;

let previewURL = null;


// SUPPORTED FILE TYPES

const mediaFormats = {

    image: {
        extensions: [".jpg", ".jpeg", ".png", ".webp"],
        accept: "image/jpeg,image/png,image/webp",
        maxSize: 10 * 1024 * 1024,
        icon: "🖼️",
        description: "Supported formats: JPG, PNG, WEBP"
    },

    video: {
        extensions: [".mp4", ".mov", ".avi"],
        accept: "video/mp4,video/quicktime,video/x-msvideo",
        maxSize: 100 * 1024 * 1024,
        icon: "🎬",
        description: "Supported formats: MP4, MOV, AVI"
    },

    audio: {
        extensions: [".mp3", ".wav", ".m4a", ".ogg"],
        accept: "audio/mpeg,audio/wav,audio/mp4,audio/ogg",
        maxSize: 25 * 1024 * 1024,
        icon: "🎙️",
        description: "Supported formats: MP3, WAV, M4A, OGG"
    }

};


// FORMAT FILE SIZE

function formatFileSize(bytes) {

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";

}


// CHANGE MEDIA CATEGORY

mediaTabs.forEach(tab => {

    tab.addEventListener("click", () => {

        mediaTabs.forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        currentType = tab.dataset.type;

        mediaInput.accept = mediaFormats[currentType].accept;

        fileInfo.textContent =
            mediaFormats[currentType].description;

        clearSelectedFile();

    });

});


// FILE VALIDATION

function validateFile(file) {

    const settings = mediaFormats[currentType];

    const extension = "." + file.name.split(".").pop().toLowerCase();

    if (!settings.extensions.includes(extension)) {

        return "Invalid file format for " + currentType + ".";

    }

    if (file.size === 0) {

        return "The selected file is empty.";

    }

    if (file.size > settings.maxSize) {

        return "File is too large. Maximum allowed size is " +
            formatFileSize(settings.maxSize) + ".";

    }

    return null;

}


// HANDLE FILE SELECTION

function handleFile(file) {

    if (!file) return;

    const error = validateFile(file);

    if (error) {

        alert(error);

        mediaInput.value = "";

        return;

    }

    clearSelectedFile();

    currentFile = file;

    previewURL = URL.createObjectURL(file);

    selectedFile.style.display = "flex";

    fileName.textContent = file.name;

    fileSize.textContent = formatFileSize(file.size);

    fileIcon.textContent = mediaFormats[currentType].icon;

    analyzeBtn.disabled = false;

    uploadMessage.textContent =
        "File selected successfully. Ready for the next stage.";

    showPreview(file);

}


// SHOW PREVIEW

function showPreview(file) {

    mediaPreview.innerHTML = "";

    mediaPreview.style.display = "block";

    let previewElement;

    if (currentType === "image") {

        previewElement = document.createElement("img");

        previewElement.alt = "Selected image preview";

        previewElement.src = previewURL;

    }

    else if (currentType === "video") {

        previewElement = document.createElement("video");

        previewElement.src = previewURL;

        previewElement.controls = true;

    }

    else {

        previewElement = document.createElement("audio");

        previewElement.src = previewURL;

        previewElement.controls = true;

    }

    mediaPreview.appendChild(previewElement);

}


// FILE INPUT

mediaInput.addEventListener("change", event => {

    const file = event.target.files[0];

    handleFile(file);

});


// DRAG AND DROP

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


// REMOVE FILE

function clearSelectedFile() {

    currentFile = null;

    if (previewURL) {

        URL.revokeObjectURL(previewURL);

        previewURL = null;

    }

    selectedFile.style.display = "none";

    mediaPreview.style.display = "none";

    mediaPreview.innerHTML = "";

    analyzeBtn.disabled = true;

    mediaInput.value = "";

    uploadMessage.textContent =
        "Select a media file to continue.";

}


removeFile.addEventListener("click", clearSelectedFile);


// PREPARE FOR ANALYSIS

analyzeBtn.addEventListener("click", () => {

    if (!currentFile) return;

    uploadMessage.textContent =
        "Upload interface verified. Backend and AI analysis integration is the next development stage.";

    alert(
        "Your file has been selected successfully!\n\n" +
        "Media Type: " + currentType.toUpperCase() +
        "\nFile: " + currentFile.name +
        "\n\nAI analysis will be connected in the backend development phase."
    );

});
