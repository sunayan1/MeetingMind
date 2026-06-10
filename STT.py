from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs
import os
import io
# from pydub import AudioSegment

load_dotenv()

# def process_audio(audio_path):
#     audio = AudioSegment.from_file(audio_path) #stores mp3 in audio vairable
#     print("audio extracted!")

# process_audio("851b8f5d-5305-4d6e-b104-37184d4612d7.mp3")

elevenlabs=ElevenLabs(
    api_key=os.getenv("ELEVENLABS_API_KEY")
)



def speech_to_text(file_path) -> str:
    with open(file_path, "rb") as f:
        response = elevenlabs.speech_to_text.convert(
            file=f,
            model_id="scribe_v2",
            tag_audio_events=False,
            language_code="eng",
            diarize=True
        )
    return response.text

speech_to_text("test.mp3")

