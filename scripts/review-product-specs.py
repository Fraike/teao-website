"""Apply the Dec 15 product review to one explicit SQLite file. Dry run by default."""
import argparse
import json
import os
import re
import sqlite3
import time
from pathlib import Path

# Previous international diameter, reviewed primary dimension (mm).
SIZES = {
    "RD-10": ("15", "13"), "RD-T008": ("10.5", "10.4"),
    "RD-T013B": ("12.0", "12.9"), "RD-T021": ("15", "10.4"),
    "RD-T022": ("14.95", "10.4"), "RD-T010": ("14.9", "10.4"),
    "RD-T025": ("14.9", "10.4"), "RD-T036": ("22", "16.25"),
    "RD-T039": ("15", "10.4"), "RD-T001": ("10.1", "7.8"),
    "RD-T002": ("10.1", "7.8"), "RD-T003": ("10.2", "7.2"),
    "RD-T009": ("14.9", "14.4"), "RD-T015B": ("15", "27.5"),
    "RD-T023": ("14.85", "10.4"), "RD-T024": ("14.9", "10.4"),
    "RD-T028": ("15", "10.4"), "RD-T029": ("11", "10.4"),
    "RD-T040": ("14.9", "10.4"),
}
# Retain only housing dimensions identifiable on the reviewed drawings.
HOUSING = {"RD-T001", "RD-T002", "RD-T003", "RD-T009", "RD-T010",
           "RD-T015B", "RD-T023", "RD-T024", "RD-T025", "RD-T028",
           "RD-T029", "RD-T036", "RD-T039", "RD-T040"}
FORCES = {
    "RD-09": ("3.5N", "3.5 N"), "RD-12": ("5N", "5–8 N"),
    "RD-13": ("6N", "6–12 N"), "RD-18": ("9N", "9–12 N"),
    "RD-T180": ("12 N", "12 N"), "RD-T180A": ("8–12 N", "8–12 N"),
    "RD-T181": ("13 N", "13 N"), "RD-T182": ("13 N", "13 N"),
}


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def require(ok, model):
    if not ok:
        raise ValueError(f"{model}: unexpected source data, review before applying")


# Domestic catalog identifiers include the original whitespace and combined listing.
CN_MODULES = {
    "RD-10": ("0.8", "1.0"),
    "RD- T019": ("0.8", "0.5"),
    "RD-T036": ("1.25", "1.0"),
    "RD-T068 / RD-v068": ("0.8", "1.05"),
}


def dimensions(row, domestic):
    model = row["model"]
    specs = json.loads(row["specifications"])
    if domestic:
        if model == "RD-T017":
            items = [x for x in specs if x["label"] in ("模数", "内径")]
            require(len(items) == 1 and items[0]["value"] == "φ3.3", model)
            items[0]["label"] = "内径"
        else:
            old, new = CN_MODULES[model]
            items = [x for x in specs if x["label"] == "模数"]
            require(len(items) == 1 and items[0]["value"] in (old, new), model)
            items[0]["value"] = new
        if model == "RD-10":
            items = [x for x in specs if x["label"] == "尺寸"]
            require(len(items) == 1 and items[0]["value"] in ("Φ10.4", "Φ13"), model)
            items[0]["value"] = "Φ13"
            for item in specs:
                if item == {"label": "压力角", "value": "20°c"}:
                    item["value"] = "20°"
    else:
        old, new = SIZES[model]
        if model == "RD-T015B":
            require(specs.get("尺寸", "φ15") == "φ15" and
                    specs.get("Overall Width", "27.5 mm") == "27.5 mm", model)
            specs.pop("尺寸", None)
            specs["Overall Width"] = "27.5 mm"
        else:
            require(specs.get("尺寸") in ("φ" + old, "φ" + new), model)
            specs["尺寸"] = "φ" + new
        if model in HOUSING:
            require(specs.get("Housing Diameter", old + " mm") == old + " mm", model)
            specs["Housing Diameter"] = old + " mm"
    return {"specifications": encode(specs)} if specs != json.loads(row["specifications"]) else {}


def copy_fields(row, model, locale):
    previous, value = FORCES[model]
    old = row["summary"]
    summary = {"en": "Operating Force", "ja": "操作力", "de": "Betätigungskraft"}[locale] + ": " + value
    if old == summary:
        return {}
    if model == "RD-09" and old and old.endswith(": 6 N"):
        previous = "6 N"
    require(old and old.endswith(": " + previous) and old.split(":")[0] in
            ("Torque", "Operating Force", "操作力", "動作力", "トルク", "Betriebskraft", "Betätigungskraft", "Drehmoment"), model)
    features = json.loads(row["features"] or "[]")
    for i, feature in enumerate(features):
        if feature == old:
            features[i] = summary
        elif re.fullmatch(r"(?:Hard Torque|Hard Force|ハードトルク|硬質トルク|硬さ力|Hartes Drehmoment|Hartdrehmoment|Festes Drehmoment|Festdrehmoment|Härtekraft|Harte Kraft|硬力): [0-9.]+", feature):
            label = {"en": "Press Force", "ja": "押圧力", "de": "Druckkraft"}[locale]
            features[i] = label + ": " + feature.split(": ")[1] + " N"
    return {"summary": summary, "features": encode(features),
            "seo_description": row["seo_description"] and row["seo_description"].replace(old, summary)}


