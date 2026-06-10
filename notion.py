import requests
import os 
from dotenv import load_dotenv

load_dotenv()

NOTION_API_KEY=os.getenv("NOTION_API_KEY")
NOTION_DATABASE_ID=os.getenv("NOTION_DATABASE_ID")

HEADERS ={
    "Authorization": f"Bearer {NOTION_API_KEY}",
    "Content-Type": "application/json",
    "Notion-Version": "2026-03-11"
}

def create_task(task, assignee, due_date, priority, status):
    url = "https://api.notion.com/v1/pages"

    data = {
        "parent": {"database_id": NOTION_DATABASE_ID},
        "properties": {
            "Tasks": {
                "title": [{"text": {"content": task}}]
            },
            "Assignee": {
                "rich_text": [{"text": {"content": assignee}}]
            },
            "Priority": {
                "select": {"name": priority.capitalize()}
            },
            "Status": {
                "status": {"name": status}
            }
        }
    }

    if due_date:
        data["properties"]["Due Date"] = {
            "date": {"start": due_date}
        }

    response = requests.post(url, headers=HEADERS, json=data)

    if response.status_code == 200:
        print(f"Task created: {task} -> {assignee}")
    else: 
        print(f"Failed: {response.json()}")
    return response.json()

def push_tasks_to_notion(tasks):
    print(f"\nPushing {len(tasks)} tasks to Notion...\n")
    for task in tasks: 
        create_task(
            task=task["task"],
            assignee=task["assignee"],
            due_date=task.get("due_date"),
            priority=task.get("priority", "medium"),
            status=task.get("status", "Not started")
        )
