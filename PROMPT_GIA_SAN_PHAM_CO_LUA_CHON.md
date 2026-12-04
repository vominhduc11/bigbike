# Prompt bàn giao — Bỏ giá chung ở sản phẩm có lựa chọn, web hiện khoảng giá

> Chủ shop chốt ngày 03/12/2026. Triển khai theo quy trình `.claude/skills/feature-build/SKILL.md` (tài liệu → máy chủ → admin và web → kiểm thử → `/preflight`).
> Đọc `AGENTS.md` và `CLAUDE.md` trước. Tên file và hàm bên dưới là kết quả rà mã ngày 03/12/2026: hãy tự rà lại, có thể còn chỗ phát sinh.
> Trong tài liệu này "lựa chọn" = biến thể (variant). Chữ hiện cho nhân viên phải dùng "lựa chọn" (`PRODUCT_RULE_022`).

---

## 1. Mục tiêu

- **Sản phẩm không có lựa chọn:** giữ nguyên hoàn toàn 2 ô "Giá niêm yết (VND)" và "Giá khuyến mãi (VND)" ở khối "Giá & trạng thái", cùng cách hiển thị và tính tiền hiện nay.
- **Sản phẩm có từ 1 lựa chọn trở lên:** bỏ hẳn 2 ô đó. Giá chỉ nằm ở từng lựa chọn. Web hiện **khoảng giá** do hệ thống tự tính.

### Hiện trạng cần thay

- `PRODUCT_RULE_013`: lựa chọn không có giá riêng thì mượn "giá chung" của sản phẩm (`VariantPricing`).
- Danh sách, lọc giá, sắp xếp và trang chi tiết (khi chưa chọn đủ) chỉ đọc giá chung. Bỏ trống giá chung thì web hiện "0 ₫".
- Khuyến mãi nhập ở lựa chọn không hiện ra danh sách.

---

## 2. Quy tắc chủ shop đã chốt

### 2.1 Nhập giá

1. Có ít nhất 1 lựa chọn thì **mỗi lựa chọn bắt buộc có giá niêm yết riêng > 0**, cả khi lưu nháp lẫn khi đăng. Giá khuyến mãi tùy chọn và phải thấp hơn giá niêm yết. Không còn mượn giá chung.
2. Khối lựa chọn có thêm chức năng **"Điền giá cho tất cả lựa chọn"**, gồm giá niêm yết và giá khuyến mãi. Đây là ngoại lệ có chủ đích của câu "không còn thao tác hàng loạt" trong `PRODUCT_RULE_022`; không khôi phục các thao tác hàng loạt khác.
3. **Chuyển qua lại không mất giá:**
   - Từ không có lựa chọn sang có: cặp giá đang nhập ở sản phẩm tự điền vào các lựa chọn mới, nhân viên sửa được.
   - Xóa hết lựa chọn: 2 ô giá hiện lại và phải có giá niêm yết hợp lệ mới lưu được. Máy chủ cũng phải chặn, không được âm thầm dùng lại giá cũ còn nằm trong dữ liệu.

### 2.2 Tập lựa chọn dùng để tính giá hiển thị

- Chỉ tính lựa chọn **còn hàng**. Nếu tất cả đều hết hàng thì tính toàn bộ.
- "Giá bán" của một lựa chọn = giá khuyến mãi nếu hợp lệ (> 0 và thấp hơn giá niêm yết), nếu không thì giá niêm yết.
- Khoảng giá = giá bán thấp nhất đến giá bán cao nhất trong tập này.

### 2.3 Hiển thị khi khách chưa chọn đủ, ở danh sách và trang chi tiết

- Các giá bán bằng nhau: hiện **một** giá. Khác nhau: hiện `thấp nhất – cao nhất`.
- Khi hiện khoảng giá: **không gạch ngang**.
- Nhãn % chỉ hiện khi **mọi** lựa chọn trong tập giảm cùng một mức % (đã làm tròn như hiện nay).
- Chọn đủ màu/cỡ: hiện đúng giá, gạch ngang và tình trạng của lựa chọn đó, như hiện nay. Mới chọn một phần thì vẫn hiện khoảng giá.

| Dữ liệu lựa chọn | Web phải hiện |
|---|---|
| Không có lựa chọn, giá 2.000.000 | Như hiện nay |
| 3 lựa chọn cùng 1.000.000 | 1.000.000 ₫ |
| 150.000 / 250.000 / 350.000, còn hàng cả | 150.000 – 350.000 ₫ |
| Như trên, loại 350.000 hết hàng | 150.000 – 250.000 ₫ |
| Như trên, hết hàng cả 3 | 150.000 – 350.000 ₫ |
| 700.000→350.000; 1.100.000→550.000; 2.300.000→1.150.000 | 350.000 – 1.150.000 ₫, nhãn 50%, không gạch ngang |
| Tất cả 9.200.000→3.900.000 | 3.900.000 ₫, gạch ngang 9.200.000 ₫, nhãn 58% |
| 1.000.000→800.000 và 1.000.000 không giảm | 800.000 – 1.000.000 ₫, không nhãn, không gạch ngang |
| 3.490.000→3.190.000 và 3.190.000 không giảm | 3.190.000 ₫, không nhãn, không gạch ngang |

