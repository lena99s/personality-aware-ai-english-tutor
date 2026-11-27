from rest_framework.decorators import api_view
from rest_framework.response import Response

from rest_framework import status
from .ollama import generate_feedback

import os
import tempfile
from .whisper import transcribe

# health check  
@api_view(["GET"])
def health(request):
    return Response({"status": "ok"})

# generate text feedback 
@api_view(["POST"])
def feedback(request):
    question = request.data.get("question", "")
    transcript = request.data.get("transcript", "")
    if not transcript:
        return Response({"error": "transcript is required"}, status=status.HTTP_400_BAD_REQUEST)
    try:
        text = generate_feedback(question, transcript)
    except Exception as e:
        return Response({"error": f"ollama unavailable: {e}"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    return Response({"feedback": text})

# transcribe audio recording
@api_view(["POST"])
def transcribe_audio(request):
    audio = request.FILES.get("audio")
    if not audio:
        return Response({"error": "audio is required"}, status=status.HTTP_400_BAD_REQUEST)

    # create a temporary file to store the uploaded audio
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as f:
        for chunk in audio.chunks():
            f.write(chunk)
        path = f.name
    try:
        result = transcribe(path)
    except Exception as e:
        return Response({"error": f"transcription failed: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    finally:
        os.remove(path)

    return Response(result) 