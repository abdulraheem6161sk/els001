
function displayProcessingResults(result) {

    const oldResults = document.getElementById("elsResults");

    if (oldResults) {
        oldResults.remove();
    }

    const resultsContainer = document.createElement("section");
    resultsContainer.id = "elsResults";

    const heading = document.createElement("h2");
    heading.textContent = "ELS Analysis Report";
    resultsContainer.appendChild(heading);

    const status = document.createElement("p");
    status.textContent =
        "Preprocessing: " + (result.analysis_status || "Completed");
    resultsContainer.appendChild(status);

    const detection = document.createElement("p");
    detection.textContent =
        "Deepfake Detection: " + (result.detection_status || "Unknown");
    resultsContainer.appendChild(detection);

    const processing = result.processing;

    if (processing) {

        const aiResult = processing.ai_detection || {};
        const localization = processing.evidence_localization || {};

        // Display AI detection score
        const scoreHeading = document.createElement("h3");
        scoreHeading.textContent = "AI Detection Result";
        resultsContainer.appendChild(scoreHeading);

        const scoreText = document.createElement("p");
        scoreText.textContent =
            "AI-generated likelihood: " +
            (aiResult.score_percentage ?? "Unavailable") + "%";
        resultsContainer.appendChild(scoreText);

        const interpretation = document.createElement("p");
        interpretation.textContent =
            "Interpretation: " +
            (aiResult.interpretation || "Unavailable");
        resultsContainer.appendChild(interpretation);

        // Evidence localization heading
        const evidenceHeading = document.createElement("h3");
        evidenceHeading.textContent = "Visual Evidence Localization";
        resultsContainer.appendChild(evidenceHeading);

        const regions = localization.regions;

        if (
            currentType === "image" &&
            Array.isArray(regions) &&
            regions.length > 0 &&
            previewURL
        ) {

            const heatmapDescription = document.createElement("p");
            heatmapDescription.textContent =
                "The overlay highlights regions according to how much " +
                "masking each region changed the model's output.";
            resultsContainer.appendChild(heatmapDescription);

            const canvas = document.createElement("canvas");
            canvas.style.width = "100%";
            canvas.style.maxWidth = "700px";
            canvas.style.height = "auto";
            canvas.style.display = "block";
            canvas.style.margin = "20px auto";
            canvas.style.borderRadius = "10px";
            canvas.style.border = "1px solid #ddd";
            canvas.setAttribute("role", "img");
            canvas.setAttribute(
                "aria-label",
                "Image evidence influence heatmap"
            );

            resultsContainer.appendChild(canvas);

            const legend = document.createElement("p");
            legend.textContent =
                "Green = lower influence | Yellow = medium influence | " +
                "Red = higher influence";
            resultsContainer.appendChild(legend);

            const image = new Image();

            image.onload = function () {

                // Limit canvas dimensions to reduce memory usage
                const scale = Math.min(
                    1,
                    1200 / Math.max(image.naturalWidth, image.naturalHeight)
                );

                canvas.width = Math.round(image.naturalWidth * scale);
                canvas.height = Math.round(image.naturalHeight * scale);

                const ctx = canvas.getContext("2d");

                ctx.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                regions.forEach(region => {

                    const x1 = region.x1 * scale;
                    const y1 = region.y1 * scale;
                    const x2 = region.x2 * scale;
                    const y2 = region.y2 * scale;

                    const influence = Math.max(
                        0,
                        Math.min(100, Number(region.normalized_influence) || 0)
                    );

                    // Convert influence into a green-to-red color
                    const hue = 120 - (influence * 1.2);

                    ctx.fillStyle =
                        `hsla(${hue}, 90%, 50%, 0.42)`;

                    ctx.fillRect(
                        x1,
                        y1,
                        x2 - x1,
                        y2 - y1
                    );

                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = Math.max(2, canvas.width / 400);

                    ctx.strokeRect(
                        x1,
                        y1,
                        x2 - x1,
                        y2 - y1
                    );

                    // Region label
                    ctx.fillStyle = "#ffffff";
                    ctx.font =
                        `bold ${Math.max(12, canvas.width / 35)}px Arial`;

                    ctx.shadowColor = "#000000";
                    ctx.shadowBlur = 4;

                    ctx.fillText(
                        region.region + " " + influence.toFixed(1) + "%",
                        x1 + 5,
                        y1 + 20
                    );

                    ctx.shadowBlur = 0;
                });
            };

            image.onerror = function () {
                const error = document.createElement("p");
                error.textContent = "Could not generate image heatmap.";
                resultsContainer.appendChild(error);
            };

            image.src = previewURL;

        } else {

            const unavailable = document.createElement("p");

            unavailable.textContent =
                "Image localization results are not available.";

            resultsContainer.appendChild(unavailable);
        }

        // Display complete processing details
        const detailsHeading = document.createElement("h3");
        detailsHeading.textContent = "Detailed Processing Results";
        resultsContainer.appendChild(detailsHeading);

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

                    label.textContent =
                        key.replaceAll("_", " ")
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
