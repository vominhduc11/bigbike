"""Compare an all-status catalog CSV exported before PRODUCT_RULE_023 with the new display."""

import argparse
import csv
import json
from decimal import Decimal, ROUND_HALF_UP

REQUIRED_COLUMNS = {"id", "sku", "slug", "name_vi", "publish_status", "retail_price", "sale_price", "variants_json"}
FIELDS = [
    "Nguồn", "ID sản phẩm", "SKU sản phẩm", "Sản phẩm", "Đường dẫn", "Trạng thái",
    "Nhóm cần duyệt", "Giá hiển thị trước", "Giá hiển thị sau", "Giá niêm yết áp dụng sau",
    "Giảm trước (%)", "Giảm sau (%)", "Số lựa chọn chép giá", "Lựa chọn thiếu giá",
    "Chênh lệch giá tính tiền theo SKU",
]


def amount(value):
    return None if value in (None, "") else Decimal(str(value))


def positive(value):
    return value is not None and value > 0


def effective(pair):
    retail, sale = pair
    if not positive(retail):
        return None, None
    if positive(sale) and sale < retail:
        discount = ((retail - sale) * 100 / retail).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
        return sale, int(discount)
    return retail, None


def original_charge(pair):
    retail, sale = pair
    return retail if sale is None else sale


def price_text(value):
    if value is None:
        return "—"
    return format(value, "f").rstrip("0").rstrip(".") if "." in format(value, "f") else str(value)


def choice_info(raw, parent):
    own = (amount(raw["retailPrice"]), amount(raw["salePrice"]))
    inherited = own[0] is None and positive(parent[0])
    previous_pair = parent if own[0] is None else own
    new_pair = parent if inherited else own
    current, discount = effective(new_pair)
    return {
        "sku": raw.get("sku") or raw["id"], "available": raw["isAvailable"],
        "id": raw["id"], "retail": new_pair[0], "current": current,
        "discount": discount, "old_charge": original_charge(previous_pair),
        "inherited": inherited,
    }


def project(row, source):
    raw_choices = json.loads(row["variants_json"] or "[]", parse_float=Decimal)
    if not raw_choices:
        return None
    if any(not isinstance(choice["isAvailable"], bool) for choice in raw_choices):
        raise ValueError(f"Thiếu tình trạng tồn kho của lựa chọn: {row['id']}")

    parent = (amount(row["retail_price"]), amount(row["sale_price"]))
    old_price, old_discount = effective(parent)
    choices = [choice_info(choice, parent) for choice in raw_choices]
    eligible = [choice for choice in choices if choice["available"]] or choices
    eligible = sorted(
        (choice for choice in eligible if choice["current"] is not None),
        key=lambda choice: (choice["current"], choice["id"]),
    )
    minimum = eligible[0]["current"] if eligible else None
    maximum = eligible[-1]["current"] if eligible else None
    discounts = {choice["discount"] for choice in eligible}
    common_discount = next(iter(discounts)) if len(discounts) == 1 else None
    missing = [choice["sku"] for choice in choices if not positive(choice["retail"])]
    changed_charge = [
        f"{choice['sku']}: {price_text(choice['old_charge'])} → {price_text(choice['current'])}"
        for choice in choices if choice["old_charge"] != choice["current"]
    ]
    inherited_count = sum(choice["inherited"] for choice in choices)

    groups = []
    if minimum != maximum:
        groups.append("1. Hiện khoảng giá")
    if common_discount and not old_discount:
        groups.append("2. Mới hiện khuyến mãi")
    if old_discount and not common_discount:
        groups.append("3. Mất nhãn giảm giá")
    if len(missing) == len(choices):
        groups.append("4. Không có lựa chọn nào có giá")
    if (minimum is not None and minimum == maximum and minimum != old_price) or (
        old_discount and common_discount and old_discount != common_discount
    ) or (minimum is None and len(missing) != len(choices)):
        groups.append("5. Thay đổi hiển thị khác")
    if missing and len(missing) != len(choices):
        groups.append("Thiếu giá một phần")
    if changed_charge:
        groups.append("Cần duyệt tiền tính lại")
    if not groups and not inherited_count:
        return None
    if not groups:
        groups.append("Chép giá, giữ nguyên hiển thị và giá tính tiền")
    retail = sorted({choice["retail"] for choice in eligible})
    return dict(zip(FIELDS, [
        source, row["id"], row["sku"], row["name_vi"], row["slug"], row["publish_status"],
        " | ".join(groups), price_text(old_price), price_text(minimum) if minimum == maximum
        else f"{price_text(minimum)} – {price_text(maximum)}",
        " | ".join(map(price_text, retail)), old_discount, common_discount, inherited_count,
        " | ".join(missing), " | ".join(changed_charge),
    ], strict=True))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", help="CSV đầy đủ từ trang quản trị trước khi chạy V1103")
    parser.add_argument("report", help="Đường dẫn CSV kết quả")
    parser.add_argument("--source", required=True, help="Tên nguồn và ngày trích xuất, ghi rõ nếu là bản cũ")
    args = parser.parse_args()
    with open(args.catalog, encoding="utf-8-sig", newline="") as file:
        rows = csv.DictReader(file)
        missing = REQUIRED_COLUMNS - set(rows.fieldnames or ())
        if missing:
            parser.error("Thiếu cột: " + ", ".join(sorted(missing)))
        report = [result for row in rows if (result := project(row, args.source))]
    report.sort(key=lambda row: (row["Trạng thái"] != "PUBLISHED", row["Sản phẩm"].casefold(), row["ID sản phẩm"]))
    with open(args.report, "w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(report)
    print(f"Đã ghi {len(report)} sản phẩm — {args.report}")


if __name__ == "__main__":
    main()
