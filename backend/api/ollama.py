import os
from ollama import Client

client = Client(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))
MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")

# todo: adjust the prompt to be more specific
TEST_PROMPT = (
    "You are an English speaking tutor."
    "Give short, helpful feedback on their answer: what was good, "
    "up to 3 corrections, and one tip to improve."
)

def generate_feedback(question: str, transcript: str) -> str:
    response = client.chat(
        model=MODEL,
        messages=[
            {"role": "system", "content": TEST_PROMPT},
            {"role": "user", "content": f"Question: {question}\nanswer: {transcript}"},
        ],
    )
    return response["message"]["content"]

# followup prompts 
FOLLOWUP_PROMPT = (
    "You are a friendly English speaking tutor talking with a B1-B2 learner. "
    "Ask ONE short, natural follow-up question based on the learner's answer, "
    "so they can keep talking about the same topic. "
    "Reply with the question only."
)

def generate_followup(question: str, answer: str) -> str:
    response = client.chat(
        model=MODEL,
        messages=[
            {"role": "system", "content": FOLLOWUP_PROMPT},
            {"role": "user", "content": f"Question: {question}\nanswer: {answer}"},
        ],
    )

    return response["message"]["content"]