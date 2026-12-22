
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
    audio: ".mp3,.wav,.m4a,.ogg"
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
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (file.type.startsWith("audio/")) return "audio";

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

        mediaTabs.forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        mediaInput.accept =
            mediaAcceptTypes[selectedMediaType];

        clearSelectedFile();

        showMessage(
            `Select a ${selectedMediaType} file to continue.`
        );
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

        showMessage(
            `Please select a valid ${selectedMediaType} file.`,
            true
        );

        mediaInput.value = "";
        return;
    }

    if (file.size > limits[type]) {

        showMessage(
            "File size exceeds the allowed limit.",
            true
        );

        mediaInput.value = "";
        return;
    }

    currentFile = file;
    currentType = type;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);

    fileName.textContent = file.name;

    fileSize.textContent =
        (file.size / (1024 * 1024)).toFixed(2) + " MB";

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

    showMessage(
        `${type.toUpperCase()} file selected successfully. Click Analyze Media.`
    );
}


// File picker

mediaInput.addEventListener("change", function () {
    selectFile(this.files[0]);
});


// Drag and drop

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


// Remove selected file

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
        addText(
            "p",
            "Evidence visualization is unavailable.",
            parent
        );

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

        ctx.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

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
                Math.min(
                    100,
                    Number(region.normalized_influence) || 0
                )
            );

            // Green = lower influence
            // Yellow = medium influence
            // Red = higher influence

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

        addText(
            "p",
            "Unable to display the evidence visualization.",
            parent
        );
    };

    image.src = imageSource;
}


// Helper to create report text

function addText(tag, text, parent) {

    const element = document.createElement(tag);

    element.textContent = text;

    parent.appendChild(element);

    return element;
}


// --------------------------------------------------
// 5. ANALYZE MEDIA
// --------------------------------------------------

