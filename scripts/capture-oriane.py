import json
import os
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def post(path, body):
    req = Request(
        f"https://connect.oriane.xyz/rest/{path}",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {os.environ['ORIANE_API_KEY']}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urlopen(req, timeout=60) as response:
            return json.load(response)
    except HTTPError as error:
        raise SystemExit(f"Oriane returned HTTP {error.code}: {error.read().decode()}") from None


storyline = "Launch a pistachio-kataifi chocolate bar in Dubai with food creators who make craveable chocolate break and taste-test videos."
plan = {
    "category": "Confectionery",
    "audience": "Dubai foodies and dessert lovers",
    "tone": "Playful, sensory, and indulgent",
    "spokenKeywords": ["Dubai chocolate", "pistachio kunafa", "pistachio kataifi", "Dubai chocolate bar"],
    "hashtags": ["dubaichocolate", "dubaichocolatebar", "pistachiokunafa"],
    "visualDescription": "Dubai chocolate, pistachio cream and crispy kataifi inside a thick milk chocolate bar, closeup breaking it open",
    "followerRange": {"min": 3000, "max": 1500000},
}
asset = post("assets", {"type": "text", "text": plan["visualDescription"]})
request = {
    "operator": "and",
    "filters": {
        "format": {"includes": ["video"]},
        "profileFollowersCount": plan["followerRange"],
    },
    "queries": [{
        "operator": "or",
        "queries": [
            {"name": "visual", "operator": "and", "filters": {
                "visualSimilarity": {"includes": {"values": [{"assetId": asset["data"]["id"], "minScore": 0.31}]}},
            }},
            {"name": "transcript", "operator": "and", "filters": {
                "transcript": {"includesExactly": {"values": plan["spokenKeywords"]}},
            }},
            {"name": "caption", "operator": "or", "filters": {
                "caption": {"includesExactly": {"values": plan["spokenKeywords"]}},
                "hashtags": {"exactMatch": {"values": plan["hashtags"]}},
            }},
        ],
    }, {
        "operator": "or",
        "filters": {
            "caption": {"includesExactly": {"values": plan["spokenKeywords"]}},
            "transcript": {"includesExactly": {"values": plan["spokenKeywords"]}},
            "hashtags": {"exactMatch": {"values": plan["hashtags"]}},
        },
    }],
}
search = post("contents/search?limit=36&projection=default&sort=transcriptRelevance,visualSimilarity,viewsCount", request)
results = search["data"]["results"]
if not results:
    raise SystemExit("Oriane returned no results; fixture not written.")

for result in results:
    for key in ("profileEmails", "profileLocationCompleteAddress", "profileLocationLatitude", "profileLocationLongitude",
                "locationAddress", "locationCompleteAddress", "locationCoordinates"):
        result.pop(key, None)

fixture = {"storyline": storyline, "plan": plan, "search": search}
target = Path(__file__).resolve().parents[1] / "fixtures" / "dubai-chocolate.json"
target.write_text(json.dumps(fixture, ensure_ascii=False, indent=2) + "\n")
print(f"Oriane returned {len(results)} videos from {len({(r['platform'], r['profileHandle']) for r in results})} creators")
