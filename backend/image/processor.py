
import os
from PIL import Image, ImageStat, UnidentifiedImageError


def analyze_image(file_path):

    if not os.path.exists(file_path):
        raise FileNotFoundError("Image file not found")

    # Verify that the uploaded file is a valid image
    with Image.open(file_path) as img:
        img.verify()

    # Reopen image after verification
    with Image.open(file_path) as img:

        width, height = img.size
        image_format = img.format
        color_mode = img.mode

        # Convert image into RGB format
        rgb_image = img.convert("RGB")

        # Calculate basic visual statistics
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

        return {
            "processing_status": "success",
            "image_information": image_information,
            "visual_features": visual_features,
            "message": "Image preprocessing completed."
        }
