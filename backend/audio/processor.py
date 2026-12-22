
import os
import numpy as np
import librosa
import soundfile as sf


def analyze_audio(file_path):

    if not os.path.exists(file_path):
        raise FileNotFoundError("Audio file not found")

    # Read audio information
    audio, sample_rate = sf.read(file_path)

    # Convert stereo audio into mono for basic analysis
    if audio.ndim == 2:
        mono_audio = np.mean(audio, axis=1)
        channels = audio.shape[1]
    else:
        mono_audio = audio
        channels = 1

    # Calculate audio duration
    duration = len(mono_audio) / sample_rate

    # Calculate basic signal features
    rms_energy = librosa.feature.rms(
        y=mono_audio.astype(np.float32)
    )

    average_energy = float(np.mean(rms_energy))

    # Divide audio into intervals of 5 seconds
    interval_duration = 5
    intervals = []

    for start in np.arange(0, duration, interval_duration):

        end = min(start + interval_duration, duration)

        intervals.append({
            "start_seconds": round(float(start), 2),
            "end_seconds": round(float(end), 2)
        })

    return {
        "processing_status": "success",
        "audio_information": {
            "duration_seconds": round(duration, 2),
            "sample_rate": int(sample_rate),
            "channels": int(channels),
            "average_energy": round(average_energy, 5)
        },
        "audio_intervals": intervals,
        "message": "Audio preprocessing completed."
    }