if (analyzeBtn) {

    analyzeBtn.addEventListener("click", async function () {

        if (!currentFile) {

            showMessage(
                "Select a media file to continue.",
                true
            );

            return;
        }

        const formData = new FormData();

        formData.append("file", currentFile);

        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing...";

        showMessage(
            "Uploading media and running analysis. Please wait..."
        );

        try {

            const response = await fetch(API_URL, {
                method: "POST",
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {

                throw new Error(
                    result.message || "Upload or analysis failed."
                );
            }

            displayProcessingResults(result);

            analyzeBtn.textContent = "Analysis Completed";

            showMessage("Analysis completed successfully.");

        } catch (error) {

            console.error("ELS upload error:", error);

            showMessage(
                "Error: " + error.message,
                true
            );

            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Try Again";
        }
    });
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

    addText("h2", "ELS Analysis Report", container);

    if (!processing) {

        addText(
            "p",
            result.message || "No processing results returned.",
            container
        );

    } else {

        const ai = processing.ai_detection || {};

        const localization =
            processing.evidence_localization || {};

        const regions = Array.isArray(localization.regions)
            ? localization.regions
            : [];


        // ------------------------------------------
        // 1. AI DETECTION RESULT
        // ------------------------------------------

        addText(
            "h3",
            "1. AI Detection Result",
            container
        );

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

        addText(
            "p",
            `Detection model: ${ai.model || "Not specified"}`,
            container
        );


        // ------------------------------------------
        // 2. VISUAL EVIDENCE LOCALIZATION
        // ------------------------------------------

        addText(
            "h3",
            "2. Visual Evidence Localization",
            container
        );

        addText(
            "p",
            "ELS measures how much masking individual media regions changes the detector output.",
            container
        );


        // IMAGE VISUALIZATION

        if (
            currentType === "image" &&
            regions.length > 0 &&
            previewURL
        ) {

            drawEvidenceOverlay(
                previewURL,
                regions,
                container
            );

            addText(
                "p",
                "Green indicates lower relative influence, yellow medium influence, and red higher relative influence.",
                container
            );
        }


        // VIDEO VISUALIZATION

        else if (currentType === "video") {

            addText(
                "p",
                "ELS analyzed selected video frames using the image detection model.",
                container
            );

            const highest =
                processing.highest_scoring_frame || {};

            addText(
                "h3",
                "Video Frame Analysis",
                container
            );

            if (highest.timestamp_seconds !== undefined) {

                addText(
                    "p",
                    `Highest-scoring frame timestamp: ${highest.timestamp_seconds} seconds`,
                    container
                );

                addText(
                    "p",
                    `Frame number: ${highest.frame_number}`,
                    container
                );

                addText(
                    "p",
                    `Frame score: ${highest.score_percentage}%`,
                    container
                );
            }


            // Individual frame results

            const frames = processing.frame_analysis || [];

            if (frames.length > 0) {

                const frameList =
                    document.createElement("div");

                frames.forEach(frame => {

                    const item =
                        document.createElement("p");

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

                addText(
                    "p",
                    "No frame analysis details were returned.",
                    container
                );
            }


            // Selected frame evidence visualization

            const selectedFrameImage =
                processing.selected_frame_image;

            if (
                selectedFrameImage &&
                regions.length > 0
            ) {

                addText(
                    "h3",
                    "Selected Frame Evidence Overlay",
                    container
                );

                addText(
                    "p",
                    "The following visualization shows the influential regions in the highest-scoring sampled frame.",
                    container
                );

                const videoInfo =
                    processing.video_information || {};

                drawEvidenceOverlay(
                    selectedFrameImage,
                    regions,
                    container,
                    Number(videoInfo.width) || null,
                    Number(videoInfo.height) || null
                );

                addText(
                    "p",
                    "Green indicates lower relative influence, yellow medium influence, and red higher relative influence.",
                    container
                );

            } else {

                addText(
                    "p",
                    "Selected frame visualization is unavailable. Check whether the backend returned selected_frame_image and localization regions.",
                    container
                );
            }
        }


        // AUDIO OR OTHER MEDIA

        else {

            addText(
                "p",
                "Evidence visualization is unavailable for this media result.",
                container
            );
        }


        // ------------------------------------------
        // 3. STRONGEST EVIDENCE REGION
        // ------------------------------------------

        addText(
            "h3",
            "3. Strongest Evidence Region",
            container
        );

        const validRegions = regions.filter(region =>
            Number.isFinite(
                Number(region.normalized_influence)
            )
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
                `Most influential region: ${strongestRegion.region}`,
                container
            );

            addText(
                "p",
                `Relative influence score: ${strongestScore.toFixed(2)} / 100`,
                container
            );

            addText(
                "p",
                "Masking this region caused the largest change in detector output among the analyzed regions.",
                container
            );

        } else {

            addText(
                "p",
                "No valid region influence measurements were returned.",
                container
            );
        }


        // ------------------------------------------
        // 4. REGION-WISE EVIDENCE BREAKDOWN
        // ------------------------------------------

        addText(
            "h3",
            "4. Region-wise Evidence Breakdown",
            container
        );

        if (validRegions.length > 0) {

            const table = document.createElement("table");

            table.style.width = "100%";
            table.style.borderCollapse = "collapse";

            const header = document.createElement("tr");

            ["Region", "Influence Score", "Raw Change"]
                .forEach(label => {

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

                    `${Number(
                        region.normalized_influence
                    ).toFixed(2)} / 100`,

                    Number(
                        region.influence_score || 0
                    ).toFixed(4)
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


        // ------------------------------------------
        // 5. ANALYSIS METHOD
        // ------------------------------------------

        addText(
            "h3",
            "5. How ELS Analyzed the Media",
            container
        );

        addText(
            "p",
            `Method: ${localization.method || "Occlusion Sensitivity"}`,
            container
        );

        addText(
            "p",
            `Grid size: ${localization.grid_size || "Unavailable"} × ${localization.grid_size || "Unavailable"}`,
            container
        );

        addText(
            "p",
            `Regions analyzed: ${localization.regions_analyzed ?? regions.length}`,
            container
        );

        addText(
            "p",
            localization.explanation ||
            "Higher influence means masking a region changed the detector output more.",
            container
        );


        // ------------------------------------------
        // 6. IMPORTANT INTERPRETATION
        // ------------------------------------------

        addText(
            "h3",
            "6. Important Interpretation",
            container
        );

        addText(
            "p",
            ai.warning ||
            "The model output is an estimate, not definitive proof of manipulation or authenticity.",
            container
        );

        addText(
            "p",
            "A high regional influence score does not mean that the region is fake. It only indicates how strongly that region influenced the model output.",
            container
        );


        // ------------------------------------------
        // 7. TECHNICAL REPORT
        // ------------------------------------------

        addText(
            "h3",
            "7. Detailed Processing Results",
            container
        );

        const details = document.createElement("pre");

        details.style.whiteSpace = "pre-wrap";
        details.style.overflowWrap = "anywhere";

        details.textContent =
            JSON.stringify(processing, null, 2);

        container.appendChild(details);
    }


    // Display results below upload message

    if (uploadMessage) {

        uploadMessage.insertAdjacentElement(
            "afterend",
            container
        );
    }
}


// --------------------------------------------------
// 7. INITIAL PAGE STATE
// --------------------------------------------------

if (analyzeBtn) {
    analyzeBtn.disabled = true;
}

showMessage("Select a media file to continue.");
