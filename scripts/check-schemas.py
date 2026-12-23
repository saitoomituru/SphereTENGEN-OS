"""任意の追加検査。jsonschema 4系を使って配布用の二つのスキーマを検査する。"""
import json
from pathlib import Path

from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads((root / path).read_text(encoding="utf-8"))


def validator(name):
    schema = read(f"profiles/{name}.schema.json")
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


driver = validator("vrem-lx")
for event in read("fixtures/watch.json"):
    if event["port"] == "driver":
        payload = event["payload"]
        if payload["adapter"] == "VREML1":
            if driver.is_valid(payload):
                raise ValueError("旧VREML1の互換性を仮定できません")
        else:
            driver.validate(payload)

trion = validator("trion")
fact = read("fixtures/trion.json")
trion.validate(fact)
fact["ψ"]["normativeState"]["scope"] = "public"
if trion.is_valid(fact):
    raise ValueError("外部scopeを許可できません")
print("vrem-lx / trion: pass")
