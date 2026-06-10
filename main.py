from STT import speech_to_text
from llm import extract_tasks
from notion import push_tasks_to_notion

def run_pipeline(audio_file, participants):
    print("transcribing audio...")
    transcript = speech_to_text(audio_file)
    print(f"Transcript done! \n{transcript}\n")

    print("Extracting tasks with Gemini...")
    tasks = extract_tasks(transcript, participants)
    print(f"Found {len(tasks)} tasks! \n")
    for task in tasks:
        print(f" - {task['task']} → {task['assignee']} [{task['status']}]")

    print("Pushing to notion...")
    push_tasks_to_notion(tasks)
    print("\n Done! Check you Notion board")

if __name__ == "__main__":
    audio_file = "test.mp3"

    participants = [
        {"name": "Sunayanduwal", "role": "AI Integration"},
        {"name": "Anuj",      "role": "Notion API"},
        {"name": "Pranjal",   "role": "Frontend"},
    ]

    run_pipeline(audio_file, participants)