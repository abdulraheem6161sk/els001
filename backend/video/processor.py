
import os
import cv2


def analyze_video(file_path):

    if not os.path.exists(file_path):
        raise FileNotFoundError("Video file not found")

    video = cv2.VideoCapture(file_path)

    if not video.isOpened():
        raise ValueError("Unable to open video file")

    try:
        fps = video.get(cv2.CAP_PROP_FPS)
        total_frames = int(video.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(video.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(video.get(cv2.CAP_PROP_FRAME_HEIGHT))

        duration = (
            total_frames / fps
            if fps and fps > 0
            else 0
        )

        # Extract at most 5 frames, spaced across the video
        frame_count = 0
        extracted_frames = []

        if total_frames > 0:
            sample_positions = [
                int(total_frames * fraction)
                for fraction in [0, 0.25, 0.50, 0.75, 0.90]
            ]

            for position in sample_positions:
                video.set(cv2.CAP_PROP_POS_FRAMES, position)

                success, frame = video.read()

                if success:
                    extracted_frames.append({
                        "frame_number": position,
                        "timestamp_seconds": round(
                            position / fps, 2
                        ) if fps > 0 else 0,
                        "width": int(frame.shape[1]),
                        "height": int(frame.shape[0])
                    })

        frame_count = len(extracted_frames)

        return {
            "processing_status": "success",
            "video_information": {
                "width": width,
                "height": height,
                "fps": round(fps, 2),
                "total_frames": total_frames,
                "duration_seconds": round(duration, 2)
            },
            "extracted_frames": extracted_frames,
            "extracted_frame_count": frame_count,
            "message": "Video frame extraction completed."
        }

    finally:
        video.release()
