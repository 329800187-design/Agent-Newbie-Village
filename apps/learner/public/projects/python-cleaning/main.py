import csv
import io
import json

rows = list(csv.DictReader(io.StringIO(input["csv"])))
seen = set()
cleaned = []
warnings = []
for row_number, row in enumerate(rows, start=2):
    order_id = row["order_id"].strip()
    amount_text = row["amount"].strip()
    if not order_id:
        warnings.append({"row": row_number, "code": "ORDER_ID_MISSING"})
        continue
    if order_id in seen:
        warnings.append({"row": row_number, "code": "DUPLICATE_ORDER_ID", "order_id": order_id})
        continue
    try:
        amount = float(amount_text)
    except ValueError:
        warnings.append({"row": row_number, "code": "AMOUNT_INVALID", "value": amount_text})
        continue
    seen.add(order_id)
    cleaned.append({"order_id": order_id, "amount": amount})

summary = {"count": len(cleaned), "total": round(sum(item["amount"] for item in cleaned), 2), "warning_count": len(warnings)}
print(json.dumps({"cleaned": cleaned, "summary": summary, "warnings": warnings}, sort_keys=True, separators=(",", ":")))
