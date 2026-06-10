from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from STT import speech_to_text
from llm import extract_tasks
from notion import push_tasks_to_notion
import json
import shutil
import os
import threading

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store bot jobs in memory
bot_jobs = {}

def process_bot_recording(bot_id, participants_list, notion_api_key, notion_database_id):
    from meetingbaas import wait_for_recording, download_audio
    bot_jobs[bot_id] = {"status": "recording"}
    audio_url = wait_for_recording(bot_id)
    if not audio_url:
        bot_jobs[bot_id] = {"status": "failed"}
        return
    bot_jobs[bot_id] = {"status": "downloading"}
    audio_file = download_audio(audio_url, f"meeting_{bot_id}.mp3")
    bot_jobs[bot_id] = {"status": "transcribing"}
    transcript = speech_to_text(audio_file)
    bot_jobs[bot_id] = {"status": "extracting"}
    os.environ["NOTION_API_KEY"] = notion_api_key
    os.environ["NOTION_DATABASE_ID"] = notion_database_id
    tasks = extract_tasks(transcript, participants_list)
    bot_jobs[bot_id] = {"status": "pushing"}
    push_tasks_to_notion(tasks)
    os.remove(audio_file)
    bot_jobs[bot_id] = {
        "status": "done",
        "transcript": transcript,
        "tasks": tasks
    }

@app.post("/process-meeting")
async def process_meeting(
    audio: UploadFile = File(...),
    participants: str = Form(...),
    notion_api_key: str = Form(...),
    notion_database_id: str = Form(...)
):
    temp_path = f"temp_{audio.filename}"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(audio.file, f)
    participants_list = json.loads(participants)
    os.environ["NOTION_API_KEY"] = notion_api_key
    os.environ["NOTION_DATABASE_ID"] = notion_database_id
    transcript = speech_to_text(temp_path)
    tasks = extract_tasks(transcript, participants_list)
    push_tasks_to_notion(tasks)
    os.remove(temp_path)
    return {
        "success": True,
        "transcript": transcript,
        "tasks": tasks
    }

@app.post("/send-bot")
async def send_bot(
    meeting_url: str = Form(...),
    participants: str = Form(...),
    notion_api_key: str = Form(...),
    notion_database_id: str = Form(...)
):
    from meetingbaas import send_bot_to_meeting
    bot_id = send_bot_to_meeting(meeting_url)
    participants_list = json.loads(participants)
    thread = threading.Thread(
        target=process_bot_recording,
        args=(bot_id, participants_list, notion_api_key, notion_database_id)
    )
    thread.start()
    return {"success": True, "bot_id": bot_id}

@app.get("/bot-status/{bot_id}")
async def bot_status(bot_id: str):
    job = bot_jobs.get(bot_id)
    if not job:
        return {"status": "not_found"}
    return job

@app.get("/")
def root():
    return {"message": "MeetingMind API is running!"}