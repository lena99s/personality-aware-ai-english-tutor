import os
import tempfile

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from .ollama import generate_feedback, generate_followup
from .whisper import transcribe
from .serializers import (
    HealthResponseSerializer,
    FeedbackRequestSerializer, FeedbackResponseSerializer,
    FollowupRequestSerializer, FollowupResponseSerializer,
    TranscribeRequestSerializer, TranscribeResponseSerializer,
)


@extend_schema(responses=HealthResponseSerializer, summary="Check the API is running")
@api_view(["GET"])
def health(request):
    return Response({"status": "ok"})


@extend_schema(
    request=FeedbackRequestSerializer,
    responses=FeedbackResponseSerializer,
    summary="Get feedback on a learner's answer in text",
)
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


@extend_schema(
    request=TranscribeRequestSerializer,
    responses=TranscribeResponseSerializer,
    summary="Transcribe an audio answer with word timestamps",
)
@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def transcribe_audio(request):
    audio = request.FILES.get("audio")
    if not audio:
        return Response({"error": "audio is required"}, status=status.HTTP_400_BAD_REQUEST)

    # save the upload to a temporary file so Whisper/ffmpeg can read it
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

@extend_schema(
    request=FollowupRequestSerializer,
    responses=FollowupResponseSerializer,
    summary="Get a follow-up question based on the learner's answer",
)
@api_view(["POST"])
def followup(request):
    question = request.data.get("question", "")
    answer = request.data.get("answer", "")
    if not answer:
        return Response({"error": "answer is required"}, status=status.HTTP_400_BAD_REQUEST)
    try:
        text = generate_followup(question, answer)
    except Exception as e:
        return Response({"error": f"ollama unavailable: {e}"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    return Response({"question": text})