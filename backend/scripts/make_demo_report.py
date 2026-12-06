"""Build a plausible demo chat and run the engine on it.

Usage: python backend/scripts/make_demo_report.py [--messages N] [--export-only] [--group]

Writes the §6.3 report JSON to frontend/src/test/fixtures/report.json and
frontend/public/demo-report.json (with --group: a 9-member group chat to
frontend/src/test/fixtures/group-report.json and frontend/public/demo-group-report.json). With --export-only prints the raw Telegram
export JSON to stdout instead (for load tests) and analyzes nothing.
Deterministic: all randomness comes from a fixed seed.
"""
import argparse
import io
import json
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

A, B = "user1", "user2"
NAMES = {A: "Бакыт", B: "Айгуль"}
START = datetime(2024, 3, 1)
DAYS = 183
SLANG = "кринж"

RU = ["привет", "как дела", "что делаешь сегодня", "я дома", "давай созвонимся вечером",
      "ты уже поела", "иду с работы", "купи хлеба пожалуйста", "смотрела новый сериал",
      "завтра встретимся", "очень устал сегодня", "ладно, договорились", "скучаю по тебе",
      "погода ужасная", "приготовил ужин", "посмотри что нашёл", "спасибо большое",
      "люблю тебя", "прости меня", "ЭТО ЖЕ ЛУЧШЕЕ!!!", "ну не знаю...", "ну и день был", "спокойной ночи", "доброе утро", "что на выходных делаем"]
KY = ["салам", "кандайсың", "эмне кылып жатасың", "бүгүн иштедим", "жакшы болду",
      "рахмат сага", "кечинде чалам", "үйдөмүн азыр", "эртең жолугабыз", "сагындым сени",
      "уктап калдым", "тамак жасадым", "жакшы түн", "таң эрте турдум"]
EN = ["ok", "see you soon", "nice one", "thank you", "let me know", "on my way",
      "good morning", "call me later", "that is so funny", "sounds good"]
LAUGH = ["ахах", "хахаха", "ахахах очень смешно", "кулдүм", "lol", "😂😂", "🤣"]
EMOJI = ["😂", "❤", "😍", "🔥", "👍", "😘", "🥺", "😅"]
REACT = ["❤", "👍", "😂", "🔥", "😍"]
STICKERS = ["😂", "❤", "😴", "🥰", "😎"]
PERSONAL = {A: ["кароче", "братан", "го"], B: ["жаным", "ой", "капец"]}
AFFECTION = ["люблю тебя ❤", "скучаю по тебе", "сагындым сени", "целую 😘", "ты лучшая"]
# Reply-gap pools (seconds): Aigul answers fast, Bakyt slower with a long tail.
GAPS = {A: [90, 240, 400, 480, 600, 600, 900, 1500, 3600, 7200],
        B: [10, 20, 30, 45, 60, 60, 90, 120, 240, 900]}
FWD = {A: ["Новости KG", "Мемы дня"], B: ["Рецепты", "Кино и сериалы", "Мемы дня"]}
LINKS = ["https://youtube.com/watch?v=abc", "https://instagram.com/p/xyz",
         "https://www.tiktok.com/@a/video/1", "https://news.example.org/story"]


