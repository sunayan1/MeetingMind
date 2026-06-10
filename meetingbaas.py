import requests
import os
import time
from dotenv import load_dotenv

load_dotenv()

MEETINGBAAS_API_KEY = os.getenv("MEETINGBAAS_API_KEY")

def send_bot_to_meeting(meeting_url):
    response = requests.post(
        "https://api.meetingbaas.com/v2/bots",
        headers={
            "x-meeting-baas-api-key": MEETINGBAAS_API_KEY,
            "Content-Type": "application/json"
        },
        json={
            "meeting_url": meeting_url,
            "bot_name": "MeetingMind",
            "recording_mode": "audio_only",
            "reserved": False
        }
    )
    data = response.json()
    bot_id = data["data"]["bot_id"]
    print(f"Bot joined! ID: {bot_id}")
    return bot_id


def wait_for_recording(bot_id):
    print("Waiting for meeting to end...")
    while True:
        response = requests.get(
            f"https://api.meetingbaas.com/v2/bots/{bot_id}",
            headers={
                "x-meeting-baas-api-key": MEETINGBAAS_API_KEY,
                "Content-Type": "application/json"
            }
        )

        if not response.text:
            print("Meeting still in progress... checking in 30 seconds")
            time.sleep(30)
            continue

        data = response.json()
        bot_data = data.get("data", {})
        status = bot_data.get("status")
        print(status)

        # Check if recording is ready
        if status not in ("queued", "joining_call", "in_waiting_room", "in_call_recording"):
            audio_url = bot_data.get("audio")
            if audio_url:
                print(f"Recording ready: {audio_url}")
                return audio_url
            else:
                print("Call ended, waiting for audio to be ready...")

        print("Still recording... checking in 30 seconds")
        time.sleep(30)


def download_audio(audio_url, filename="meeting.mp3"):
    print("Downloading recording...")
    response = requests.get(audio_url)
    with open(filename, "wb") as f:
        f.write(response.content)
    print(f"Saved as {filename}")
    return filename

# bot_id = send_bot_to_meeting("https://meet.google.com/vte-oxko-mjf")
# audio_url = wait_for_recording(bot_id)
# download_audio(audio_url, "meeting.mp3")