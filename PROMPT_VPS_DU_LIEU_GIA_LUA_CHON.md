# Prompt cho VPS: lấy dữ liệu giá thật trước khi đưa bản mới lên web

> Dán toàn bộ file này cho Codex trên VPS, hoặc bảo Codex: "Đọc `PROMPT_VPS_DU_LIEU_GIA_LUA_CHON.md` và làm đúng theo đó".

Bạn đang ở máy chủ chạy web thật của BigBike, thư mục dự án `/root/myproject/bigbike`. Chủ shop không phải lập trình viên: trả lời tiếng Việt có dấu, ngắn, dùng ngôn ngữ kinh doanh.

## Bối cảnh

Bản mã mới đổi cách dùng giá (`PRODUCT_RULE_013`, `PRODUCT_RULE_023` trong `docs/business/BUSINESS_RULES.md`):

- Sản phẩm có từ một lựa chọn (màu, size…) chỉ dùng giá riêng của từng lựa chọn. Trang khách hiện khoảng giá.
- Sản phẩm một kiểu giữ nguyên hai ô giá như cũ.
- Khi bản mới khởi động, bước `V1103__backfill_variant_prices.sql` tự chép giá chung sang các lựa chọn đang trống giá.

Chủ shop phải duyệt danh sách sản phẩm bị đổi cách hiện giá **trước khi** bản mới lên web. Việc của bạn là lập danh sách đó từ dữ liệu thật và diễn tập bước chép giá trên một bản sao tạm.

## Giới hạn bắt buộc

- **Không đưa bản mới lên web.** Không chạy `docker compose build`, `up`, `restart`, `down`, `rm`, `prune`; không khởi động lại dịch vụ nào.
- **Cơ sở dữ liệu thật chỉ được đọc.** Không chạy file V1103 lên đó, không sửa giá sản phẩm.
- Không sửa mã, không sửa `.env.vps`, không commit, không push.
- Không in mật khẩu, khóa, hay thông tin khách hàng và đơn hàng.
- Được tạo đúng một container tạm tên `bigbike-price-rehearsal`, không nối mạng, và phải xóa nó khi xong. Không đụng container khác.
- Gặp điều kiện **DỪNG** thì dừng, báo lại, không tự tìm cách vượt qua.

## Bước 1. Kiểm tra và lấy mã mới

```bash
cd /root/myproject/bigbike
git status --short
git branch --show-current
docker ps --format '{{.Names}}\t{{.Status}}\t{{.Image}}'
free -m
df -h /
```

**DỪNG** nếu: có thay đổi chưa lưu trong thư mục dự án, không ở nhánh `main`, hoặc `bigbike-postgres` không chạy.

```bash
cd /root/myproject/bigbike
git pull --ff-only
git log --oneline -1
ls bigbike-backend/src/main/resources/db/migration/V1103__backfill_variant_prices.sql scripts/ops/report-choice-pricing.py
```

**DỪNG** nếu pull không thành công hoặc thiếu một trong hai file. Lấy mã về không làm web đang chạy thay đổi.

## Bước 2. Trích dữ liệu thật và lập danh sách

Chạy nguyên khối. Phiên đọc dữ liệu đã khóa ở chế độ chỉ đọc.

```bash
# khoi-2
set -euo pipefail
cd /root/myproject/bigbike
OUT=/root/bigbike-gia-lua-chon
mkdir -p "$OUT"; chmod 700 "$OUT"
ro() { docker exec -i -e PGOPTIONS='-c default_transaction_read_only=on' bigbike-postgres sh -c 'psql -X -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"' sh "$@"; }

if [ "$(ro -At -c "SELECT count(*) FROM flyway_schema_history WHERE version = '1103'")" != "0" ]; then
  echo "DUNG: V1103 da co trong co so du lieu that"; exit 1
fi

ro > "$OUT/catalog.csv" <<'SQL'
COPY (
  SELECT p.id, p.sku, p.slug, p.name AS name_vi, p.publish_status, p.retail_price, p.sale_price,
         COALESCE((
           SELECT json_agg(json_build_object(
                    'id', v.id, 'sku', v.sku, 'name', v.name, 'retailPrice', v.retail_price,
                    'salePrice', v.sale_price, 'isAvailable', v.is_available) ORDER BY v.sort_order, v.id)
           FROM product_variants v WHERE v.product_id = p.id
         ), '[]'::json) AS variants_json
  FROM products p
  ORDER BY p.id
) TO STDOUT WITH (FORMAT csv, HEADER true)
SQL

python3 scripts/ops/report-choice-pricing.py "$OUT/catalog.csv" "$OUT/review.csv" --source "Dữ liệu thật $(date '+%d/%m/%Y %H:%M')"

echo "--- Bước dữ liệu trong mã mới mà web thật chưa chạy:"
ro -At -c "SELECT version FROM flyway_schema_history WHERE version IS NOT NULL AND success" | sort > "$OUT/applied.txt"
ls bigbike-backend/src/main/resources/db/migration | sed -nE 's/^V([0-9_]+)__.*/\1/p' | tr _ . | sort > "$OUT/source.txt"
comm -13 "$OUT/applied.txt" "$OUT/source.txt" | sort -V | tr '\n' ' '; echo

echo "--- Giỏ hàng đang mở có sản phẩm cần chọn lại màu/size:"
ro -At <<'SQL'
SELECT count(DISTINCT c.id) || ' giỏ, ' || count(*) || ' dòng hàng'
FROM carts c JOIN cart_items i ON i.cart_id = c.id
WHERE c.status = 'ACTIVE' AND (c.expires_at IS NULL OR c.expires_at > now())
  AND i.product_variant_pk IS NULL
  AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = i.product_pk);
SQL
```

