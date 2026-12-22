import base64
const API_URL = "https://infinity-tizd.onrender.com/api/upload";

let currentType = null;
let currentFile = null;
let previewURL = null;

const dropZone = document.getElementById("dropZone");
const mediaInput = document.getElementById("mediaInput");

// Media type selection
let selectedMediaType = "image";

const mediaTabs = document.querySelectorAll(".media-tab");

const mediaAcceptTypes = {
    image: ".jpg,.jpeg,.png,.webp",
    video: ".mp4,.mov,.avi",
    audio: ".mp3,.wav,.m4a,.ogg"
};

mediaTabs.forEach(tab => {
    tab.addEventListener("click", () => {

        selectedMediaType = tab.dataset.type;

        // Update active tab
        mediaTabs.forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        // Update allowed file formats
        mediaInput.accept = mediaAcceptTypes[selectedMediaType];

        // Clear previous selection
        mediaInput.value = "";

        if (typeof selectedFile !== "undefined" && selectedFile) {
            selectedFile.style.display = "none";
        }

        if (typeof mediaPreview !== "undefined" && mediaPreview) {
            mediaPreview.innerHTML = "";
        }

        if (typeof analyzeBtn !== "undefined" && analyzeBtn) {
            analyzeBtn.disabled = true;
        }

        if (typeof uploadMessage !== "undefined" && uploadMessage) {
            uploadMessage.textContent =
                `Select a ${selectedMediaType} file to continue.`;
        }
    });
});

