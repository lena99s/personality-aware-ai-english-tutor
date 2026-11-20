from rest_framework.decorators import api_view
from rest_framework.response import Response

from rest_framework import status
from .ollama import generate_feedback

# health check 
@api_view(["GET"])
def health(request):
    return Response({"status": "ok"})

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