**DỪNG** nếu khối này báo lỗi hoặc báo V1103 đã có. Khi V1103 đã chạy rồi thì dữ liệu "trước khi đổi" không còn đúng nữa.

Sau đó in danh sách để báo cáo:

```bash
# khoi-2b
python3 - /root/bigbike-gia-lua-chon <<'PY'
import csv, re, sys
from collections import Counter

out = sys.argv[1]
rows = list(csv.DictReader(open(f"{out}/review.csv", encoding="utf-8-sig", newline="")))
catalog = list(csv.DictReader(open(f"{out}/catalog.csv", encoding="utf-8", newline="")))
money = lambda text: re.sub(r"\d{4,}", lambda m: f"{int(m[0]):,}".replace(",", "."), text)
percent = lambda text: f"{text}%" if text else "không"
print("Tổng sản phẩm:", dict(Counter(r["publish_status"] for r in catalog)))
print("Có lựa chọn:", dict(Counter(r["publish_status"] for r in catalog if r["variants_json"] != "[]")))
for status, title in (("PUBLISHED", "ĐANG BÁN"), ("DRAFT", "BẢN NHÁP"), ("TRASH", "THÙNG RÁC")):
    part = [r for r in rows if r["Trạng thái"] == status]
    groups = Counter(g for r in part for g in r["Nhóm cần duyệt"].split(" | "))
    copied = sum(int(r["Số lựa chọn chép giá"]) for r in part)
    print(f"\n## {title}: {len(part)} sản phẩm bị ảnh hưởng, {copied} lựa chọn được chép giá")
    for name, count in sorted(groups.items()):
        print(f"- {name}: {count}")
    if status == "TRASH" or not part:
        continue
    print("\n| Sản phẩm | Nhóm | Giá hiện trước | Giá hiện sau | Giá niêm yết sau | Giảm trước → sau | Thiếu giá | Tiền khách trả thay đổi |")
    print("|---|---|---|---|---|---|---|---|")
    for r in part:
        print("| " + " | ".join(cell.replace(" | ", "; ") or "—" for cell in (
            f"{r['Sản phẩm']} (/sp/{r['Đường dẫn']}.html)", r["Nhóm cần duyệt"],
            money(r["Giá hiển thị trước"]), money(r["Giá hiển thị sau"]), money(r["Giá niêm yết áp dụng sau"]),
            f"{percent(r['Giảm trước (%)'])} → {percent(r['Giảm sau (%)'])}",
            r["Lựa chọn thiếu giá"], r["Chênh lệch giá tính tiền theo SKU"])) + " |")
print("\nTổng lựa chọn được chép giá, mọi trạng thái:", sum(int(r["Số lựa chọn chép giá"]) for r in rows))
PY
```

## Bước 3. Diễn tập bước chép giá trên bản sao tạm

Chỉ làm khi máy còn ít nhất 700 MB RAM khả dụng (`available` trong `free -m`) và 2 GB ổ đĩa. Không đủ thì bỏ qua bước này và ghi rõ lý do.

Bản sao chỉ chứa sản phẩm và lựa chọn, không có khách hàng hay đơn hàng.