Dùng bảng này làm ca kiểm thử.

### 2.4 Lọc và sắp xếp

- **Lọc giá:** sản phẩm khớp khi có ít nhất một lựa chọn trong tập ở 2.2 có giá bán nằm trong mức khách chọn. Không xét theo kiểu "hai khoảng chạm nhau": sản phẩm 150.000 / 250.000 / 350.000 **không** khớp mức 160.000–240.000.
- **Giá tăng:** xếp theo giá thấp nhất. **Giá giảm:** xếp theo giá cao nhất. Trùng giá thì xếp theo `id` tăng dần như hiện nay.
- Hai đầu thanh trượt giá, cột mật độ và số đếm bộ lọc phải dùng cùng cách tính với kết quả lọc (`CATALOG_RULE_005`).

### 2.5 Nhập và xuất file

- Tạo mới bằng file: vẫn tạo sản phẩm không có lựa chọn và vẫn bắt buộc `retailPrice`.
- Cập nhật sản phẩm **đã có lựa chọn**: bỏ qua `retailPrice`/`salePrice` cấp sản phẩm trong file và hiện cảnh báo cho người nhập; các phần khác vẫn lưu. File cũ vẫn phải nạp được.
- Xuất file: sản phẩm có lựa chọn để trống giá cấp sản phẩm, giá của từng lựa chọn vẫn xuất đầy đủ.

---

## 3. Chi tiết bổ sung, dùng làm mặc định

Chủ shop chưa duyệt riêng từng điểm này. Cứ làm theo, rồi nêu lại trong báo cáo cuối.

1. Khi sản phẩm có lựa chọn, tiêu đề khối "Giá & trạng thái" đổi thành "Trạng thái" vì không còn ô giá nào.
2. "Điền giá cho tất cả" phải hỏi xác nhận nếu sẽ ghi đè giá đang khác, và nói rõ bao nhiêu lựa chọn bị đổi. Để trống khuyến mãi nghĩa là xóa khuyến mãi của tất cả; hộp xác nhận phải nói rõ điều này. Công cụ tính "giảm %" đang nằm ở khối giá được dùng lại ở đây.
3. Thêm lựa chọn mới vào sản phẩm đã có lựa chọn: nếu các lựa chọn hiện có cùng một cặp giá thì tự điền cặp giá đó, nếu khác nhau thì để trống và báo thiếu giá.
4. **Không bao giờ bán giá 0 ₫:** lựa chọn không có giá hợp lệ thì không cho vào giỏ và không cho đặt. Khi tính khoảng giá, bỏ qua lựa chọn không có giá hợp lệ. Nếu không còn giá nào thì web hiện "—" theo hàm định dạng sẵn có, không hiện "0 ₫".

---

## 4. Những chỗ đã biết phải sửa

### Tài liệu: sửa trước, cùng một lần thay đổi

- `BUSINESS_RULES.md`: thêm rule mới (số kế tiếp hiện là `PRODUCT_RULE_023`). Sửa `PRODUCT_RULE_005`, `009`, `012`, `013`, `022`, `CATALOG_RULE_005` và phần bằng chứng mã; rà `GMC_RULE_003`.
- `ACCEPTANCE_CRITERIA.md`: dòng "Lựa chọn sản phẩm — thuộc tính động và giá chung".
- `DATA_CONTRACT.md` (mục giá sản phẩm, quy tắc tính tiền, `PriceRange`), `API_CONTRACT.md` (danh sách, chi tiết, snapshot, gợi ý tìm kiếm, bộ lọc, sắp xếp, nhập/xuất).
- `bigbike-backend/src/main/resources/openapi/bigbike-openapi.json`.
- `product-template/HUONG-DAN.md`.
- Tìm toàn repo các cụm "giá chung", `PRODUCT_RULE_013`, "shared price"; không chỉ sửa các chỗ trên.

### Máy chủ

- `service/pricing/VariantPricing.java`: bỏ mượn giá chung. Đặt phép tính khoảng giá ở **một nơi duy nhất**, mọi chỗ khác gọi lại.
- Danh sách công khai có **hai đường chạy phải cho cùng kết quả**:
  - Truy vấn SQL: `JpaCatalogReadRepository.buildPublicListingSpec` / `effectivePriceExpression`.
  - Lọc trong bộ nhớ: `CatalogReadSupport.effectivePrice` / `matchesPrice` / `buildPriceRange` / `productComparator`, và `InMemoryCatalogReadRepository`.
  - `CatalogReadService` chọn đường chạy theo bộ lọc, nên lệch nhau sẽ ra kết quả khác nhau khi khách bật thêm bộ lọc. Phải có kiểm thử so hai đường.
