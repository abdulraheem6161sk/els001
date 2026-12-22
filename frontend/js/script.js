
const API_URL = "https://infinity-tizd.onrender.com/api/upload";

let currentType = null;
let currentFile = null;
let previewURL = null;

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

const limits = {
    image: 10 * 1024 * 1024,
    video: 100 * 1024 * 1024,
    audio: 25 * 1024 * 1024
};

function showMessage(message, isError = false) {
    uploadMessage.textContent = message;
    uploadMessage.style.color = isError ? "red" : "green";
}

function getMediaType(file) {
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (file.type.startsWith("audio/")) return "audio";
    return null;
}

function selectFile(file) {
    if (!file) return;

    const type = getMediaType(file);

    if (!type) {
        showMessage("Please select a valid image, video or audio file.", true);
        return;
    }

    if (file.size > limits[type]) {
        showMessage("File size exceeds the allowed limit.", true);
        return;
    }

    currentFile = file;
    currentType = type;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);

    fileName.textContent = file.name;
    fileSize.textContent = (file.size / (1024 * 1024)).toFixed(2) + " MB";
    fileIcon.textContent = type.toUpperCase();

    fileInfo.style.display = "block";
    selectedFile.style.display = "block";

    mediaPreview.innerHTML = "";

    let preview;

    if (type === "image") {
        preview = document.createElement("img");
        preview.src = previewURL;
        preview.alt = "Selected image preview";
    } else if (type === "video") {
        preview = document.createElement("video");
        preview.controls = true;
        preview.src = previewURL;
    } else {
        preview = document.createElement("audio");
        preview.controls = true;
        preview.src = previewURL;
    }

    preview.style.maxWidth = "100%";
    preview.style.maxHeight = "350px";
    mediaPreview.appendChild(preview);

    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Media";

    showMessage("File selected successfully. Click Analyze Media.");
}

mediaInput.addEventListener("change", function () {
    selectFile(this.files[0]);
});

if (dropZone) {
    dropZone.addEventListener("click", function (event) {
        if (event.target !== mediaInput) {
            mediaInput.click();
        }
    });

    dropZone.addEventListener("dragover", function (event) {
        event.preventDefault();
    });

    dropZone.addEventListener("drop", function (event) {
        event.preventDefault();
        selectFile(event.dataTransfer.files[0]);
    });
}

if (removeFile) {
    removeFile.addEventListener("click", function () {
        currentFile = null;
        currentType = null;

        if (previewURL) {
            URL.revokeObjectURL(previewURL);
            previewURL = null;
        }

        mediaInput.value = "";
        mediaPreview.innerHTML = "";
        fileInfo.style.display = "none";
        selectedFile.style.display = "none";
        analyzeBtn.disabled = true;

        showMessage("Select a media file to continue.");
    });
}

analyzeBtn.addEventListener("click", async function () {

    if (!currentFile) {
        showMessage("Select a media file to continue.", true);
        return;
    }

    const formData = new FormData();
    formData.append("file", currentFile);

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";
    showMessage("Uploading media and running analysis. Please wait...");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Upload or analysis failed.");
        }

        displayProcessingResults(result);

        analyzeBtn.textContent = "Analysis Completed";
        showMessage("Analysis completed successfully.");

    } catch (error) {
        console.error("ELS upload error:", error);
        showMessage("Error: " + error.message, true);

        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Try Again";
    }
});

function displayProcessingResults(result) {

    const oldResults = document.getElementById("elsResults");
    if (oldResults) oldResults.remove();

    const container = document.createElement("section");
    container.id = "elsResults";

    const heading = document.createElement("h2");
    heading.textContent = "ELS Analysis Report";
    container.appendChild(heading);

    const processing = result.processing;

    if (!processing) {
        const message = document.createElement("p");
        message.textContent = result.message || "No processing results returned.";
        container.appendChild(message);
    } else {
        const ai = processing.ai_detection || {};
        const localization = processing.evidence_localization || {};

        const score = document.createElement("h3");
        score.textContent = "AI-generated likelihood: " +
            (ai.score_percentage ?? "Unavailable") + "%";
        container.appendChild(score);

        const interpretation = document.createElement("p");
        interpretation.textContent = ai.interpretation || "No interpretation available.";
        container.appendChild(interpretation);

        const evidenceHeading = document.createElement("h3");
        evidenceHeading.textContent = "Visual Evidence Localization";
        container.appendChild(evidenceHeading);

        const regions = localization.regions;

        if (currentType === "image" &&
            Array.isArray(regions) &&
            regions.length > 0 &&
            previewURL) {

            const description = document.createElement("p");
            description.textContent =
                "Colored regions show how strongly masking each region influenced the model's output.";
            container.appendChild(description);

            const canvas = document.createElement("canvas");
            canvas.style.width = "100%";
            canvas.style.maxWidth = "700px";
            canvas.style.height = "auto";
            container.appendChild(canvas);

            const legend = document.createElement("p");
            legend.textContent =
                "Green: lower influence | Yellow: medium influence | Red: higher influence.";
            container.appendChild(legend);

            const image = new Image();

            image.onload = function () {
                const scale = Math.min(
                    1,
                    1200 / Math.max(image.naturalWidth, image.naturalHeight)
                );

                canvas.width = Math.round(image.naturalWidth * scale);
                canvas.height = Math.round(image.naturalHeight * scale);

                const ctx = canvas.getContext("2d");
                ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

                regions.forEach(region => {
                    const x1 = Number(region.x1) * scale;
                    const y1 = Number(region.y1) * scale;
                    const x2 = Number(region.x2) * scale;
                    const y2 = Number(region.y2) * scale;

                    const influence = Math.max(
                        0,
                        Math.min(100, Number(region.normalized_influence) || 0)
                    );

                    const hue = 120 - influence * 1.2;

                    ctx.fillStyle = `hsla(${hue}, 90%, 50%, 0.42)`;
                    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

                    ctx.fillStyle = "#ffffff";
                    ctx.font = "bold 14px Arial";
                    ctx.shadowColor = "#000000";
                    ctx.shadowBlur = 4;
                    ctx.fillText(
                        `${region.region} ${influence.toFixed(1)}%`,
                        x1 + 5,
                        y1 + 20
                    );
                    ctx.shadowBlur = 0;
                });
            };

            image.onerror = function () {
                const error = document.createElement("p");
                error.textContent = "Could not display the evidence heatmap.";
                container.appendChild(error);
            };

            image.src = previewURL;

        } else {
            const unavailable = document.createElement("p");
            unavailable.textContent =
                "Evidence localization is not available for this result.";
            container.appendChild(unavailable);
        }

        const warning = document.createElement("p");
        warning.textContent =
            ai.warning ||
            "Model estimates are not definitive proof of manipulation or authenticity.";
        container.appendChild(warning);

        const detailsHeading = document.createElement("h3");
        detailsHeading.textContent = "Detailed Processing Results";
        container.appendChild(detailsHeading);

        const details = document.createElement("pre");
        details.style.whiteSpace = "pre-wrap";
        details.style.overflowWrap = "anywhere";
        details.textContent = JSON.stringify(processing, null, 2);
        container.appendChild(details);
    }

    uploadMessage.insertAdjacentElement("afterend", container);
}

if (analyzeBtn) {
    analyzeBtn.disabled = true;
}

showMessage("Select a media file to continue.");
