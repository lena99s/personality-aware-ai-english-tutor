import os
import whisper_timestamped as whisper

_model = None

def get_model():
    global _model
    if _model is None: 
        _model = whisper.load_model(os.getenv("WHISPER_MODEL", "base"))
    return _model

def transcribe(path: str) -> dict:
    audio = whisper.load_audio(path)
    result = whisper.transcribe(get_model(), audio, language="en", detect_disfluencies=True)
    words = [
        {"word": w["text"], "start": w["start"], "end": w["end"]}
        for seg in result["segments"] for w in seg["words"]
    ]
    return {"text": result["text"].strip(), "words": words}