- `CatalogController.toSnapshot`: trang chi tiết tải lại giá/tồn từ đây sau khi mở, nên phải trả cùng khoảng giá.
- Kiểm tra dữ liệu ghi: `AdminMutationValidators`, `CatalogRequestValidator`, `ProductMutationService` (`applyVariants`).
- Nhập/xuất: `ProductImportService`, `ProductImportRowMapper`, `FullProductCatalogCsvExportService`.
- Khác: `CartService`, `CheckoutSupport`, `AdminCatalogReadService` (sắp xếp giá), `AdminInventoryMapper`.

Ràng buộc thiết kế:

- Ưu tiên tính khoảng giá **lúc đọc**. Còn/hết hàng và giá có thể đổi từ nhiều nơi, lưu sẵn con số dễ bị cũ.
- API tương thích ngược: giữ `price.retailPrice` / `price.salePrice` và **chỉ thêm** trường mới cho khoảng giá. Với sản phẩm có lựa chọn, hai trường cũ trả cặp giá của lựa chọn có giá bán thấp nhất trong tập ở 2.2. Đừng đặt tên trường mới trùng nghĩa với `priceRange` của bộ lọc.
- Không thêm truy vấn theo từng sản phẩm ở trang danh sách.
- **Không xóa cột** giá ở bảng `products`: sản phẩm không có lựa chọn vẫn dùng.

### Admin

- `screens/ProductDetailScreen.jsx`: khối "Giá & trạng thái", điều kiện hoàn thành mục, bản xem trước trực tiếp.
- `screens/product-detail/`: `VariantEditors.jsx` (bỏ `commonRetailPrice`/`commonSalePrice` và chữ mờ giá chung), `variantMatrixUtils.js`, `constants.js`.
- `lib/schemas.js`, `lib/contracts.js`, `lib/aiContentProfile.js` (giá đưa vào lệnh gợi ý nội dung), `screens/ProductListScreen.jsx` (cột giá hiện khoảng giá, cả bản máy tính lẫn điện thoại).
- `locales/vi.json` và `en.json`: sửa các câu còn nhắc "giá chung" (`priceHint`, `errRetailPriceRequired`…), dọn khóa không còn dùng.

### Web

- `lib/pricing.ts`: giữ là nơi duy nhất quyết định cách hiện giá.
- `ProductCard`, `PurchaseSection`, `ProductTrustCard`, `ProductTrustLive`, `ProductView`, gợi ý tìm kiếm (`app/api/search-suggest/route.ts`, `components/layout/search/*`).
- `RecentlyViewedSection` + `lib/recently-viewed`: giá đang lưu trong trình duyệt khách là một con số. Dữ liệu cũ phải đọc được, không lỗi.
- `lib/analytics.ts`: khi chưa chọn lựa chọn thì vẫn gửi một con số, dùng giá thấp nhất.
- `lib/seo/json-ld.ts` và `lib/merchant/feed.ts`: đã khai theo từng lựa chọn. Kiểm tra giá Google nhận và giá trên trang khi mở link `?variant=` vẫn khớp. Sản phẩm ngừng bán dùng giá thấp nhất.
- `lib/utils/discontinued-suggestions.ts`.
- Khoảng giá dài nhất (ví dụ `21.000.000 – 25.000.000 ₫`) không được tràn hay vỡ dòng xấu ở thẻ sản phẩm rộng 375px, cả bản Việt và Anh.

---

## 5. Chuyển đổi dữ liệu

Làm bằng một migration Flyway mới (số mới nhất lúc viết là `V1102`, kiểm tra lại trước khi đặt số):

- Lựa chọn **chưa có giá riêng** mà sản phẩm có giá chung > 0: chép **nguyên cặp** giá niêm yết và khuyến mãi của sản phẩm sang. Giá khách trả phải y như trước.
- Không đổi lựa chọn đã có giá riêng. Không xóa hay sửa giá cũ ở sản phẩm, để còn đường quay lại bản trước.
- Lựa chọn chưa có giá mà sản phẩm cũng không có giá: để nguyên và đưa vào danh sách báo cáo.

Migration tự chạy khi máy chủ mới khởi động, nên **phải có danh sách cho chủ shop duyệt trước khi đưa lên trang thật**:

