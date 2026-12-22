
import os
from PIL import Image, ImageStat, ImageOps

from backend.image.detector import detect_image


def analyze_image(file_path):

    if not os.path.exists(file_path):
        raise FileNotFoundError("Image file not found")

    # Step 1: Validate the uploaded image
    with Image.open(file_path) as img:
        img.verify()

    # Step 2: Extract image information
    with Image.open(file_path) as img:

        img = ImageOps.exif_transpose(img)

        width, height = img.size
        image_format = img.format
        color_mode = img.mode

        if width <= 0 or height <= 0:
            raise ValueError("Invalid image dimensions")

        rgb_image = img.convert("RGB")

        # Step 3: Calculate basic visual statistics
        statistics = ImageStat.Stat(rgb_image)
        channel_means = statistics.mean

        image_information = {
            "format": image_format,
            "width": width,
            "height": height,
            "color_mode": color_mode,
            "aspect_ratio": round(width / height, 3),
            "file_size_bytes": os.path.getsize(file_path)
        }

        visual_features = {
            "average_red": round(channel_means[0], 2),
            "average_green": round(channel_means[1], 2),
            "average_blue": round(channel_means[2], 2)
        }

    # Step 4: Run AI image detection
    try:
        detection_result = detect_image(file_path)
        detection_status = "success"

    except Exception:
        detection_result = {
            "message": "AI detection could not be completed."
        }
        detection_status = "failed"

    # Step 5: Return combined results
    return {
        "processing_status": "success",
        "detection_status": detection_status,
        "image_information": image_information,
        "visual_features": visual_features,
        "ai_detection": detection_result,
        "message": "Image preprocessing and detection attempt completed."
    }
