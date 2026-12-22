
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from backend.image.processor import analyze_image
from backend.video.processor import analyze_video
from backend.audio.processor import analyze_audio

import os
import uuid

app = Flask(__name__)

# Allow our GitHub Pages frontend
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "https://budibhanusriprakash25csm-ctrl.github.io"
            ]
        }
    }
)

# Maximum request size
app.config["MAX_CONTENT_LENGTH"] = 105 * 1024 * 1024

# Temporary upload folder
UPLOAD_FOLDER = "/tmp/els_uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Supported media formats and limits
MEDIA_FORMATS = {
    "image": {
        "extensions": {"jpg", "jpeg", "png", "webp"},
        "max_size": 10 * 1024 * 1024
    },
    "video": {
        "extensions": {"mp4", "mov", "avi"},
        "max_size": 100 * 1024 * 1024
    },
    "audio": {
        "extensions": {"mp3", "wav", "m4a", "ogg"},
        "max_size": 25 * 1024 * 1024
    }
}


@app.route("/")
def home():
    return jsonify({
        "project": "ELS",
        "message": "Evidence Localization System API is running!"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "ELS backend is working",
        "supported_media": ["image", "video", "audio"]
    })


@app.route("/api/upload", methods=["POST"])
def upload_media():

    # Check whether a file was submitted
    if "file" not in request.files:
        return jsonify({
            "status": "error",
            "message": "No file was uploaded."
        }), 400

    file = request.files["file"]

    if not file.filename:
        return jsonify({
            "status": "error",
            "message": "Please select a file."
        }), 400

    # Get file extension
    original_name = secure_filename(file.filename)

    extension = (
        original_name.rsplit(".", 1)[-1].lower()
        if "." in original_name else ""
    )

    # Identify media category
    media_type = None

    for category, settings in MEDIA_FORMATS.items():
        if extension in settings["extensions"]:
            media_type = category
            break

    if media_type is None:
        return jsonify({
            "status": "error",
            "message": "Unsupported file format."
        }), 400

    # Generate unique filename
    file_id = str(uuid.uuid4())
    saved_name = file_id + "." + extension
    file_path = os.path.join(UPLOAD_FOLDER, saved_name)

    try:
        # Save uploaded file temporarily
        file.save(file_path)

        file_size = os.path.getsize(file_path)

        if file_size == 0:
            os.remove(file_path)

            return jsonify({
                "status": "error",
                "message": "The uploaded file is empty."
            }), 400

        max_size = MEDIA_FORMATS[media_type]["max_size"]

        if file_size > max_size:
            os.remove(file_path)

            return jsonify({
                "status": "error",
                "message": (
                    f"{media_type.capitalize()} file "
                    "exceeds the size limit."
                )
            }), 413

        # --------------------------------
        # ELS MEDIA PROCESSING ENGINE
        # --------------------------------

        if media_type == "image":
            processing_result = analyze_image(file_path)

        elif media_type == "video":
            processing_result = analyze_video(file_path)

        elif media_type == "audio":
            processing_result = analyze_audio(file_path)

        else:
            raise ValueError("Unknown media type")

        # --------------------------------
        # COMMON API RESPONSE
        # --------------------------------

        return jsonify({
            "status": "success",
            "message": "Media preprocessing completed.",
            "file_id": file_id,
            "media_type": media_type,
            "filename": original_name,
            "size_bytes": file_size,
            "analysis_status": "Preprocessing completed",
            "detection_status": "Not implemented yet",
            "processing": processing_result
        }), 201

    except Exception:
        app.logger.exception("ELS media processing failed")

        if os.path.exists(file_path):
            os.remove(file_path)

        return jsonify({
            "status": "error",
            "message": (
                "Media upload succeeded, but preprocessing failed. "
                "Please check the file format or try another file."
            )
        }), 422


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "status": "error",
        "message": "The uploaded request exceeds the maximum size."
    }), 413
# ELS memory diagnostic endpoint
@app.route("/api/system-info")
def system_info():
    memory_limit = None
    memory_usage = None

    try:
        with open("/sys/fs/cgroup/memory.max", "r") as file:
            value = file.read().strip()
            if value != "max":
                memory_limit = int(value)

        with open("/sys/fs/cgroup/memory.current", "r") as file:
            memory_usage = int(file.read().strip())

    except (OSError, ValueError):
        try:
            with open("/sys/fs/cgroup/memory/memory.limit_in_bytes", "r") as file:
                memory_limit = int(file.read().strip())

            with open("/sys/fs/cgroup/memory/memory.usage_in_bytes", "r") as file:
                memory_usage = int(file.read().strip())

        except (OSError, ValueError):
            pass

    return jsonify({
        "memory_limit_mb": round(memory_limit / (1024 * 1024), 2)
            if memory_limit else None,
        "memory_usage_mb": round(memory_usage / (1024 * 1024), 2)
            if memory_usage else None,
        "memory_remaining_mb": round((memory_limit - memory_usage) / (1024 * 1024), 2)
            if memory_limit and memory_usage else None
    })

@app.route("/api/runtime-check", methods=["GET"])
def runtime_check():
    try:
        import onnxruntime as ort

        memory_limit = None
        memory_usage = None

        try:
            with open("/sys/fs/cgroup/memory.max", "r") as f:
                memory_limit = int(f.read().strip()) / (1024 * 1024)

            with open("/sys/fs/cgroup/memory.current", "r") as f:
                memory_usage = int(f.read().strip()) / (1024 * 1024)
        except Exception:
            pass

        return {
            "status": "success",
            "message": "ONNX Runtime is installed!",
            "onnxruntime_version": ort.__version__,
            "available_providers": ort.get_available_providers(),
            "memory_limit_mb": round(memory_limit, 2) if memory_limit else None,
            "memory_usage_mb": round(memory_usage, 2) if memory_usage else None
        }

    except ImportError:
        return {
            "status": "error",
            "message": "ONNX Runtime is not installed. Check Render deployment logs."
        }, 500
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