1. Sản phẩm sẽ hiện khoảng giá, kèm khoảng giá.
2. Sản phẩm sẽ **lộ khuyến mãi** ra danh sách: giá gốc, giá bán, % giảm. Chủ shop cần xem giá gốc có đúng không.
3. Sản phẩm sẽ **mất** nhãn giảm giá vì khuyến mãi chỉ nhập ở giá chung. Không tự chép khuyến mãi; hỏi chủ shop từng trường hợp.
4. Sản phẩm có lựa chọn nhưng không có giá nào.
5. Sản phẩm có giá hiển thị thay đổi vì lý do khác, ví dụ giá chung không trùng giá lựa chọn nào.

### Số liệu tham khảo, KHÔNG dùng để quyết định

Đếm từ `backups/bigbike-local-1020_20261202.dump`. Dữ liệu sản phẩm trong đó chỉ đến cuối tháng 7/2026 và gần như mọi lựa chọn đều ghi hết hàng, nên phải đếm lại trên dữ liệu thật:

- 150 sản phẩm đang bán: 45 không có lựa chọn, 105 có lựa chọn (nhiều nhất 75 dòng). Ngày 19/09/2026 trang thật có 144 sản phẩm có lựa chọn, tính mọi trạng thái.
- 99/105 có mọi lựa chọn cùng giá bán, 6 có giá khác nhau. Cả 105 có giá chung bằng giá lựa chọn rẻ nhất.
- 13 lựa chọn của sản phẩm đang bán còn mượn giá chung.
- 7 sản phẩm sẽ lộ khuyến mãi, ví dụ áo Spyke Sahara 9.200.000→3.900.000, quần Dririder Nordic 2 6.250.000→1.875.000.
- 1 sản phẩm sẽ mất nhãn giảm giá: mũ LS2 FF800 Storm II (giá chung 3.490.000→3.190.000, lựa chọn ghi 3.190.000 không khuyến mãi).
- 2 sản phẩm nháp chưa có giá: áo ILM JRF4 và JAM1.

---

## 6. Ràng buộc

- **Số tiền khách trả không đổi** với mọi sản phẩm và giỏ hàng đang có. Đơn đã đặt không bị đụng.
- Không đổi mã hàng, ảnh, thứ tự, tình trạng còn/hết của lựa chọn.
- Không tự khởi động, dừng hay khởi động lại Docker; không ghi vào dữ liệu thật; không đưa lên trang thật khi chủ shop chưa duyệt danh sách ở mục 5. Không commit hay push khi chưa được yêu cầu.
- Dữ liệu trên máy local có thể cũ hơn mã (dừng ở migration thấp hơn). Nếu máy chủ mới không chạy được với dữ liệu đó thì dùng cơ sở dữ liệu thử riêng, không sửa dữ liệu local.
- Chữ mới đủ Việt–Anh, tiếng Việt có dấu. Dùng token và component sẵn có. Xóa mã, chữ và CSS không còn dùng.
- Vướng quy tắc kinh doanh chưa có ở đây thì hỏi chủ shop bằng bảng chọn phương án, không tự đặt.

---

## 7. Nghiệm thu

- [ ] Không có lựa chọn: form, web, giỏ hàng, thanh toán giống hệt trước.
- [ ] Có lựa chọn: không còn 2 ô giá chung. Thiếu giá ở lựa chọn nào thì báo đúng dòng đó, cả ở form lẫn máy chủ.
- [ ] Thêm lựa chọn đầu tiên, xóa hết lựa chọn, "Điền giá cho tất cả" chạy đúng mục 2.1 và mục 3.
- [ ] Đủ 9 trường hợp ở bảng 2.3, trên thẻ sản phẩm và trang chi tiết, bản Việt và Anh.
- [ ] Đổi còn/hết hàng hoặc giá một lựa chọn ở admin thì khoảng giá trên web cập nhật theo cơ chế làm mới sẵn có.
- [ ] Lọc, sắp xếp, thanh trượt giá và số đếm khớp nhau. Hai đường chạy ở máy chủ cho cùng kết quả.
- [ ] Giá ở trang chi tiết, giỏ hàng, thanh toán, Google và file xuất khớp nhau cho cùng một lựa chọn.
- [ ] Nhập file cập nhật sản phẩm có lựa chọn: giá bị bỏ qua và có cảnh báo.
- [ ] Migration thử trên bản sao dữ liệu: giá bán từng lựa chọn trước và sau giống hệt.
- [ ] Kiểm thử máy chủ, admin, web đạt. Xem thật trên màn hình 1440, 768 và 375px. `/hygiene` và `/preflight` đạt. Phần nào không chạy được thì ghi `Not run: <lý do>`.

Báo cáo cuối viết cho chủ shop, ngắn gọn, ngôn ngữ kinh doanh, gồm: đã làm gì, danh sách cần duyệt ở mục 5, các mặc định ở mục 3, và phần chưa chạy.