```bash
# khoi-3
set -euo pipefail
cd /root/myproject/bigbike
TMP=bigbike-price-rehearsal
if docker ps -a --format '{{.Names}}' | grep -qx "$TMP"; then echo "DUNG: container tam $TMP da ton tai"; exit 1; fi
trap 'docker rm -f -v "$TMP" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$TMP" --network none --memory 384m --cpus 1 \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 16)" -e POSTGRES_USER=bigbike -e POSTGRES_DB=rehearsal \
  "$(docker inspect -f '{{.Config.Image}}' bigbike-postgres)" >/dev/null
for _ in $(seq 1 60); do
  # Đợi lần khởi động chính thức, không phải lần khởi tạo nội bộ.
  if [ "$(docker logs "$TMP" 2>&1 | grep -c 'database system is ready to accept connections')" -ge 2 ]; then break; fi
  sleep 1
done
t() { docker exec -i "$TMP" psql -X -q -v ON_ERROR_STOP=1 -U bigbike -d rehearsal "$@"; }
dump() { docker exec bigbike-postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-privileges "$@"' sh "$@"; }

dump --schema-only | t >/dev/null
dump --data-only --disable-triggers -t public.products -t public.product_variants | t >/dev/null

t <<'SQL'
CREATE TABLE price_before AS
SELECT v.id, v.retail_price AS own_retail, v.sale_price AS own_sale,
       CASE WHEN v.retail_price IS NULL THEN p.retail_price ELSE v.retail_price END AS charged_retail,
       CASE WHEN v.retail_price IS NULL THEN p.sale_price ELSE v.sale_price END AS charged_sale,
       to_jsonb(v) - 'retail_price' - 'sale_price' AS other_fields
FROM product_variants v JOIN products p ON p.id = v.product_id;
CREATE TABLE product_before AS SELECT id, to_jsonb(p) AS all_fields FROM products p;
SQL

FILE=bigbike-backend/src/main/resources/db/migration/V1103__backfill_variant_prices.sql
echo "Lần 1:"; docker exec -i "$TMP" psql -X -v ON_ERROR_STOP=1 -U bigbike -d rehearsal < "$FILE"
echo "Lần 2 (phải là UPDATE 0):"; docker exec -i "$TMP" psql -X -v ON_ERROR_STOP=1 -U bigbike -d rehearsal < "$FILE"

t -x <<'SQL'
SELECT count(*) AS tong_lua_chon,
       count(*) FILTER (WHERE b.own_retail IS NULL AND v.retail_price IS NOT NULL) AS duoc_chep_gia,
       count(*) FILTER (WHERE b.own_retail IS NOT NULL
         AND (v.retail_price, v.sale_price) IS DISTINCT FROM (b.own_retail, b.own_sale)) AS gia_rieng_bi_doi_phai_bang_0,
       count(*) FILTER (WHERE b.charged_retail > 0
         AND (v.retail_price, v.sale_price) IS DISTINCT FROM (b.charged_retail, b.charged_sale)) AS gia_dang_ap_dung_bi_doi_phai_bang_0,
       count(*) FILTER (WHERE to_jsonb(v) - 'retail_price' - 'sale_price' IS DISTINCT FROM b.other_fields)
         AS thong_tin_khac_bi_doi_phai_bang_0,
       count(*) FILTER (WHERE COALESCE(v.retail_price, 0) <= 0) AS van_thieu_gia,
       (SELECT count(*) FROM products p JOIN product_before pb USING (id)
         WHERE to_jsonb(p) IS DISTINCT FROM pb.all_fields) AS san_pham_bi_doi_phai_bang_0
FROM product_variants v JOIN price_before b USING (id);
SQL
```

Kết quả đạt khi: lần 2 là `UPDATE 0`, mọi dòng `..._phai_bang_0` bằng 0, và `duoc_chep_gia` bằng tổng lựa chọn được chép giá ở bước 2 (lệch thì kiểm xem có ai vừa sửa sản phẩm giữa hai bước không). Không đạt thì báo nguyên văn, không tự sửa.

Kiểm tra đã dọn sạch và web vẫn nguyên:

```bash
docker ps -a --format '{{.Names}}\t{{.Status}}'
curl -s -o /dev/null -w '%{http_code}\n' https://bigbike.vn/
cd /root/myproject/bigbike && git status --short
```

## Bước 4. Báo cáo rồi dừng lại

Giữ nguyên thư mục `/root/bigbike-gia-lua-chon`, không đưa vào dự án. `catalog.csv` là bản giá trước khi đổi, cần để đối chiếu về sau.

Trả lời theo đúng mẫu:

1. **Mã đã lấy về:** mã commit; web đang chạy có bị ảnh hưởng không.
2. **Các bước dữ liệu web thật chưa chạy:** liệt kê số phiên bản. Nếu ngoài 1103 còn số khác thì nói rõ, vì chúng sẽ chạy cùng lúc khi đưa bản mới lên.
3. **Danh sách sản phẩm:** dán nguyên bảng ĐANG BÁN và BẢN NHÁP ở bước 2, không rút gọn.
4. **Cần chủ shop xem kỹ:** sản phẩm đang bán mới hiện nhãn giảm từ 50% trở lên, mất nhãn giảm giá, thiếu giá, hoặc có tiền khách trả thay đổi.
5. **Giỏ hàng đang mở cần chọn lại màu/size:** số giỏ và số dòng hàng.
6. **Diễn tập chép giá:** đạt hay không, kèm các con số.
7. **Việc chưa làm được** và lý do.

Rồi **dừng**. Không đưa bản mới lên web, kể cả khi mọi thứ đều đạt. Việc đó cần chủ shop duyệt danh sách trước.
