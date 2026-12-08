from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
items = json.loads((ROOT / "src/templates.json").read_text(encoding="utf-8"))
expected = {
    *(f"ME{i:02d}" for i in range(1, 9)), *(f"GE{i:02d}" for i in range(1, 8)),
    *(f"NE{i:02d}" for i in range(1, 9)), *(f"SE{i:02d}" for i in range(1, 8)),
    *(f"MW{i:02d}" for i in range(1, 9)), *(f"GW{i:02d}" for i in range(1, 8)),
    *(f"NW{i:02d}" for i in range(1, 9)), *(f"SW{i:02d}" for i in range(1, 8)),
}
expected_names = {
    "ME01": "Royal Sakharpuda", "ME02": "Peshwai Prem", "ME03": "Mangalsutra Moments", "ME04": "Lotus of Peace",
    "ME05": "Bodhi Blessings", "ME06": "Noor Engagement", "ME07": "Moonlight Promise", "ME08": "Sacred Togetherness",
    "GE01": "Bandhani Love", "GE02": "Patola Royal Promise", "GE03": "Garba of Love", "GE04": "Lotus Harmony",
    "GE05": "Noor-e-Ishq", "GE06": "Crescent Celebration", "GE07": "Forever in Grace",
    "NE01": "Rajwada Romance", "NE02": "Phoolon Ki Rasam", "NE03": "Shubh Milan", "NE04": "Buddhist Harmony",
    "NE05": "Dhamma Lotus", "NE06": "Royal Nikah", "NE07": "Chand Mubarak", "NE08": "Eternal Vows",
    "SE01": "Kalyana Beginnings", "SE02": "Kolam of Love", "SE03": "Deepam Promise", "SE04": "Lotus of Compassion",
    "SE05": "Peaceful Union", "SE06": "Nikah-e-Noor", "SE07": "Sacred Promise",
    "MW01": "Peshwai Vivah", "MW02": "Paithani Lagna", "MW03": "Antarpat Ceremony", "MW04": "Mangal Ashtak",
    "MW05": "Buddha Vivah", "MW06": "Dhamma Celebration", "MW07": "Royal Nikah", "MW08": "Sacred Matrimony",
    "GW01": "Patola Vivah", "GW02": "Gujarati Mandap", "GW03": "Saat Phera", "GW04": "Lotus of Dhamma",
    "GW05": "Nikah Celebration", "GW06": "Noor Wedding", "GW07": "Sacred Wedding Grace",
    "NW01": "Royal Rajwada Vivah", "NW02": "Phulkari Shaadi", "NW03": "Mehendi Dreams", "NW04": "Buddhist Wedding Blessings",
    "NW05": "Peaceful Union", "NW06": "Royal Nikah Nama", "NW07": "Chand & Sitare", "NW08": "Forever in Faith",
    "SW01": "Tamil Kalyanam", "SW02": "Kerala Thalikettu", "SW03": "Telugu Pelli", "SW04": "Lotus of Dhamma",
    "SW05": "Bodhi Wedding", "SW06": "Nikah Celebration", "SW07": "Sacred Church Wedding",
}
ids = [item["id"] for item in items]
assert len(items) == 60, f"Expected 60 templates, got {len(items)}"
assert len(ids) == len(set(ids)) == 60, "Template IDs must be unique"
assert set(ids) == expected, f"Collection IDs differ: missing={sorted(expected-set(ids))}; extra={sorted(set(ids)-expected)}"
actual_names = {item["id"]: item["name"] for item in items}
assert actual_names == expected_names, f"Template names changed: {[(key, actual_names.get(key), value) for key, value in expected_names.items() if actual_names.get(key) != value]}"
expected_community = {}
for religion, ids_for_religion in {
    "Hindu": "ME01 ME02 ME03 GE01 GE02 GE03 NE01 NE02 NE03 SE01 SE02 SE03 MW01 MW02 MW03 MW04 GW01 GW02 GW03 NW01 NW02 NW03 SW01 SW02 SW03",
    "Buddhist": "ME04 ME05 GE04 NE04 NE05 SE04 SE05 MW05 MW06 GW04 NW04 NW05 SW04 SW05",
    "Muslim": "ME06 ME07 GE05 GE06 NE06 NE07 SE06 MW07 GW05 GW06 NW06 NW07 SW06",
    "Christian": "ME08 GE07 NE08 SE07 MW08 GW07 NW08 SW07",
}.items():
    expected_community.update({template_id: religion for template_id in ids_for_religion.split()})
region_by_prefix = {"M": "Maharashtra", "G": "Gujarat", "N": "North India", "S": "South India"}
for item in items:
    assert item["region"] == region_by_prefix[item["id"][0]], f"Wrong region for {item['id']}"
    assert item["occasion"] == ("Engagement" if item["id"][1] == "E" else "Wedding"), f"Wrong occasion for {item['id']}"
    assert item["religion"] == expected_community[item["id"]], f"Wrong community for {item['id']}"
assert Counter(item["occasion"] for item in items) == {"Engagement": 30, "Wedding": 30}
assert Counter(item["region"] for item in items) == {"Maharashtra": 16, "Gujarat": 14, "North India": 16, "South India": 14}
assert {item["id"] for item in items if item["featured"]} == {"ME01", "GE02", "ME04", "MW07"}
required = ["subregion", "palette", "style", "motif", "concept", "research", "openingType", "beats", "interaction", "schedule", "artwork", "languages", "supportedLanguages", "spec", "invitationMessage"]
expected_languages = ["English", "Marathi", "Gujarati", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Urdu", "Bengali", "Assamese"]
for item in items:
    missing = [field for field in required if not item.get(field)]
    assert not missing, f"{item['id']} is missing {missing}"
    assert item["supportedLanguages"] == expected_languages, f"{item['id']} does not support the full initial locale list"
    assert len(item["beats"]) in (4, 5), f"{item['id']} needs a storyboard"
    assert len(item["schedule"]) >= 3, f"{item['id']} needs a timeline"
    assert len(item["spec"]) == 27, f"{item['id']} spec fields changed unexpectedly: {len(item['spec'])}"
    assert len(item["spec"]["qaChecklist"]) >= 5

by_id = {item["id"]: item for item in items}
assert "decorative sugar bowl" in by_id["ME01"]["motif"].lower() and "decorative sugar bowl" in by_id["ME01"]["artwork"].lower(), "ME01 must include the requested original decorative sugar-bowl artwork"
assert all("9 seconds total" in by_id[template_id]["spec"]["animationTiming"] for template_id in ("ME01", "GE02", "ME04", "MW07")), "Flagship animation duration must match implementation"
assert all(by_id[template_id]["spec"]["openingAnimationStoryboard"][0].startswith("0–1.5 s") for template_id in ("ME01", "GE02", "ME04", "MW07")), "Flagship storyboards must start on the supplied 0–9 second timing grid"
assert "only after the family selects it" in " ".join(by_id["MW07"]["beats"]), "MW07 Urdu wordmark must be described as opt-in"

spec = (ROOT / "docs/template-specifications.md").read_text(encoding="utf-8")
for template_id in expected:
    assert f"### {template_id} — " in spec, f"Specification missing {template_id}"
assert spec.count("**Template ID.**") == 60, "Expected 33-point section for every template"
print("QA passed: 60 exact IDs/names and region/community labels; 30/30 occasions; 12 locales per template; 4 flagships; complete per-template specs.")