def build_export(total: int, seed: int = 42) -> bytes:
    rng = random.Random(seed)
    msgs: list[dict] = []
    counter = [0]

    def add(author, ts, text="", **extra):
        counter[0] += 1
        m = {"id": counter[0], "type": "message", "date": ts.isoformat(timespec="seconds"),
             "from": NAMES[author], "from_id": author, "text": text, **extra}
        msgs.append(m)
        return m

    def other(a):
        return B if a == A else A

    def text_for(author, day):
        r = rng.random()
        if r < 0.55:
            t = rng.choice(RU)
        elif r < 0.75:
            t = rng.choice(KY)
        elif r < 0.85:
            t = rng.choice(EN)
        elif r < 0.93:
            t = rng.choice(LAUGH)
        else:
            t = rng.choice(RU) + " " + rng.choice(EMOJI)
        if author == B and rng.random() < 0.12:
            t = rng.choice(LAUGH)  # Aigul laughs more
        if author == A and rng.random() < 0.10:
            t += " " + rng.choice(EMOJI) + rng.choice(EMOJI)  # Bakyt uses emoji
        if rng.random() < 0.15:
            t += " " + rng.choice(EMOJI)
        if rng.random() < 0.07:
            t += " " + rng.choice(PERSONAL[author])
        if rng.random() < (0.05 if author == B else 0.015):
            t = rng.choice(AFFECTION)
        # Contagious slang: Bakyt coins it early, Aigul adopts it much later.
        if author == A and rng.random() < 0.06:
            t += " " + SLANG
        if author == B and day >= 45 and rng.random() < 0.05:
            t += " " + SLANG
        return t

    per_day = total / DAYS * 1.25  # compensates for quiet days
    for day in range(DAYS):
        n_today = max(0, int(rng.gauss(per_day, per_day * 0.6)))
        if day % 17 in (5, 6, 7):  # quiet stretches -> pauses and returns
            n_today = 0
        if day % 11 == 3:
            n_today = int(n_today * 2.2)  # busy days -> records
        if n_today == 0:
            continue
        first = B if rng.random() < 0.68 else A  # Aigul starts most chats
        # one to three sessions per day
        sessions = rng.choice([1, 1, 2, 3])
        per_session = max(1, n_today // sessions)
        hours = sorted(rng.sample(range(8, 23), sessions))
        if first == A and rng.random() < 0.35:  # Bakyt is the night owl
            hours[0] = rng.choice([0, 1, 2, 3, 23])
            hours.sort()
        elif rng.random() < 0.03:
            hours[0] = rng.choice([0, 1, 2, 3])  # night chat
            hours.sort()
        for si, h in enumerate(hours):
            ts = START + timedelta(days=day, hours=h, minutes=rng.randrange(60))
            author = first if si == 0 else rng.choice([A, B])
            last_id = None
            for _ in range(per_session):
                if rng.random() < 0.7:
                    author = other(author)
                if ts.hour < 5 and rng.random() < 0.6:
                    author = A  # Bakyt dominates night chats
                ts += timedelta(seconds=rng.choice(GAPS[author]))
                r = rng.random()
                extra: dict = {}
                text = ""
                vr = 0.09 if author == B else 0.02
                sr = 0.12 if author == B else 0.01
                if r < vr:
                    extra = {"media_type": "voice_message", "duration_seconds": rng.randrange(3, 90)}
                elif r < vr + 0.02:
                    extra = {"media_type": "video_message", "duration_seconds": rng.randrange(3, 40)}
                elif r < vr + 0.02 + sr:
                    extra = {"media_type": "sticker", "sticker_emoji": rng.choice(STICKERS)}
                elif r < vr + sr + 0.04:
                    extra = {"media_type": "animation"}
                elif r < vr + sr + 0.08:
                    extra = {"photo": "photos/p.jpg"}
                elif r < vr + sr + 0.10:
                    url = rng.choice(LINKS)
                    text = [rng.choice(RU) + " ", {"type": "link", "text": url}]
                    extra = {"text_entities": [{"type": "link", "text": url}]}
                else:
                    text = text_for(author, day)
                if text and rng.random() < 0.02:
                    extra["forwarded_from"] = rng.choice(FWD[author])
                if last_id and rng.random() < 0.10:
                    extra["reply_to_message_id"] = last_id
                if rng.random() < 0.03:
                    extra["edited"] = ts.isoformat(timespec="seconds")
                if rng.random() < 0.12:
                    emo = rng.choice(REACT)
                    extra["reactions"] = [{"type": "emoji", "emoji": emo, "count": 1, "recent": [
                        {"from": NAMES[other(author)], "from_id": other(author),
                         "date": (ts + timedelta(minutes=1)).isoformat(timespec="seconds")}]}]
                m = add(author, ts, text, **extra)
                last_id = m["id"]
        # calls: roughly every third day
        if day % 3 == 0:
            caller = A if rng.random() < 0.7 else B
            cts = START + timedelta(days=day, hours=rng.randrange(9, 23), minutes=rng.randrange(60))
            missed = rng.random() < 0.3
            counter[0] += 1
            msgs.append({
                "id": counter[0], "type": "service", "date": cts.isoformat(timespec="seconds"),
                "actor": NAMES[caller], "actor_id": caller, "action": "phone_call",
                "duration_seconds": 0 if missed else rng.randrange(30, 3000),
                "discard_reason": "missed" if missed else "hangup"})
    # Ids are unique and increasing in creation order; the parser sorts by time itself.
    return json.dumps({"name": "Айгуль", "type": "personal_chat", "id": 123456789,
                       "messages": msgs}, ensure_ascii=False).encode()


GROUP = {  # id: (name, activity weight, laugh rate, voice rate)
    "g1": ("Нурлан", 9, 0.05, 0.02), "g2": ("Алина", 8, 0.18, 0.03), "g3": ("Эрлан", 6, 0.06, 0.10),
    "g4": ("Жибек", 5, 0.20, 0.01), "g5": ("Тимур", 4, 0.04, 0.01), "g6": ("Адина", 3, 0.12, 0.05),
    "g7": ("Азамат", 2, 0.03, 0.00), "g8": ("Мээрим", 1.5, 0.10, 0.02), "g9": ("Данияр", 0.6, 0.02, 0.00),
}
# Who answers whom more often: friendships make the interaction map interesting.
BUDDIES = {"g1": ["g2", "g3"], "g2": ["g1", "g4"], "g3": ["g1", "g5"], "g4": ["g2", "g6"],
           "g5": ["g3"], "g6": ["g4", "g8"], "g7": ["g1"], "g8": ["g6"], "g9": ["g1"]}
GROUP_TALK = ["кто сегодня свободен", "го в кино в субботу", "я за", "я пас", "скиньте фотки",
              "кто будет на дне рождения", "во сколько собираемся",
              "ахаха это было легендарно", "кто взял ключи", "давайте скинемся", "сколько с меня",
              "салам баарына", "ким барат", "эртең жолугабыз", "кайда жолугабыз", "ок", "+",
              "ну вы даёте", "это лучшее что я видел", "кароче я дома", "го", "согласен", "не могу сегодня"]


def build_group_export(total: int, seed: int = 7) -> bytes:
    rng = random.Random(seed)
    ids = list(GROUP)
    weights = [GROUP[g][1] for g in ids]
    msgs: list[dict] = []
    counter = 0
    per_day = total / DAYS * 1.2
    for day in range(DAYS):
        n_today = max(0, int(rng.gauss(per_day, per_day * 0.7)))
        if day % 23 in (9, 10, 11):
            n_today = 0
        ts = START + timedelta(days=day, hours=rng.randrange(9, 20), minutes=rng.randrange(60))
        prev: dict | None = None
        for _ in range(n_today):
            if prev and rng.random() < 0.55:
                author = rng.choice(BUDDIES[prev["from_id"]])
            else:
                author = rng.choices(ids, weights)[0]
            name, _, laugh, voice = GROUP[author]
            ts += timedelta(seconds=rng.choice([15, 40, 90, 180, 600, 1800, 5400]))
            counter += 1
            m = {"id": counter, "type": "message", "date": ts.isoformat(timespec="seconds"),
                 "from": name, "from_id": author}
            if rng.random() < voice:
                m.update(text="", media_type="voice_message", duration_seconds=rng.randrange(3, 60))
            elif rng.random() < laugh:
                m["text"] = rng.choice(LAUGH)
            else:
                m["text"] = rng.choice(GROUP_TALK) + (" " + rng.choice(EMOJI) if rng.random() < 0.2 else "")
                # Contagious slang: Alina coins it, the others pick it up later.
                if author == "g2" and rng.random() < 0.08 or author != "g2" and day > 50 and rng.random() < 0.03:
                    m["text"] += " " + SLANG
            if prev and prev["from_id"] != author and rng.random() < 0.3:
                m["reply_to_message_id"] = prev["id"]
            if rng.random() < 0.2:
                givers = rng.sample([g for g in ids if g != author], rng.randint(1, 3))
                m["reactions"] = [{"type": "emoji", "emoji": rng.choice(REACT), "count": len(givers), "recent": [
                    {"from": GROUP[g][0], "from_id": g, "date": (ts + timedelta(minutes=2)).isoformat(timespec="seconds")}
                    for g in givers]}]
            msgs.append(m)
            prev = m
    return json.dumps({"name": "Друзья ✌️", "type": "private_supergroup", "id": 987654321,
                       "messages": msgs}, ensure_ascii=False).encode()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--messages", type=int, default=3000)
    ap.add_argument("--export-only", action="store_true")
    ap.add_argument("--group", action="store_true")
    args = ap.parse_args()
    raw = build_group_export(args.messages) if args.group else build_export(args.messages)
    if args.export_only:
        sys.stdout.write(raw.decode())
        return
    from engine import parse_export, run_all
    report = run_all(parse_export(io.BytesIO(raw)))
    out = json.dumps(report, ensure_ascii=False, indent=2)
    targets = (("frontend/src/test/fixtures/group-report.json", "frontend/public/demo-group-report.json")
               if args.group else ("frontend/src/test/fixtures/report.json", "frontend/public/demo-report.json"))
    for rel in targets:
        p = ROOT / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(out + "\n", encoding="utf-8")
        print("wrote", p)


if __name__ == "__main__":
    main()
