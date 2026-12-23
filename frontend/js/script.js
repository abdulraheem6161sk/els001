
const API_URL = "https://infinity-tizd.onrender.com/api/upload";

let currentType = null;
let currentFile = null;
let previewURL = null;
let selectedMediaType = "image";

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

const mediaTabs = document.querySelectorAll(".media-tab");

const mediaAcceptTypes = {
    image: ".jpg,.jpeg,.png,.webp",
    video: ".mp4,.mov,.avi",
    audio: ".mp3,.wav,.m4a,.ogg,.mpeg,.mpga"
};

const limits = {
    image: 10 * 1024 * 1024,
    video: 100 * 1024 * 1024,
    audio: 25 * 1024 * 1024
};

// --------------------------------------------------
// 1. COMMON FUNCTIONS
// --------------------------------------------------

function showMessage(message, isError = false) {
    if (!uploadMessage) return;

    uploadMessage.textContent = message;
    uploadMessage.style.color = isError ? "red" : "green";
}

function getMediaType(file) {
    const mimeType = (file.type || "").toLowerCase();
    const extension = file.name.split(".").pop().toLowerCase();

    const imageExtensions = ["jpg", "jpeg", "png", "webp"];
    const videoExtensions = ["mp4", "mov", "avi"];
    const audioExtensions = ["mp3", "wav", "m4a", "ogg", "mpeg", "mpga"];

    if (audioExtensions.includes(extension)) return "audio";
    if (imageExtensions.includes(extension)) return "image";
    if (videoExtensions.includes(extension)) return "video";

    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";

    return null;
}

function clearSelectedFile() {
    currentFile = null;
    currentType = null;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    mediaInput.value = "";

    if (mediaPreview) {
        mediaPreview.innerHTML = "";
        mediaPreview.style.display = "none";
    }

    if (fileInfo) fileInfo.style.display = "none";
    if (selectedFile) selectedFile.style.display = "none";

    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Prepare for Analysis";
    }
}

// --------------------------------------------------
// 2. MEDIA TYPE TABS
// --------------------------------------------------

mediaTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        selectedMediaType = tab.dataset.type;

        mediaTabs.forEach(item => item.classList.remove("active"));
        tab.classList.add("active");

        mediaInput.accept = mediaAcceptTypes[selectedMediaType];

        clearSelectedFile();
        showMessage(`Select a ${selectedMediaType} file to continue.`);
    });
});

mediaInput.accept = mediaAcceptTypes.image;

// --------------------------------------------------
// 3. FILE SELECTION AND PREVIEW
// --------------------------------------------------

function selectFile(file) {
    if (!file) return;

    const type = getMediaType(file);

    if (!type || type !== selectedMediaType) {
        showMessage(`Please select a valid ${selectedMediaType} file.`, true);
        mediaInput.value = "";
        return;
    }

    if (file.size > limits[type]) {
        showMessage("File size exceeds the allowed limit.", true);
        mediaInput.value = "";
        return;
    }

    currentFile = file;
    currentType = type;

    if (previewURL) URL.revokeObjectURL(previewURL);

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
    mediaPreview.style.display = "block";

    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Media";

    showMessage(`${type.toUpperCase()} file selected successfully. Click Analyze Media.`);
}

mediaInput.addEventListener("change", function () {
    selectFile(this.files[0]);
});

