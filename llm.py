from groq import Groq
import os
import json
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def extract_tasks(transcript, participants):
    participants_str = "\n".join(
        f"- {p['name']} → {p['role']}" for p in participants
    )

    prompt = f"""
You are an AI assistant that analyzes meeting transcripts.

Here is the meeting transcript with speaker labels:
{transcript}

The participants and their roles are:
{participants_str}

Your jobs:
1. Map speaker_0, speaker_1 etc to real names using context clues
2. Extract ALL action items and tasks discussed
3. For vague tasks, assign based on role
4. Detect STATUS from context:
   - "I'll do it" → "Not started"
   - "I'm working on it" → "In progress"
   - "it's done" → "Done"
5. Return JSON only, no explanation, no markdown

Format:
[
  {{
    "task": "task description",
    "assignee": "person name",
    "due_date": "date or null",
    "priority": "high/medium/low",
    "status": "Not started/In progress/Done",
    "confidence": "high/medium/low"
  }}
]
"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}]
    )
    print(response.choices[0].message.content)
    content = response.choices[0].message.content
    # Extract just the JSON part
    start = content.index("[")
    end = content.rindex("]") + 1
    tasks = json.loads(content[start:end])
    return tasks