def domestic_force(row):
    specs = json.loads(row["specifications"])
    force = json.loads(row["force"])
    items = [x for x in specs if x["label"] == "操作力"]
    require(len(items) == 1 and items[0]["value"] in ("6 N", "3.5 N")
            and force["unit"] == "N" and force["min"] == force["max"] in (6, 3.5), "RD-09")
    items[0]["value"] = "3.5 N"
    force.update(min=3.5, max=3.5)
    patch = {"force": encode(force), "specifications": encode(specs)}
    for field in ("summary", "description"):
        if row[field]:
            patch[field] = row[field].replace("操作力 6 N", "操作力 3.5 N")
    return patch


# Imported labels that slipped into the material column. Do not infer a polymer.
INVALID_PAIRS = {("Metal", "按压力"), ("Metal", "总高"), ("Metal", "轴芯"),
                 ("Gear", "阻尼器"), ("Clip", "固定")}


def changes(db, domestic):
    for model in ([*CN_MODULES, "RD-T017", "RD-09"] if domestic else [*SIZES, *FORCES]):
        rows = db.execute("SELECT * FROM products WHERE model=? AND is_active=1", (model,)).fetchall()
        require(len(rows) == 1, model)
        row = rows[0]
        require(("path" in row.keys()) == domestic, model)
        if domestic and model == "RD-09":
            patch = domestic_force(row)
        elif domestic or model in SIZES:
            patch = dimensions(row, domestic)
        else:
            previous, value = FORCES[model]
            allowed = {None, "", previous, value}
            if model == "RD-09":
                allowed.add("6 N")
            require(row["force_range"] in allowed, model)
            spec = json.loads(row["specifications"])
            if model == "RD-09" and spec.get("操作力") == "6 N":
                spec["操作力"] = value
            require((spec.get("操作力") or spec.get("Force", "")).replace("~", "–") == value, model)
            patch = copy_fields(row, model, "en")
            if model == "RD-09":
                patch["specifications"] = encode(spec)
            patch["force_range"] = value
            if row["torque"]:
                torque = json.loads(row["torque"])
                require(torque["unit"] == "N" and [torque["min"], torque["max"]] ==
                        [int(value[:-2].split("–")[i]) for i in (0, -1)], model)
                patch["torque"] = None
            for tr in db.execute("SELECT * FROM product_translations WHERE product_id=? AND locale IN ('ja','de')", (row["id"],)):
                translated = copy_fields(tr, model, tr["locale"])
                if translated:
                    yield "product_translations", tr["id"], translated
        if any(row[k] != v for k, v in patch.items()):
            yield "products", row["id"], patch


    if not domestic:
        for row in db.execute("SELECT id, materials FROM products WHERE is_active=1 AND materials IS NOT NULL"):
            materials = json.loads(row["materials"] or "[]")
            clean = [x for x in materials if (x["part"], x["material"]) not in INVALID_PAIRS]
            if clean != materials:
                yield "products", row["id"], {"materials": encode(clean)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", choices=["cn", "international"])
    parser.add_argument("db", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    path = args.db.resolve(strict=True)
    os.umask(0o077)
    with sqlite3.connect(path.as_uri() + ("?mode=rw" if args.apply else "?mode=ro"), uri=True) as db:
        db.row_factory = sqlite3.Row
        db.execute("BEGIN IMMEDIATE" if args.apply else "BEGIN")
        pending = list(changes(db, args.site == "cn"))
        print(args.site, len(pending), "pending rows")
        if not pending or not args.apply:
            return
        backup = path.with_name(path.name + f".before-specs-{time.time_ns()}" + (".db.bak" if args.site == "cn" else ".backup"))
        with sqlite3.connect(path.as_uri() + "?mode=ro", uri=True) as source, sqlite3.connect(backup) as target:
            source.backup(target)
        print("Backup:", backup)
        for table, key, patch in pending:
            fields = ", ".join(f"{k}=?" for k in patch)
            db.execute(f"UPDATE {table} SET {fields}, updated_at=? WHERE id=?",
                       (*patch.values(), int(time.time()), key))
        if list(changes(db, args.site == "cn")):
            raise ValueError("Verification failed")


if __name__ == "__main__":
    main()