// Default selection
mediaInput.accept = mediaAcceptTypes.image;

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

    // Check whether the selected file matches the active tab
    if (!file.type.startsWith(selectedMediaType + "/")) {
        showMessage(
            "Please select a " + selectedMediaType + " file.",
            true
        );

        mediaInput.value = "";
        return;
    }

    // Identify media type
    const type = getMediaType(file);

    if (!type || type !== selectedMediaType) {
        showMessage("Invalid file type. Please select the correct file.", true);
        mediaInput.value = "";
        return;
    }

    // Check file size
    if (file.size > limits[type]) {
        showMessage(
            "File size exceeds the allowed limit.",
            true
        );

        mediaInput.value = "";
        return;
    }

    // Store selected file
    currentFile = file;
    currentType = type;

    // Clear previous preview URL
    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);

    // Display file information
    fileName.textContent = file.name;
    fileSize.textContent =
        (file.size / (1024 * 1024)).toFixed(2) + " MB";

    fileIcon.textContent = type.toUpperCase();

    fileInfo.style.display = "block";
    selectedFile.style.display = "block";

    // Clear previous preview
    mediaPreview.innerHTML = "";

    let preview;

    // Image preview
    if (type === "image") {
        preview = document.createElement("img");
        preview.src = previewURL;
        preview.alt = "Selected image preview";
    }

    // Video preview
    else if (type === "video") {
        preview = document.createElement("video");
        preview.controls = true;
        preview.src = previewURL;
    }

    // Audio preview
    else if (type === "audio") {
        preview = document.createElement("audio");
        preview.controls = true;
        preview.src = previewURL;
    }

    preview.style.maxWidth = "100%";
    preview.style.maxHeight = "350px";

    mediaPreview.appendChild(preview);

    // Enable analysis
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Media";

    showMessage(
        type.toUpperCase() +
        " file selected successfully. Click Analyze Media."
    );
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

    const processing = result.processing;

    function addText(tag, text, parent = container) {
        const element = document.createElement(tag);
        element.textContent = text;
        parent.appendChild(element);
        return element;
    }

    const heading = addText("h2", "ELS Analysis Report");

    if (!processing) {
        addText(
            "p",
            result.message || "No processing results returned."
        );
    } else {
        const ai = processing.ai_detection || {};
        const localization = processing.evidence_localization || {};
        const regions = Array.isArray(localization.regions)
            ? localization.regions
            : [];

        // 1. Classification result
        addText("h3", "1. AI Detection Result");

        const score = Number(ai.score_percentage);

        addText(
            "h2",
            Number.isFinite(score)
                ? `AI-generated likelihood: ${score.toFixed(2)}%`
                : "AI-generated likelihood: Unavailable"
        );

        addText(
            "p",
            ai.interpretation || "No interpretation available."
        );

        addText(
            "p",
            `Detection model: ${ai.model || "Not specified"}`
        );

        // 2. Evidence localization
        addText("h3", "2. Visual Evidence Localization");

        addText(
            "p",
            "The system masks individual image regions and measures how much each masking operation changes the detector output."
        );

        if (
            currentType === "image" &&
            regions.length > 0 &&
            previewURL
        ) {
            const canvas = document.createElement("canvas");
            canvas.style.width = "100%";
            canvas.style.maxWidth = "700px";
            canvas.style.height = "auto";
            canvas.style.display = "block";
            canvas.style.margin = "15px 0";

            container.appendChild(canvas);

            const image = new Image();

            image.onload = function () {
                const scale = Math.min(
                    1,
                    1200 / Math.max(
                        image.naturalWidth,
                        image.naturalHeight
                    )
                );

                canvas.width = Math.round(
                    image.naturalWidth * scale
                );

                canvas.height = Math.round(
                    image.naturalHeight * scale
                );

                const ctx = canvas.getContext("2d");

                ctx.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                regions.forEach(region => {
                    const x1 = Number(region.x1) * scale;
                    const y1 = Number(region.y1) * scale;
                    const x2 = Number(region.x2) * scale;
                    const y2 = Number(region.y2) * scale;

                    const influence = Math.max(
                        0,
                        Math.min(
                            100,
                            Number(region.normalized_influence) || 0
                        )
                    );

                    const hue = 120 - influence * 1.2;

                    ctx.fillStyle =
                        `hsla(${hue}, 90%, 50%, 0.42)`;

                    ctx.fillRect(
                        x1,
                        y1,
                        x2 - x1,
                        y2 - y1
                    );

                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 2;

                    ctx.strokeRect(
                        x1,
                        y1,
                        x2 - x1,
                        y2 - y1
                    );

                    ctx.fillStyle = "#ffffff";
                    ctx.font = "bold 14px Arial";
                    ctx.shadowColor = "#000000";
                    ctx.shadowBlur = 4;

                    ctx.fillText(
                        `${region.region} ${influence.toFixed(1)}`,
                        x1 + 5,
                        y1 + 20
                    );

                    ctx.shadowBlur = 0;
                });
            };

            image.onerror = function () {
                addText(
                    "p",
                    "Could not display the evidence heatmap."
                );
            };

            image.src = previewURL;

            addText(
                "p",
                "Green: lower influence | Yellow: medium influence | Red: higher influence."
            );
      
} else if (currentType === "video") {

    addText(
        "p",
        "ELS analyzed selected video frames using the image detection model."
    );

    const highest = processing.highest_scoring_frame || {};

    addText("h3", "Video Frame Analysis");

    if (highest.timestamp_seconds !== undefined) {
        addText(
            "p",
            `Highest-scoring frame timestamp: ${highest.timestamp_seconds} seconds`
        );

        addText(
            "p",
            `Frame number: ${highest.frame_number}`
        );

        addText(
            "p",
            `Frame score: ${highest.score_percentage}%`
        );
    }

    const frames = processing.frame_analysis || [];

    if (frames.length > 0) {

        const frameList = document.createElement("div");

        frames.forEach(frame => {

            const item = document.createElement("p");

            if (frame.analysis_status === "success") {
                item.textContent =
                    `Frame ${frame.frame_number} | ` +
                    `Time: ${frame.timestamp_seconds}s | ` +
                    `AI-generated likelihood: ${frame.score_percentage}%`;
            } else {
                item.textContent =
                    `Frame ${frame.frame_number} | Analysis failed`;
            }

            frameList.appendChild(item);
        });

        container.appendChild(frameList);

    } else {
        addText("p", "No frame analysis details were returned.");
    }

    addText(
        "p",
        "The video localization result describes the influential regions in the highest-scoring analyzed frame. A visual frame overlay is not yet included in this report."
    );

} else {

    addText(
        "p",
        "Evidence localization is unavailable for this result."
    );
}


        // 3. Find the most influential region
        addText("h3", "3. Strongest Evidence Region");

        const validRegions = regions.filter(region =>
            Number.isFinite(Number(region.normalized_influence))
        );

        let strongestRegion = null;

        if (validRegions.length > 0) {
            strongestRegion = validRegions.reduce(
                (highest, region) =>
                    Number(region.normalized_influence) >
                    Number(highest.normalized_influence)
                        ? region
                        : highest
            );

            const strongestScore = Number(
                strongestRegion.normalized_influence
            );

            addText(
                "h2",
                `Most influential region: ${strongestRegion.region}`
            );

            addText(
                "p",
                `Relative influence score: ${strongestScore.toFixed(2)} / 100`
            );

            addText(
                "p",
                "Masking this region caused the largest change in the detector output among the analyzed regions."
            );
        } else {
            addText(
                "p",
                "No valid region influence measurements were returned."
            );
        }

        // 4. Region-by-region evidence table
        addText("h3", "4. Region-wise Evidence Breakdown");

        if (validRegions.length > 0) {
            const table = document.createElement("table");
            table.style.width = "100%";
            table.style.borderCollapse = "collapse";

            const header = document.createElement("tr");

            ["Region", "Influence Score", "Raw Change"].forEach(label => {
                const th = document.createElement("th");
                th.textContent = label;
                th.style.padding = "10px";
                th.style.border = "1px solid #cccccc";
                header.appendChild(th);
            });

            table.appendChild(header);

            validRegions.forEach(region => {
                const row = document.createElement("tr");

                const isStrongest =
                    region === strongestRegion;

                const values = [
                    region.region || "Unknown",
                    `${Number(region.normalized_influence).toFixed(2)} / 100`,
                    Number(region.influence_score || 0).toFixed(4)
                ];

                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    cell.style.padding = "10px";
                    cell.style.border = "1px solid #cccccc";

                    if (isStrongest) {
                        cell.style.fontWeight = "bold";
                        cell.style.backgroundColor = "#fff3cd";
                    }

                    row.appendChild(cell);
                });

                table.appendChild(row);
            });

            container.appendChild(table);
        }

        // 5. Method explanation
        addText("h3", "5. How ELS Analyzed the Image");

        addText(
            "p",
            `Method: ${localization.method || "Occlusion Sensitivity"}`
        );

        addText(
            "p",
            `Grid size: ${localization.grid_size || "Unavailable"} × ${localization.grid_size || "Unavailable"}`
        );

        addText(
            "p",
            `Regions analyzed: ${localization.regions_analyzed ?? regions.length}`
        );

        addText(
            "p",
            localization.explanation ||
            "Higher influence means masking a region changed the detector output more."
        );

        // 6. Important limitations
        addText("h3", "6. Important Interpretation");

        addText(
            "p",
            ai.warning ||
            "The model output is an estimate, not definitive proof of manipulation or authenticity."
        );

        addText(
            "p",
            "A high regional influence score does not mean that the region is fake. It only indicates how strongly that region influenced the model's output."
        );

        // 7. Technical report
        const detailsHeading = addText(
            "h3",
            "Detailed Processing Results"
        );

        const details = document.createElement("pre");
        details.style.whiteSpace = "pre-wrap";
        details.style.overflowWrap = "anywhere";
        details.textContent = JSON.stringify(processing, null, 2);

        container.appendChild(details);
    }

    if (uploadMessage) {
        uploadMessage.insertAdjacentElement(
            "afterend",
            container
        );
    }
}

if (analyzeBtn) {
    analyzeBtn.disabled = true;
}

showMessage("Select a media file to continue.");
