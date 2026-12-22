
import os
import tempfile

from PIL import Image, ImageOps, ImageDraw

from backend.image.detector import detect_image


def generate_image_evidence(file_path, baseline_score, grid_size=3):
    """
    Measures how much each image region influences
    the AI detector's output using occlusion analysis.
    """

    if not os.path.exists(file_path):
        raise FileNotFoundError("Image file not found")

    with Image.open(file_path) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")

    width, height = image.size

    regions = []
    influence_values = []

    for row in range(grid_size):
        for col in range(grid_size):

            x1 = int(col * width / grid_size)
            y1 = int(row * height / grid_size)
            x2 = int((col + 1) * width / grid_size)
            y2 = int((row + 1) * height / grid_size)

            masked_image = image.copy()
            draw = ImageDraw.Draw(masked_image)

            draw.rectangle(
                [x1, y1, x2, y2],
                fill=(127, 127, 127)
            )

            temp_path = None

            try:
                with tempfile.NamedTemporaryFile(
                    suffix=".png",
                    delete=False
                ) as temp_file:
                    temp_path = temp_file.name

                masked_image.save(temp_path, format="PNG")

                masked_result = detect_image(temp_path)

                masked_score = masked_result["ai_generated_score"]

                influence = abs(baseline_score - masked_score)

                influence_values.append(influence)

                regions.append({
                    "region": f"R{row + 1}C{col + 1}",
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2,
                    "influence_score": round(influence, 4)
                })

            finally:
                if temp_path and os.path.exists(temp_path):
                    os.remove(temp_path)

    maximum = max(influence_values, default=0)

    for region in regions:
        if maximum > 0:
            region["normalized_influence"] = round(
                region["influence_score"] / maximum * 100,
                2
            )
        else:
            region["normalized_influence"] = 0.0

    return {
        "method": f"{grid_size}x{grid_size} Occlusion Sensitivity",
        "grid_size": grid_size,
        "regions_analyzed": len(regions),
        "regions": regions,
        "explanation": (
            "Higher influence indicates that masking the region "
            "changed the detector output more. This does not prove "
            "that the region is manipulated."
        )
    }