if (dropZone) {
    dropZone.addEventListener("click", function (event) {
        if (
            event.target !== mediaInput &&
            !event.target.closest(".browse-btn")
        ) {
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
        clearSelectedFile();
        showMessage("Select a media file to continue.");
    });
}

// --------------------------------------------------
// 4. EVIDENCE OVERLAY VISUALIZATION
// --------------------------------------------------

function drawEvidenceOverlay(
    imageSource,
    regions,
    parent,
    coordinateWidth = null,
    coordinateHeight = null
) {
    if (!imageSource || !regions.length) {
        addText("p", "Evidence visualization is unavailable.", parent);
        return;
    }

    const canvas = document.createElement("canvas");

    canvas.style.width = "100%";
    canvas.style.maxWidth = "700px";
    canvas.style.height = "auto";
    canvas.style.display = "block";
    canvas.style.margin = "15px 0";

    parent.appendChild(canvas);

    const image = new Image();

    image.onload = function () {
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;

        const ctx = canvas.getContext("2d");

        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

        const scaleX = coordinateWidth
            ? canvas.width / coordinateWidth
            : 1;

        const scaleY = coordinateHeight
            ? canvas.height / coordinateHeight
            : 1;

        regions.forEach(region => {
            const x1 = Number(region.x1) * scaleX;
            const y1 = Number(region.y1) * scaleY;
            const x2 = Number(region.x2) * scaleX;
            const y2 = Number(region.y2) * scaleY;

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
            ctx.font = "bold 16px Arial";
            ctx.shadowColor = "#000000";
            ctx.shadowBlur = 4;

            ctx.fillText(
                `${region.region}: ${influence.toFixed(1)}`,
                x1 + 8,
                y1 + 22
            );

            ctx.shadowBlur = 0;
        });
    };

    image.onerror = function () {
        addText("p", "Unable to display the evidence visualization.", parent);
    };

    image.src = imageSource;
}

// --------------------------------------------------
// 5. HELPER FUNCTION
// --------------------------------------------------

function addText(tag, text, parent) {
    if (!parent) {
        console.error("ELS UI ERROR: Missing parent container for:", text);
        return null;
    }

    const element = document.createElement(tag);
    element.textContent = text;
    parent.appendChild(element);

    return element;
}

// --------------------------------------------------
// 6. DISPLAY PROCESSING RESULTS
// --------------------------------------------------

function displayProcessingResults(result) {
    const oldResults = document.getElementById("elsResults");
    if (oldResults) oldResults.remove();

    const container = document.createElement("section");
    container.id = "elsResults";

    const processing = result.processing;
    
// AUDIO-SPECIFIC RESULTS
if (currentType === "audio") {

    addText("h2", "ELS Audio Analysis Report", container);

    const ai = processing?.ai_detection || {};
    const info = processing?.audio_information || {};

    const intervals = Array.isArray(processing?.audio_intervals)
        ? processing.audio_intervals
        : [];

    // 1. AI DETECTION
    addText("h3", "1. AI Detection Result", container);

    const score = Number(ai.ai_generated_score);

    addText(
        "h2",
        Number.isFinite(score)
            ? `AI-generated likelihood: ${score.toFixed(2)}%`
            : "AI-generated likelihood: Unavailable",
        container
    );

    addText(
        "p",
        ai.interpretation || "No interpretation available.",
        container
    );

    addText(
        "p",
        `Prediction: ${ai.prediction || "Unavailable"}`,
        container
    );

    // 2. EVIDENCE LOCALIZATION
    addText("h3", "2. Evidence Localization", container);

    addText(
        "p",
        "Audio is analyzed in separate four-second windows.",
        container
    );

    // 3. STRONGEST EVIDENCE
    addText("h3", "3. Strongest Evidence Segment", container);

    if (intervals.length > 0) {

        const strongest = intervals.reduce((best, current) =>
            Number(current.fake_probability || 0) >
            Number(best.fake_probability || 0)
                ? current
                : best
        );

        addText(
            "p",
            `Segment: ${strongest.start_seconds}s - ${strongest.end_seconds}s`,
            container
        );

        addText(
            "p",
            `AI-generated score: ${strongest.fake_probability}%`,
            container
        );

    } else {
        addText("p", "No audio intervals available.", container);
    }

    // 4. REGION-WISE BREAKDOWN
    addText("h3", "4. Audio Segment Breakdown", container);

    intervals.forEach((interval, index) => {

        const item = document.createElement("div");

        item.style.padding = "12px";
        item.style.margin = "10px 0";
        item.style.border = "1px solid #ccc";
        item.style.borderRadius = "8px";

        addText("h4", `Audio Segment ${index + 1}`, item);

        addText(
            "p",
            `Time: ${interval.start_seconds}s - ${interval.end_seconds}s`,
            item
        );

        addText(
            "p",
            `AI-generated score: ${interval.fake_probability}%`,
            item
        );

        addText(
            "p",
            `Real audio score: ${interval.real_probability}%`,
            item
        );

        addText(
            "p",
            `Model assessment: ${interval.model_prediction || "Unavailable"}`,
            item
        );

        container.appendChild(item);
    });

    // 5. AUDIO INFORMATION
    addText("h3", "5. Audio Information", container);

    addText("p", `Duration: ${info.duration_seconds ?? "N/A"} seconds`, container);
    addText("p", `Sample rate: ${info.sample_rate ?? "N/A"} Hz`, container);
    addText("p", `Channels: ${info.channels ?? "N/A"}`, container);

    // 6. INTERPRETATION
    addText("h3", "6. Important Interpretation", container);

    addText(
        "p",
        ai.warning || "Model predictions are estimates, not proof of authenticity.",
        container
    );

    if (uploadMessage) {
        uploadMessage.insertAdjacentElement("afterend", container);
    }

    return;
}

    
    // AUDIO ANALYSIS RESULTS
    if (currentType === "audio") {

        addText("h2", "ELS Audio Analysis Report", container);

        if (!processing) {
            addText("p", "Audio analysis results are unavailable.", container);
        } else {
            const ai = processing.ai_detection || {};
            const info = processing.audio_information || {};
            const intervals = Array.isArray(processing.audio_intervals)
                ? processing.audio_intervals
                : [];

            addText("h3", "1. AI Audio Detection", container);

            addText(
                "h2",
                `Prediction: ${ai.prediction || "Unavailable"}`,
                container
            );

            addText(
                "h3",
                `AI-generated score: ${
                    ai.ai_generated_score ?? "Unavailable"
                }%`,
                container
            );

            addText(
                "p",
                `Real audio score: ${ai.real_audio_score ?? "Unavailable"}%`,
                container
            );

            addText(
                "p",
                ai.interpretation || "No interpretation available.",
                container
            );

            addText("h3", "2. Audio Information", container);

            addText(
                "p",
                `Duration: ${info.duration_seconds ?? "N/A"} seconds`,
                container
            );

            addText(
                "p",
                `Sample rate: ${info.sample_rate ?? "N/A"} Hz`,
                container
            );

            addText(
                "p",
                `Channels: ${info.channels ?? "N/A"}`,
                container
            );

            addText("h3", "3. Audio Evidence Localization", container);

            if (intervals.length) {
                intervals.forEach((interval, index) => {

                    const item = document.createElement("div");
                    item.style.padding = "12px";
                    item.style.margin = "10px 0";
                    item.style.border = "1px solid #ccc";
                    item.style.borderRadius = "8px";

                    addText(
                        "h4",
                        `Audio Segment ${index + 1}`,
                        item
                    );

                    addText(
                        "p",
                        `Time: ${interval.start_seconds}s - ${interval.end_seconds}s`,
                        item
                    );

                    addText(
                        "p",
                        `AI-generated score: ${interval.fake_probability}%`,
                        item
                    );

                    addText(
                        "p",
                        `Model assessment: ${interval.model_prediction}`,
                        item
                    );

                    container.appendChild(item);
                });
            } else {
                addText("p", "No audio intervals available.", container);
            }

            addText("h3", "4. Important Interpretation", container);

            addText(
                "p",
                ai.warning ||
                "Model predictions are estimates, not proof of authenticity.",
                container
            );
        }

        if (uploadMessage) {
            uploadMessage.insertAdjacentElement("afterend", container);
        }

        return;
    }


    addText("h2", "ELS Analysis Report", container);

    if (!processing) {
        addText(
            "p",
            result.message || "Analysis results are unavailable.",
            container
        );
    } else {
        const ai = processing.ai_detection || {};
        const localization = processing.evidence_localization || {};

        const regions = Array.isArray(localization.regions)
            ? localization.regions
            : [];

        // 1. AI DETECTION

        addText("h3", "1. AI Detection Result", container);

        const score = Number(ai.score_percentage);

        addText(
            "h2",
            Number.isFinite(score)
                ? `AI-generated likelihood: ${score.toFixed(2)}%`
                : "AI-generated likelihood: Unavailable",
            container
        );

        addText(
            "p",
            ai.interpretation || "No interpretation available.",
            container
        );

        // 2. EVIDENCE LOCALIZATION

        addText("h3", "2. Evidence Localization", container);

        if (currentType === "image" && previewURL && regions.length) {
            drawEvidenceOverlay(previewURL, regions, container);

        } else if (currentType === "video") {
            addText(
                "p",
                "The system analyzed selected video frames using the image detection model.",
                container
            );

            const frames = Array.isArray(processing.frame_analysis)
                ? processing.frame_analysis
                : [];

            const highest = processing.highest_scoring_frame || {};

            if (highest.timestamp_seconds !== undefined) {
                addText(
                    "p",
                    `Highest-scoring frame: ${highest.frame_number} at ${highest.timestamp_seconds}s`,
                    container
                );
            }

            if (frames.length) {
                addText("h4", "Sampled Frame Results", container);

                frames.forEach(frame => {
                    if (frame.analysis_status !== "success") return;

                    addText(
                        "p",
                        `Frame ${frame.frame_number} | ${frame.timestamp_seconds}s | ${frame.score_percentage}%`,
                        container
                    );
                });
            }

            const selectedFrameImage = processing.selected_frame_image;

            if (selectedFrameImage && regions.length) {
                addText("h4", "Selected Frame Evidence Overlay", container);

                const videoInfo = processing.video_information || {};

                drawEvidenceOverlay(
                    selectedFrameImage,
                    regions,
                    container,
                    Number(videoInfo.width) || null,
                    Number(videoInfo.height) || null
                );
            } else {
                addText(
                    "p",
                    "Selected frame visualization is unavailable.",
                    container
                );
            }

        } else {
            addText(
                "p",
                "Evidence visualization is unavailable for this media.",
                container
            );
        }

        // 3. STRONGEST EVIDENCE REGION

        addText("h3", "3. Strongest Evidence Region", container);

        const validRegions = regions.filter(region =>
            Number.isFinite(Number(region.normalized_influence))
        );

        let strongestRegion = null;

        if (validRegions.length) {
            strongestRegion = validRegions.reduce((best, region) =>
                Number(region.normalized_influence) >
                Number(best.normalized_influence)
                    ? region
                    : best
            );

            addText(
                "h2",
                `Most influential region: ${strongestRegion.region}`,
                container
            );

            addText(
                "p",
                `Relative influence: ${Number(strongestRegion.normalized_influence).toFixed(2)} / 100`,
                container
            );
        } else {
            addText(
                "p",
                "No regional influence measurements are available.",
                container
            );
        }

        // 4. REGION-WISE BREAKDOWN

        addText("h3", "4. Region-wise Evidence Breakdown", container);

        if (validRegions.length) {
            const table = document.createElement("table");
            table.style.width = "100%";
            table.style.borderCollapse = "collapse";

            const header = document.createElement("tr");

            ["Region", "Influence Score"].forEach(label => {
                const th = document.createElement("th");
                th.textContent = label;
                th.style.padding = "10px";
                th.style.border = "1px solid #ccc";
                header.appendChild(th);
            });

            table.appendChild(header);

            validRegions.forEach(region => {
                const row = document.createElement("tr");

                const values = [
                    region.region || "Unknown",
                    `${Number(region.normalized_influence).toFixed(2)} / 100`
                ];

                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    cell.style.padding = "10px";
                    cell.style.border = "1px solid #ccc";

                    if (region === strongestRegion) {
                        cell.style.fontWeight = "bold";
                    }

                    row.appendChild(cell);
                });

                table.appendChild(row);
            });

            container.appendChild(table);
        }

        // 5. ANALYSIS METHOD

        addText("h3", "5. Analysis Method", container);

        addText(
            "p",
            `Method: ${localization.method || "Occlusion Sensitivity"}`,
            container
        );

        addText(
            "p",
            `Regions analyzed: ${localization.regions_analyzed ?? regions.length}`,
            container
        );

        // 6. INTERPRETATION

        addText("h3", "6. Important Interpretation", container);

        addText(
            "p",
            ai.warning ||
            "The model output is an estimate, not definitive proof of manipulation or authenticity.",
            container
        );

        addText(
            "p",
            "Higher regional influence means masking that region changed the detector output more. It does not prove that the region is fake.",
            container
        );
    }

    if (uploadMessage) {
        uploadMessage.insertAdjacentElement("afterend", container);
    }
}

// --------------------------------------------------
// 7. ANALYZE MEDIA
// --------------------------------------------------

if (analyzeBtn) {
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

            console.log("ELS API RESPONSE:", result);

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
}

// --------------------------------------------------
// 8. INITIAL PAGE STATE
// --------------------------------------------------

if (analyzeBtn) {
    analyzeBtn.disabled = true;
}

showMessage("Select a media file to continue.");
