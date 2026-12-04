"""Builds web/public/exercises.json from the public-domain free-exercise-db.

    git clone --depth 1 https://github.com/yuhonas/free-exercise-db.git /tmp/free-exercise-db
    python3 web/scripts/build-exercises.py /tmp/free-exercise-db/dist/exercises.json web/public/exercises.json

Stretches are left out. Bodyweight moves become "calisthenics", and a few common cardio
activities the database lacks are added by hand (they have no photos).
"""

import json
import re
import sys

CALISTHENICS_NAMES = re.compile(r"pull-?ups?|chin-?ups?|\bdips?\b|push-?ups?|muscle.?up|plank|handstand|l-sit|burpee", re.I)

EXTRA_CARDIO = [
    ("Running", ["quadriceps", "hamstrings", "calves", "glutes"], "Run outdoors at a steady pace you can keep for the whole session."),
    ("Walking", ["quadriceps", "hamstrings", "calves", "glutes"], "Walk briskly, with an upright posture and a natural arm swing."),
    ("Hiking", ["quadriceps", "glutes", "hamstrings", "calves"], "Walk on hilly or uneven trails, shortening your stride on steep parts."),
    ("Cycling", ["quadriceps", "hamstrings", "calves", "glutes"], "Ride outdoors, keeping a smooth, even pedal stroke."),
    ("Swimming", ["lats", "shoulders", "chest", "triceps"], "Swim laps in any stroke, breathing rhythmically."),
    ("Jump Rope", ["calves", "quadriceps", "shoulders"], "Skip on the balls of your feet, turning the rope with your wrists."),
    ("HIIT", ["quadriceps", "glutes", "abdominals", "shoulders"], "Alternate short all-out efforts with short rests."),
    ("Boxing", ["shoulders", "chest", "triceps", "abdominals"], "Punch combinations on a bag or pads, staying light on your feet."),
    ("Dancing", ["quadriceps", "calves", "glutes"], "Dance continuously to music, keeping your heart rate up."),
    ("Football", ["quadriceps", "hamstrings", "calves", "glutes"], "Play a match or practise drills, mixing sprints and jogging."),
    ("Basketball", ["quadriceps", "calves", "glutes", "shoulders"], "Play a game or run drills with jumps, sprints and quick turns."),
    ("Tennis", ["shoulders", "forearms", "quadriceps", "calves"], "Play a match or rally, moving to every ball."),
]


def category(x):
    if x["category"] == "cardio":
        return "cardio"
    equipment = x["equipment"]
    if equipment == "body only":
        return "calisthenics"
    if x["category"] == "plyometrics" and equipment in (None, "other"):
        return "calisthenics"
    if CALISTHENICS_NAMES.search(x["name"]) and equipment in (None, "other") and "weighted" not in x["name"].lower():
        return "calisthenics"
    return "strength"


def main(source, target):
    rows = json.load(open(source, encoding="utf-8"))
    out = []
    for x in rows:
        if x["category"] == "stretching":
            continue
        out.append({
            "id": x["id"],
            "name": x["name"],
            "category": category(x),
            "equipment": x["equipment"],
            "level": x["level"],
            "primary": x["primaryMuscles"],
            "secondary": x["secondaryMuscles"],
            "instructions": x["instructions"],
            "images": x["images"],
        })
    for name, muscles, how in EXTRA_CARDIO:
        out.append({
            "id": "fittrack-" + name.lower().replace(" ", "-"),
            "name": name,
            "category": "cardio",
            "equipment": None,
            "level": "beginner",
            "primary": muscles[:2],
            "secondary": muscles[2:],
            "instructions": [how],
            "images": [],
        })
    out.sort(key=lambda e: e["name"].lower())
    with open(target, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    counts = {}
    for e in out:
        counts[e["category"]] = counts.get(e["category"], 0) + 1
    print(len(out), counts)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
