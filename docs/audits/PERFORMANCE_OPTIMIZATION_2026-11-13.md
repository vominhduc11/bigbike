# Tiếp nối kiểm tra hiệu năng BigBike — 13/11/2026

Tiếp nối [báo cáo 12/11](PERFORMANCE_OPTIMIZATION_2026-11-12.md). Đây là kết quả sửa source, kiểm thử và benchmark thành phần; **chưa nghiệm thu hiệu năng toàn hệ thống, chưa triển khai production**. Không dùng số liệu container hiện tại để gọi là After của source mới. Bốn tối ưu đợt trước được giữ nguyên và kiểm tra regression, không ghi thành thành quả mới.

Cập nhật 16/11: lỗi đóng gói CSS đã được xác minh sửa thành công trong CI7ce:
PDP mở được, thao tác đổi tên/khôi phục từ Admin xuất hiện trong HTML thật. Hai
frontend lint/test/build và chốt standalone đều đạt (web805, Admin1245). Sau đó
phát hiện/sửa mapper làm mất mã sản phẩm dạng chuỗi trong giỏ và hai cuộc đua cache
quyền/trạng thái quản trị. Nguồn323 đã đạt160 kiểm thử tập trung, có QA source
độc lập và CI mới đạt backend1600/1600, web805/805, Admin1245/1245, không fail/skip.
Hai frontend đều lint/build lại thành công; chốt standalone đạt. Bằng chứng:
[CI323 gates](evidence/performance-2026-11-13/ci-cart-access-fixed-gates-2026-11-16.json).
Before đã vượt giỏ/checkout/account/commerce thật, dừng tại upload MP4400 sau3PNG;
chưa có After hoặc kết quả nghiệm thu. Bản sửa kiểm định MP4 đã đạt31ca tập trung
và full backend1631/1631 cả localUTC lẫnCI,0fail/error/skip; đóng gói đạt.
CIcc59 dừng vì downloadPNG lớn502 trước khi tớiMP4. CI24fc sau đó đạt đủ13 ca media Before, gồmMP4 vàRange206, nhưng dừng ở trang chủ trên trình duyệt;502 cũ chưa rõ nguyên nhân. Chưa có After, Lighthouse hay tải API. Ngày17/11 đã tích hợp nhật ký lượtAI theo quyết định owner, backend cleanverify1647/1647 đã đạt trước khi publish nguồn mới.
Không triển khai shop.
Trạng thái chạy mới nhất:
[ci-execution-2026-11-14.json](evidence/performance-2026-11-13/ci-execution-2026-11-14.json).

## 1. Workspace và môi trường

- Đã đọc AGENTS.md, hướng dẫn web, báo cáo và bằng chứng đợt trước. Giữ toàn bộ thay đổi có trước; không reset, checkout đè hoặc stash; main/index giữ nguyên. Ngày 14/11 owner yêu cầu tiếp tục bước công bố snapshot/CI trên nhánh riêng đã nêu. `evidence/performance-2026-11-13/workspace-start.json` ghi HEAD và 2.991 dấu kiểm tệp lúc bắt đầu, không gồm env bí mật/build bị Git bỏ qua.
- `docker ps` xác nhận sáu dịch vụ BigBike đang chạy và healthy. Có ứng dụng khác cùng máy. Kiểm tra lại dung lượng: 92%, còn khoảng 11GiB; không prune/xóa cache, không sửa `.env`.
- Đọc lại danh tính container và lịch sử Flyway: database shop vẫn ở V1094 thành công. V1095 **chưa áp dụng**. Bằng chứng và lệnh đọc: [runtime-state.json](evidence/performance-2026-11-13/runtime-state.json). Không khởi động lại/recreate dịch vụ dùng chung, không ghi database/bucket shop, không chạy load trên VPS.
- PostgreSQL runtime: 267 sản phẩm, 235 ngoài thùng rác, 5 nổi bật; 94 bảng người dùng, 350 index. Đây là số đếm đọc tại thời điểm quan sát, không phải nghiệm thu mọi bảng/index. `pg_stat_statements` hiện đã có; không giữ lại sự không chắc chắn của báo cáo cũ.

## 2. Phân công, kiểm kê và phạm vi chứng minh

| Vai trò | Kết quả | Giới hạn |
|---|---|---|
| Backend/API/migration | Sửa chuỗi migration bài viết, bỏ phụ thuộc seed ngoài ở ca catalog; diễn tập schema trống; kiểm kê controller/tác vụ nền | Không coi danh sách annotation là endpoint đã đo |
| Database/catalog | Đo và tối ưu sắp tên; chứng minh SQL/ICU khác thứ tự hiện tại; phát hiện/sửa race làm mới cache; đọc thêm các đường query rủi ro | Chưa đo tải DB/API; chưa xử lý hết đường materialize |
| Website/Admin/media | Kiểm kê route/màn; kiểm thử tập trung; profile và giảm giải mã ảnh lặp; kiểm tra SEO/tracking/feed bằng unit và source | Không có CWV/INP/Lighthouse mới từ candidate chạy thật |
| Lead infrastructure/benchmark | Đã publish nhánhCI riêng; regression chạy từ xa; sửa fixture, cache collector, điều kiệnjob và nguồn MinIO theo bằng chứng | Lần dựng stack đầu dừng; chưa có đo hệ thống thành công |
| QA độc lập | Database agent rà media/migration/CI/dataset; backend agent rà cấu hình/lifecycle; frontend agent rà browser | QA của công cụ CI là source review và test helper, không thay lần chạy stack thật |

Kiểm kê từ code hiện tại, có trạng thái riêng từng mục:

- [backend-inventory.json](evidence/performance-2026-11-13/backend-inventory.json): 53 controller gồm HealthController, 212 annotation HTTP, 20 khai báo Scheduled/Async; đây là cách đếm rộng hơn 52/211 của báo cáo trước, không khẳng định có endpoint mới.
- [frontend-media-inventory.json](evidence/performance-2026-11-13/frontend-media-inventory.json): 49 tệp page/route/metadata web, 32 màn và 32 case routing admin, 13 thành phần media/dùng chung. Ghi rõ inventory, source review chọn lọc, unit, runtime, đo, sửa/xác minh lại.
- [infrastructure-inventory.json](evidence/performance-2026-11-13/infrastructure-inventory.json): từng phần host, proxy, cache, pool, DB, Redis, MinIO, app runtime và CI; phân biệt syntax/source/read-only snapshot với thực đo.
- [database-inventory.json](evidence/performance-2026-11-13/database-inventory.json): 144 thành phần truy cập dữ liệu/dịch vụ, tên 94 bảng; không đánh dấu mọi query đã kiểm. [database-additional-source-review.json](evidence/performance-2026-11-13/database-additional-source-review.json) bổ sung 14 đường xử lý rủi ro.
- Báo cáo từng agent: [backend](evidence/performance-2026-11-13/backend-agent.md), [database](evidence/performance-2026-11-13/database-agent.md), [frontend/media](evidence/performance-2026-11-13/frontend-media-agent.md).

**Không gộp “đã đọc source”, “unit đạt”, “đã chạy chức năng thật” và “đã đo” thành cùng trạng thái.** Before đã có runtime một phần theo bằng chứng mới; candidate After và các luồng còn thiếu chưa nghiệm thu. Những thành phần chỉ kiểm kê vẫn ghi chưa source-audit toàn diện, không lấy vài trang hay full unit để suy rộng.

## 3. Vấn đề đã sửa và căn cứ

### 3.1 Migration bài viết thất bại

V1091 đã áp dụng chỉ trừ khóa JSON ngoài cùng; kiểm thử yêu cầu gỡ trường cũ cả trong translations/items. Canonical `BUSINESS_RULES.md` ARTICLE_RULE_001/007/010/011 và `API_CONTRACT.md` phần Audit Log yêu cầu bài viết không còn excerpt/tác giả, kể cả snapshot. Không có căn cứ để làm yếu assertion hoặc sửa migration lịch sử.

Bổ sung forward `V1095__clean_nested_retired_article_audit_fields.sql`; giữ nguyên V1091. Sửa ca kiểm thử để chạy chuỗi V1091 + V1095 và giữ assertion. Chỉ dòng `resource_type=CONTENT` với tiền tố action chính xác `CONTENT_ARTICLE_`; gỡ đúng bốn khóa ở mọi object/array, giữ thứ tự mảng, scalar, null, chuỗi văn bản và module khác. Không ghi lại JSON không đổi, tránh khóa/WAL thừa. JSON lỗi hoặc không biểu diễn được bằng JSONB (escaped NUL, numeric overflow) giữ nguyên và cần operator đánh giá riêng.

QA độc lập phát hiện hai lỗi cast JSONB ngoài 22P02; đã thêm bắt đúng 22P05/22003 trong phần parse và fixture kiểm không đổi bytes/xmin. Không che lỗi logic bằng catch toàn bộ. Có kiểm idempotence, rollback transaction và phạm vi dữ liệu. Ca từng bị bỏ qua `PublicReadApiTest.shouldReturnCategoryAndBrandDetailBySlug` được bật lại bằng category/brand tổng hợp tách biệt, kiểm thêm ID/tên.

Tài liệu đi trước code: `DATA_CONTRACT.md` mục Article bilingual content; `API_CONTRACT.md` Audit Log; `DEPLOYMENT_GUIDE.md` mục forward V1095. Runbook backup riêng/rollback có so sánh giá trị hiện tại: [article-audit-repair-runbook.md](evidence/performance-2026-11-13/article-audit-repair-runbook.md). Chưa có backup thật hay migration thật trong phiên. Hoàn tác image không phục hồi nội dung audit đã dọn.

### 3.2 Sắp tên sản phẩm Admin

Giữ bộ lọc, tìm kiếm, quyền, trạng thái, tổng kết quả và tie-break ID. Cache `CollationKey` theo từng tên trong một lượt sort, dùng clone Collator riêng cho request. Không dùng cache tồn tại lâu hoặc SQL thay thế tùy tiện. Unit đối chiếu ASC/DESC, toàn bộ trang, chữ hoa/thường/NFD, tiếng Anh, homepage totals và request đồng thời.

`en_US.utf8` và ICU `vi-VN-x-icu` hiện có đều khác Java Collator SECONDARY ở một số thứ tự tiếng Việt/case/NFD/ID; bằng chứng [database-collation-probe.json](evidence/performance-2026-11-13/database-collation-probe.json). Vì vậy **tải toàn bộ kết quả rồi phân trang trong bộ nhớ vẫn còn**, không tuyên bố giải quyết phân trang quy mô lớn. Chưa thêm index/schema/collation.

Rủi ro: thêm map sống trong một lượt sort, O(số tên khác nhau); giảm cấp phát cộng dồn không chứng minh peak heap. Hoàn tác riêng nhánh comparator/import mới, giữ mọi thay đổi khác. Canonical `API_CONTRACT.md` admin product sort/filter và `DATA_CONTRACT.md` catalog không đổi.

### 3.3 Giải mã ảnh lặp khi tạo biến thể

Profile xác nhận cùng ảnh bị decode một lần để đọc metadata rồi thêm một lần mỗi kích thước 300/800/1600. Dùng overload nhận ảnh đã decode trong cùng request, không đổi concurrency/upload nền/kiến trúc. Giữ encode, MIME, alpha, kích thước, fallback ảnh gốc và xử lý lỗi từng biến thể. Không sửa object cũ.

Đối chiếu byte đầu ra, kích thước và alpha trên JPEG, PNG opaque/alpha, WebP; kiểm nguồn không bị mutate. Căn cứ `BUSINESS_RULES.md` MEDIA_RULE_006/008, `INTEGRATION_GUIDE.md` mục media. Giữ nguyên thay đổi nén PNG có trước và tối ưu không PUT biến thể trùng của 12/11. Hoàn tác hai thay đổi nhỏ về overload/call-site bằng snapshot hash-bound, không thay cả file về HEAD vì file nén đã dirty từ trước.

### 3.4 Cache danh sách có thể tái lưu dữ liệu cũ

Một loader bắt đầu trước commit có thể hoàn tất sau invalidate và đưa snapshot cũ trở lại trong 60 giây; làm mới web lúc đó có thể giữ danh sách cũ lâu hơn. Căn cứ `INTEGRATION_GUIDE.md` Web Revalidation: xóa snapshot sau commit, trước revalidate web.

Bổ sung generation và khóa nhỏ cho bước publish/invalidate nguyên tử, loader chậm vẫn ở ngoài khóa. Không đổi TTL, key locale, quyền, giá hay trạng thái. Bốn ca kiểm có latch tái hiện lịch chạy lỗi. Harness độc lập của Lead dùng đúng source cũ và mới với cùng lịch chạy: Before tái lưu snapshot cũ, After không tái lưu; [cache-race-control.json](evidence/performance-2026-11-13/cache-race-control.json). Nhóm auth/cache/eviction 32/32 đạt; không có đo latency cho sửa này. Đây là sửa tính đúng, không có tuyên bố giảm latency. Giữ sửa này giống nhau ở cả hai nhánh A/B.

### 3.5 Dữ liệu thử số điện thoại không ổn định

Lượt đầy đủ đầu phát hiện `Phase1DCustomerAuthTest.login_withPhone_succeeds`: `09` nối số ngẫu nhiên không padding có thể chỉ có 9 chữ số (~10%). Đăng ký bị từ chối đúng CUSTOMER_RULE_012. Chỉ sửa fixture `%08d` theo Locale.ROOT, giữ assertion đăng ký/đăng nhập; không nới quy tắc số điện thoại. [auth-fixture-correction.json](evidence/performance-2026-11-13/auth-fixture-correction.json).

### 3.6 Nhánh kiểm mật khẩu giả bị bỏ qua tính toán

Nhật ký regression cho thấy `PasswordService.dummyVerify` dùng chuỗi PHC lỗi
Base64, khiến thư viện dừng ở parse và ghi WARN thay vì thực hiện Argon2. Căn cứ
`PERMISSION_MATRIX.md` phần Admin Login Security / Enumeration stance yêu cầu
phản hồi chung và dummy verify cho tài khoản không tìm thấy/chưa có mật khẩu.
Đây là sai khác có bằng chứng với contract, không phải lý do giữ đăng nhập lỗi
nhanh để làm đẹp latency.

Bản sửa source tạo hash giả hợp lệ một lần bằng chính encoder hiện hữu, dùng
lại khi kiểm; không thay tham số encoder, hash đã lưu, hỗ trợ WordPress hoặc
rate limit. Giữ bốn bài hash ban đầu; thêm kiểm hợp lệ/đúng tham số/không cảnh báo
parse/không encode lại mỗi request, tránh assertion timing dễ dao động. Đây là
sửa tính đúng và bảo vệ đăng nhập; chưa có cam kết timing mạng bằng nhau giữa
mọi loại hash legacy. Giữ sửa này giống nhau trong hai nhánh A/B.

## 4. Before/After — chỉ số đã thực đo

Các số dưới là median của năm mẫu sau warm-up trong benchmark thành phần, chạy lần lượt, không phải P95 API hay thời gian khách upload.

| Thành phần, dữ liệu tổng hợp | Before | After | Phạm vi |
|---|---:|---:|---|
| Sắp tên 267 dòng | 10,688ms | 4,201ms | Java sort; không gồm DB/hydration/API |
| Sắp tên 10.000 dòng | 939,392ms | 145,650ms | Thứ tự bằng nhau ASC/DESC |
| JPEG 2000×1200, bộ biến thể | 799,100ms | 425,000ms | Decode 4→1; byte đầu ra bằng nhau |
| PNG opaque 2000×1200 | 1.366,055ms | 1.051,569ms | Cấp phát cộng dồn ~145→74MB |
| PNG alpha 2000×1200 | 2.952,934ms | 2.469,284ms | Alpha/kích thước/bytes giữ nguyên |
| WebP rộng (fixture 1700×8) | 104,757ms | 27,068ms | Fixture đặc biệt; không đại diện ảnh thông thường |
| WebP alpha nhỏ, không tạo biến thể | 5,211ms | 6,956ms | Không giảm decode; không ghi là cải thiện |
| P50/P95/P99 API, throughput tải | Chưa đo mới | Chưa đo | Cần stack CI candidate |
| TTFB/LCP/CLS/Lighthouse/INP | Chưa đo mới | Chưa đo | Không tái dùng số container cũ làm After |
| Upload/download/Range thực tế | Chưa đo mới | Chưa đo | Chỉ có profile CPU thành phần và test dịch vụ |

Số cấp phát là tổng cấp phát trong thread, **không phải RAM cực đại hoặc RAM server giảm tương ứng**. Dữ liệu media đồng nhất source hash, JVM17/heap256MiB/warm-up/số mẫu. [admin-name-sort-component.json](evidence/performance-2026-11-13/admin-name-sort-component.json), [media-profile-comparison.json](evidence/performance-2026-11-13/media-profile-comparison.json), cùng raw sanitized sample JSON trong thư mục bằng chứng.

## 5. Môi trường CI và phép đo đã chuẩn bị

Workflow `performance-validation.yml` có regression trước, rồi stack thật Before/After tuần tự. Ngày 14/11 owner yêu cầu tiếp tục bước GitHub/CI đã nêu. Push nhánh `ci/performance-validation-*` riêng chỉ tự chạy khi repo public, bằng ubuntu-24.04 tiêu chuẩn miễn phí theo tài liệu GitHub; bỏ cache/artifact, không đổi thiết lập chi tiêu. Manual private vẫn cần xác nhận hạn mức. Chưa có kết quả remote tại thời điểm chuẩn bị snapshot.

- PostgreSQL16, Redis7.4, MinIO cùng tag root Compose, backend Java17, website production build và Admin/nginx thật. Mạng Docker internal chặn outbound; loopback port riêng; không dùng root `.env`, volume, bucket hay account shop. Auth, CSRF, permission, ingress và rate limit vẫn bật. Credentials tích hợp thật không có, browser chặn host ngoài. Không giả API trong ứng dụng.
- Schema trống dùng canonical migrations cùng đúng hai fixture tổng hợp V26_5/V1028_5 có sẵn trong test, không migration-dev hoặc dump WordPress. Diễn tập PostgreSQL đã chạy đủ 457 migration và validate; không đồng nghĩa cả ứng dụng đã startup trong stack CI.
- Cả hai bản giữ bốn tối ưu 12/11, mọi thay đổi có trước, sửa cache/migration và sửa fixture. Chỉ ba file của **hai tối ưu mới** khác nhau; Before ảnh dùng bản chụp dirty-source thật, không Git HEAD. Manifest cũ giữ làm lịch sử, không ghi đè mất bằng chứng.
- Fixture catalog/hero/nổi bật được tạo qua API thật, `E2E_PERF_`. Snapshot riêng toàn bộ database CI tổng hợp + object/MIME/biến thể được phục hồi trước backend nhánh hai. Giữ cùng ID/thời điểm/dữ liệu/tệp; private dump và token không được upload. Reset riêng JVM/Redis provisioner của job trước đo để hai nhánh có cùng trạng thái đầu; không reset giới hạn trong phép đo.
- API bắt đầu concurrency1→2→4, hai lượt, warm-up3s/mẫu12s, pace tối đa2 req/s/worker; tìm kiếm <1req/s tổng để giữ giới hạn60/phút. Tách P50/P95/P99 thành công, mọi status/429/timeout, throughput thành công. Dừng khi lỗi/OOM/restart/RAM≥85%/host available<512MiB. Ghi Docker CPU/RAM, DB connection/active wait/lock, counter SQL và Hikari. Counter DB bao gồm collector/background, **chưa phải số query/request chính xác**. Số mẫu thấp không chứng minh capacity.
- Trình duyệt mobile375/desktop1440: home/category/PDP/search/cart/content/login, tìm kiếm, thêm giỏ, điền/đặt đơn thật, Admin authenticated; kiểm response dữ liệu và screen thực, không nhận HTTP200 của shell làm thành công. Dùng thêm bộ smoke Admin/fixture đăng nhập/chất lượng UI hiện có, một worker, không retry. Chưa bao phủ mọi CRUD/bulk/report/variant/role trong browser.
- Lighthouse12.8.2 cố định, chạy tuần tự mobile/desktop, ba lượt home/PDP, cùng settings. Event Timing ghi tương tác lab riêng; không gọi render-count hoặc TBT là INP người dùng thật. Không gọi lần điều hướng đầu là server cold cache.
- JPEG, PNG opaque/alpha, WebP, MP4 hợp lệ; ảnh320/1600/2400, PNG lớn, hai upload đồng thời trong giới hạn2/account; download đúng stored original, metadata/alpha, quyền và Range video. Ghi thời gian request chung, **không suy riêng thời gian truyền/server/lưu trữ**. UI retry/progress, timeout giữa chừng/fault injection và playback đầy đủ còn thiếu.
- Build web lab dùng Node22/glibc khớp native module của hosted build, xử lý cả standalone lồng thư mục; khác shipping Node20/Alpine, nên chưa đại diện hoàn toàn production/CDN/TLS. Chốt ảnh hero/PDP tải được trước nhận điểm; không chấm cao nhờ trang trống/ảnh hỏng.
- Kết quả chỉ allowlist JSON đã làm sạch, nén và giới hạn dung lượng trong job log; không upload artifact/cache; không XML môi trường, log app, traces, storage/cookies, raw Lighthouse, dataset dump hoặc env bí mật. Bộ helper có kiểm từ chối chạy local/sharedhost và input sai. So sánh từ chối hai nhánh chưa hoàn tất, workload/repeat khác hoặc có lỗi.

## 6. Kiểm thử và QA

Kết quả cuối đã có sau tích hợp; giữ cả bằng chứng các lượt trước:

- Website đầy đủ: **119 tệp, 805/805 đạt**, 0 fail/skip/todo.
- Admin đầy đủ: **130 tệp, 1.245/1.245 đạt**, 0 fail/skip/todo. Một lượt Admin khởi chạy sớm bị Lead dừng sau vài giây; không tính kết quả lượt đó. Kết quả trên là lượt tuần tự riêng hoàn tất.
- Backend đầy đủ gần nhất, trước ba sửa ngày16/11: **206 suite, 1.588/1.588 đạt**, 0 failure/error/skip; verify/package UTC local và GitHub đều đạt, gồm8 ca thương mại mới. [backend-homepage-isolated-full-summary.json](evidence/performance-2026-11-13/backend-homepage-isolated-full-summary.json), [ci-relay-backend-results.json](evidence/performance-2026-11-13/ci-relay-backend-results.json). Giữ riêng lượt trước thương mại1.580 và trước sửa dummy1.576 trong [backend-full-summary.json](evidence/performance-2026-11-13/backend-full-summary.json); không cộng trùng các nhóm.
- Backend đầy đủ lượt đầu: **1.572 ca, 1.571 đạt, 1 fail, 0 skip/error**; lỗi fixture phone ở trên. Giữ [backend-full-initial-summary.json](evidence/performance-2026-11-13/backend-full-initial-summary.json), không che thành xanh. Các ca V1095 JSONB/rollback, migration cũ, catalog và media đều đạt trong lượt này.
- Backend sạch tập trung đầu:26/26; sort5/5; media26/26. Không cộng các nhóm trùng để gọi là số ca duy nhất.
- Tooling hiện tại **69/69 Python + 6/6 Node**; gồm8 ca relay mới với TCP thật do bài kiểm sở hữu. Cấu hình Compose7service/mạng internal và baseline3file đạt; native browser cache/egress đã đạt riêng. Stack đã chạy tới hạ tầng khỏe, đang kiểm lại đường truy cập; chưa có pg_restore/Lighthouse/load hoàn tất. Mock tại ranh giới công cụ không đi vào ứng dụng hay phép đo.
- QA nguồn độc lập: [ci-independent-review.json](evidence/performance-2026-11-13/ci-independent-review.json), [independent-database-qa.json](evidence/performance-2026-11-13/independent-database-qa.json), [independent-frozen-dataset-qa.json](evidence/performance-2026-11-13/independent-frozen-dataset-qa.json), [frontend-media-ci-qa.md](evidence/performance-2026-11-13/frontend-media-ci-qa.md). Những finding được sửa source không được gọi là đã chạy runtime.

## 7. Luồng kinh doanh, SEO, tracking và bảo mật

Unit/source đã đối chiếu giá/lựa chọn/availability, catalog, cart/checkout, session/auth, media original fallback, canonical/noindex/sitemap/robots, Merchant/local inventory, eventID/dedup/privacy. Full unit không chứng minh toàn bộ luồng trên candidate đang triển khai. Bộ CI chuẩn bị kiểm cart/order và số tiền thật, profile hai khách/no-store, không cho khách vào Admin, CRUD API chọn lọc, browser checkout/Admin, media và source identity.

Chưa có bằng chứng mới cho mọi tổ hợp khuyến mãi/biến thể/ngừng bán, mọi quyền nhân viên, CRUD/bulk/import/export/report lớn, tất cả trang/tất cả ngôn ngữ, Merchant acceptance ngoài Google, tracking delivery thực, phát MP4 giữa chừng, cache private hai tài khoản trên hạ tầng CDN, tác vụ nền tải dài hoặc lỗi external integration. Tracking thật bị chặn có chủ đích trong CI; chỉ kiểm cơ chế cục bộ bằng test phù hợp.

## 8. Bottleneck còn tồn tại và giới hạn nghiệm thu

- Admin sản phẩm vẫn hydrate toàn bộ matches trước sort/page. Đổi SQL cần chứng minh collation/filter/count/stability; hiện đã có phản ví dụ cho hai collation SQL, không đủ căn cứ chuyển.
- Media đọc tham chiếu có nhiều whole-table scan; lọc/sort usage có thể materialize/tính hai lần. Quick-search còn nhiều nhánh tải toàn bộ rồi rank để lấy5. Public facets/search dùng whole snapshot có TTL. Chưa có profile đủ để đổi semantics/index/concurrency.
- Xử lý ảnh gốc/metadata vẫn đồng bộ và còn decode nhiều chỗ; chỉ giảm decode biến thể đã đo. MP4 không được chứng minh transcode/playback/Range cho đến CI thật.
- Chưa có query/request chính xác, tải bền nhiều giờ, cold cache tách biệt, field INP, mọi endpoint/tác vụ nền/schema/index, HA Redis, CDN/TLS, production sizing. Không đặt target giả cho báo cáo lớn/upload/video khi chưa đo dữ liệu đại diện.
- Giới hạn CI phải đọc theo số liệu đã lọc, không theo màu xanh workflow: synthetic catalog, localhost network, Node/libc khác shipping, thời gian ngắn và low sample counts. Một runner cùng lúc cả dịch vụ và browser/client không đại diện sản lượng VPS bán hàng.

## 9. Gói bàn giao, triển khai và hoàn tác để review

Đối chiếu [workspace-preservation.json](evidence/performance-2026-11-13/workspace-preservation.json): ngoài 30 tệp được sửa có chủ đích trong task, tất cả tệp nguồn có trước còn nguyên dấu kiểm; không có tệp ban đầu bị mất. [frozen-source-proof.json](evidence/performance-2026-11-13/frozen-source-proof.json) thực hành trên hai bản sao tất cả tệp trong snapshot nguồn cuối của cùng workspace: chỉ đúng ba file tối ưu khác nhau, mọi tệp khác trùng; chỉ mô phỏng biến môi trường để kiểm công cụ file, không chạy stack/load local.

Source mới thuộc backend comparator, decoded-image reuse, cache publication, dummy password, V1095 và các test; tooling thuộc `scripts/performance/` và workflow. Canonical cập nhật DATA/API/INTEGRATION/TESTING/DEPLOYMENT; không đổi API shape, quyền, trạng thái hay production dependency/index/env.

1. Reviewer đối chiếu source/manifest/snapshot cùng toàn bộ thay đổi có trước. Không push một phần làm thiếu nguồn fixture/baseline. Owner đã yêu cầu tiếp tục bước GitHub/CI ngày 14/11; snapshot trên nhánh riêng bảo toàn main/index và toàn bộ thay đổi có trước.
2. Khi bản đã review có trên GitHub và quota còn đủ, chạy workflow push public-only hoặc manual với full-stack + quota confirmation khi private. Xem pass/fail/skip, partial sanitized results, source/dataset/tool/image identities và phạm vi thiếu; sửa lỗi CI nếu lần đầu phát hiện vấn đề, không gọi source scaffolding là nghiệm thu.
3. Chỉ sau kết quả tách biệt đủ và phê duyệt production riêng: giữ image hiện tại, backup riêng audit mục tiêu V1095 có thử restore, kiểm Flyway/lock/thời gian, kế hoạch rollback dữ liệu có compare-and-swap.
4. Nạp app được duyệt trong cửa sổ có người trực; không tự áp migration/restart shop từ task này. Kiểm giá/hàng/variant/cart/checkout/session/quyền/CRUD/media/feed/SEO, resource/error/429/latency; theo dõi30phút và sau đó theo tải thực. Chưa giảm RAM/pool/timeout/rate limit hoặc mua hạ tầng.
5. Hoàn tác source theo diff hẹp/hash-bound snapshot, giữ thay đổi có trước. Hoàn tác runtime bằng image được giữ trong lần deploy được duyệt. V1095 cần phương án dữ liệu riêng; không sửa/xóa lịch sử Flyway.


### Xác minh cuối và việc còn cần quyền

- Website805/805; Admin1.245/1.245; backend1.580/1.580, không failure/error/skip. Hai frontend lint/build và backend verify/package đều exit0. Web sinh97 trang. `final-gates.json` ghi lệnh/exit/thời gian; test XML/log môi trường không đưa vào bằng chứng công khai.
- Nhóm auth/cache/eviction32/32; nhóm password/legacy/admin-auth32/32 (những ca này cũng nằm trong bộ đầy đủ, không cộng trùng). Bốn kiểm thử hash Boot cũ được giữ nguyên. [password-dummy-targeted-summary.json](evidence/performance-2026-11-13/password-dummy-targeted-summary.json), [independent-password-dummy-qa.json](evidence/performance-2026-11-13/independent-password-dummy-qa.json).
- Kiểm cấu hình ingress nguyên vẹn và hai biến thể cố tình tháo chốt đều đạt. Cấu hình CI nginx/Compose parse đạt; không khởi động nginx/server mới khi kiểm syntax. Helper25/25 Python, 4/4 Node, Node syntax và baseline3file đạt.
- Quét offline toàn bộ source dự kiến công bố bằng Gitleaks8.24.2 (binary chính thức đã đối chiếu checksum): lượt cuối0finding/exit0. Lượt đầu5 cảnh báo đều là4 SHA256 source và1 SKU công khai. Chỉ đổi cách gắn nhãn checksum/SKU, kiểm round-trip giữ nguyên mọi giá trị và không có code caller cho nhãn cũ; không sửa rule/allowlist/ignore. Giữ [kết quả đầu](evidence/performance-2026-11-13/secret-scan-initial-summary.json), [triage](evidence/performance-2026-11-13/secret-scan-triage.json), [kết quả cuối](evidence/performance-2026-11-13/secret-scan-summary.json). Đây không phải quét toàn bộ lịch sử Git hay chứng nhận không có PII. Source công cụ: [Gitleaks v8.24.2](https://github.com/gitleaks/gitleaks/releases/tag/v8.24.2).
- Owner đã yêu cầu tiếp tục bước snapshot/CI ngày14/11. Snapshot đã commit/push trên nhánh `ci/performance-validation-20261114`, main/index gốc không đổi. Công cụ không có workflow-dispatch nên dùng push trigger public-only đã được giới hạn; [CI sửa cấu hình](https://github.com/vominhduc11/bigbike/actions/runs/43522719254) đang chạy thật tại `543a97d8`. Chưa có bảng Before/After hệ thống từ xa hoàn tất; không xác nhận quota/billing tài khoản bằng suy đoán.

**Chưa có nghiệm thu tải/website/media toàn hệ thống hoặc production.** Những giới hạn ở mục7–8 vẫn còn nguyên; số test xanh không thay thế các phép đo thiếu.

### Tiếp tục GitHub/CI — 14/11

Đã xác minh repo public, SSH đọc remote và quyền push. Owner yêu cầu tiếp tục phần
còn thiếu sau khi bước snapshot/CI đã được nêu. Workflow dành riêng nhánh CI; không
merge main/deploy shop. Theo [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
(kiểm 14/11), standard hosted compute public miễn phí, log/job summary không tính
artifact allowance. Không dùng cache/upload artifact/custom runner; không đổi budget.
Kết quả log chỉ JSON allowlist nén có checksum, tối đa 1MiB nén/job; XML/log ứng dụng,
cookie, dump, env và traces giữ riêng trong runner tạm. Không tuyên bố đã audit billing
tài khoản. Gói helper thêm 3 bài kiểm giao nhận kết quả; tổng 24/24 đạt.

QA source độc lập 14/11 xác nhận ranh giới dữ liệu/dịch vụ; chỉ ra thiếu chẩn đoán CI.
Đã thêm mã phân loại lỗi cố định và mốc tiến trình; không xuất stderr/log ứng dụng.
Đã sửa bộ nhận diện source để giữ OID gitlink công cụ editor có trước mà không đọc
hay khởi tạo thư mục đó; bài kiểm nguồn Git tách biệt chứng minh phạm vi này.

Lần CI đầu [43521704761](https://github.com/vominhduc11/bigbike/actions/runs/43521704761)
đã chạy thật tại snapshot `92164a62`: boundary/secret-artifact guard đạt, Admin
1.242/1.245 đạt và 3 thất bại. Không nhận màu xanh từ local thay remote. Tái hiện
cùng số lỗi khi đưa VITE_STOREFRONT_BASE_URL của build CI vào 3 tệp unit (60/63);
unset biến riêng trong lệnh unit được 63/63, không sửa source app/assertion.
Bản build và browser vẫn dùng localhost riêng. Lưu hai báo cáo sanitized
ci-unit-env-reproduction.json / ci-unit-env-corrected.json. Reporter bổ sung tên
ca/vị trí source và mã lỗi cố định; không xuất giá trị matcher/log thô.

Bổ sung official web-vitals@5.1.0 chỉ trong công cụ lab, không dependency ứng dụng.
4 kiểm integrity đạt; Chromium trang HTML tách biệt đã có callback click thật.
Headless có thể không phát native hidden khi điều hướng: số đo là interim lab,
ghi actual hidden count/finalized flag; có thể thiếu click cuối checkout. Không
giả visibility event và không gọi kết quả là field INP/INP hoàn chỉnh của phiên.

### QA thương mại và sửa fixture CI — 14/11

QA độc lập phát hiện/tái hiện thêm hai lỗi, không tính là tối ưu hiệu năng mới:

- Giỏ nhận mua sản phẩm ngừng bán dù còn publish/còn hàng. Chặn thêm/tăng lượng,
  đánh dấu dòng không khả dụng và kiểm lại khi checkout, cho phép khách xóa/giảm
  lượng và khôi phục khi shop bán lại. Căn cứ STATE_MACHINES mục discontinued.
- Khi tăng giá, checkout báo409 nhưng giá giỏ không đổi, khách không thể phục hồi
  theo thông báo. Chỉ ngoại lệ xem lại giá trước tạo đơn được commit giá/tổng giỏ
  đã kiểm, giải phóng đúng reservation chưa hoàn tất; các lỗi khác rollback như cũ.
  Không tạo đơn/thanh toán/thông báo trước409; retry cùng khóa tạo đúng một đơn.
  Căn cứ Catalog Availability, ACCEPTANCE_CRITERIA COD-only recovery và API_CONTRACT
  Commerce Mutation Contracts đã làm rõ trước code.

Trước sửa3/3 ca thất bại đúng nguyên nhân. Sau sửa86/86 ca tập trung đạt, gồm8 ca
hồi quy mới; giữ nguyên mọi assertion có trước, cả snapshot giỏ bình thường. Đây
là MockMvc/H2 với transaction thật, chưa phải PostgreSQL/request tải thật. Lead đã
review diff độc lập và đang chạy toàn bộ backend UTC; commerce_checks.py chuẩn bị
kiểm realAPI/PG trên hai fixture riêng, tách khỏi sản phẩm đang đo PDP. Không sửa
dữ liệu shop. Chi tiết: independent-commerce-qa-2026-11-14.json.

CI43522719254: cả hai frontend lint/test/build đạt (Admin1245, web805). Backend
1579/1580, fail duy nhất kiểm doanh thu: fixture lấy ngày hostUTC nhưng chèn đơn
vào Instant.now thuộc ngàyVN kế tiếp; không skip/error. Sửa timestamp hai đơn thử
thành trưa ngày đang yêu cầu tại Asia/Ho_Chi_Minh, giữ assertion500000 và source
báo cáo. Căn cứ REPORT_RULE_008; ci-report-calendar-fixture.json. Chưa nhận Before/After
tải hệ thống vì gate chủ động dừng đúng trước stack.

Lead hoàn tất verify backend ởUTC:206 suite/1588/1588,0 failure/error/skip, package
exit0 (12phút47giây). Bằng chứng backend-commerce-utc-full-summary.json và
lead-commerce-integration-qa.json. Đây là kết quả mới sau8 ca thương mại, không
thay/sửa số1580 lịch sử. Chuẩn bị thêm10k nháp qua import hiện hữu; kiểm parser,
quyền/rate,gia hạn đăng nhập bình thường, tài nguyên/timeout/partialcommit và24 lần
đọc trang lấy mẫu ASC/DESC. Helper38/38Python+4/4Node đạt; chưa gọi là đã nhập/đo10k.
PG lab1GiB, job90phút dùng cùng resource cả hai bản trên public standard runner;
không tăng tài nguyên/chi tiêu shop. Source-only frozen-source-proof.json là mốc13/11;
phép đóng băng toàn cây của commitCI mới phải được chạy lại bởi run_ci.py, giữ cả
commercefix/calendarfix và mọi thay đổi có trước trong cả hai bản.

Tiếp tục15/11: kiểm lại workspace/main/index, container shop vẫn healthy/không thay;
source ban đầu2991 tệp không có thay đổi ngoài25 tệp có chủ đích. Helper38Python+
4Node chạy lại đạt; baseline3file/ingress/Compose/YAML đạt. Quét snapshot công bố
phát hiện một publicIdempotency-Key thử bị nhận nhầm credential; chuyển thànhUUID5
từ ID fixture/ngữ cảnh (cùng giá trị hai bản), không đổi rule/ignore. Lượt quét lại0.
Chưa có đo toàn stack thành công; hai lượtCI trước dừng đúng tại regression, lỗi
đã có bằng chứng/sửa/verify. Bản tích hợp mới đang được công bố lên cùng nhánhCI.

### Kiểm tiếp15/11: lỗi dữ liệu thử và công cụ cache

CI43670539154 tại f85d92: hai frontend đều lint/unit/build đạt; backend1586/1588,
0skip/error, hai lỗiHomepage nên stack chưa chạy. Tái hiện bằng chính AdminMutation
chạy trướcHomepage:56ca/2fail. Suite trước đổi danh sách nổi bật và thêm danh mục
đầu trang; seedINSERT-WHERE-NOT-EXISTS không hoàn nguyên dữ liệu. Featured dùngSQL
pagination, không quy lỗi này cho cache sản phẩm production. Tách H2/context riêng
choHomepage, giữ cache thật/TTL và mọiassertion.56/56 tập trung và206suite/1588/1588
verifyUTC sau sửa đều đạt (13phút05giây). Không tắt test để xanh.

QA phát hiện context.route tắt HTTPcache: nhãn warm của công cụf85 không hợp lệ;
chưa có browser measurement từf85 vì gate đã dừng. Thay bằng proxyloopback chỉtừchối,
khôngresolve/forward upstream; cachevẫn bật, xóa HTTPcache trước lượt đầu rồi đọc lại
và ghi cachehit. BàiChrome thật với worker/serviceworker/OOPIF/HTTP/HTTPS/WS chứng
minh đích cấm0TCPconnection, asset1→1 khi lặp,1→2 khi clear, private no-store khônghit.
Đây là kiểm giao thức công cụ, chưa phải latency BigBike; không chứng nhậnUDPtoàn diện.

Bổ sung internalWEB_REVALIDATE bằng secretCI sinhriêng, bật trên cả hai backend đo
saurestore; chỉ bỏ URL lúc provisionchưa cóweb. DùngAdminPATCH→H1thật thay đổi/khôi
phục, không gọi tắt endpointđặcquyền. So sánh từchối config/resourcekhácgiữa hai bản.
Cơchế resume frontend chỉ reusef85 khiGitchứngminhhaiapp+reporter+lệnhgate nguyên
vàGitHub xác nhận cảhaijob+lint/test/count/buildthànhcông; mọi thiếu/chệch chạy lại.
Backend luôn kiểm mới. Helper44Python+6Node đạt vànativecacheproofđạt; stackthật
vẫn chưa hoàn tất. Bằng chứngHomepage/cache/CIintegrationtách riêng trongevidence.

Run43676719268/c889edc8: boundary đạt, frontend reuse có proof thật từf85, backend
trênGitHub đạt. Stack vẫn bịskip bởi implicit success củaGitHub qua ancestor đãreuse.
Không nhận workflowgreen là nghiệmthu tải. Sửa jobstack sang always() kèm điều kiện
backend.result==success vàpush/full-stack đãduyệt, không bỏ gateBackend. Chưa có
Before/Afterhệthống từrun này.

### CI15/11: đã chạy tới bước dựng hệ thống, chưa đo được

Run43677437126/7ee51428: backend1588/1588,0fail/error/skip; frontend reuse có
proof; native browser cache/egress đạt. Build backend đạt, Compose khởi động
PostgreSQL/Redis/MinIO thất bại; không có Before/After/API/browser/media latency.
Lỗi cũ chưa lưu đủ mã phân loại nên không gọi kiểm registry trên host là stderr CI.
Kiểm riêng endpoint công khai: Postgres/Redis manifest200; MinIO DockerHub401
(token không có quyền pull), repository404; Quay401 sau authchallenge thường.
Release chính thức GitHub còn binary đúng phiên bản, digest/checksum trùng nhau.
Thay nguồn image chỉ trong lab bằng binary đã pinSHA256, build một lần dùng cả hai
bản; Debian runtime khác UBI shop nên ghi rõ giới hạn. Không đổi rootCompose,
không nâng phiên bản, không dùng mirror vô danh. Bổ sung phase infrastructure-start
và mã lỗi registry/network/config cố định, không xuất log/credential.46Python+6Node
và ingress/baseline đạt; chờ chạy thật để xác minh. Bằng chứng ci-stack-startup-2026-11-15.json.
QA độc lập tải/kiểm118849720byte và --version đạt; SHA256 binary phát hành còn
trùng hoàn toàn /usr/bin/minio trong container shop (chỉ đọc sau dockerps). Vì vậy
server executable không đổi byte; runtimebase vẫn là khác biệt cần ghi nhận.

### CI15/11: MinIO đã dựng thành công, sửa đường kết nối công cụ đo

Run43678807306/1470d418: backend1588/1588; officialstorage-image đạt checksum và
version, backendimagebuild đạt, cảPostgres/Redis/MinIO healthy. Tạo bucket từ host
bị ConnectionRefused tại localhost19000. ExactDocker28.0.4 libnetwork/endpoint.go
không ProgramExternalConnectivity khi internal=true; container healthy không
chứng minh cổng host đã mở. Giữ mạng không có đường ra ngoài, bỏ ports vô hiệu;
chuẩn bị TCP relay loopback tới đúngIP thuộccontainer/dựán/mạng đã kiểm chứng.
Không thêm egressbridge, không sửa firewall/daemon, không đổi app/quyền/rate. Cùng
relay trên hai bản và ghi giới hạn hop mạng thêm. Chưa có số đo ứng dụng.
Bằng chứng ci-internal-network-2026-11-15.json; QA tiếp theo kiểm protocol/halfclose/
lifecycle/đích cấm bằng helper-ownedTCP fixture, không mockứngdụng trong phép đo.
Sau tích hợp relay:54/54Python và6/6Node đạt; nativeTCP1MiB giữ nguyên bytes,
full-duplex/streaming trướcEOF/halfclose/capacity/retarget/shutdown đạt. Compose
render đủ7service, internal=true, khôngportbinding vôhiệu; ingress/negativecontrol
và baseline3file đạt. Đây là test công cụ truyền tải, chưa phải latency BigBike.

QA độc lập rà tiếp phân trang Admin: hai-lượt-SELECT thêm khoảng trống cập nhật
đồng thời giữa key/tổng và row; chưa đủ tương đương chỉ nhờ so dữ liệu bất biến.
Hướng hẹp hơn là giữ root-read một lần, sort/lấy trang trước mapper/quan hệ; vẫn
cần profile API thật và chứng minh output. Chưa triển khai hoặc đổi isolation.
Chi tiết: [admin-pagination-followup-2026-11-15.md](evidence/performance-2026-11-13/admin-pagination-followup-2026-11-15.md).

### CI15/11: hệ thống thật và10k sản phẩm đã chạy, PDP500 còn điều tra

Run43679936664/216deb70 vượt hạ tầng/TCP/bucket, schema+đăng nhập+40 sản phẩm,
100batch import validate/commit đủ10.000 nháp (404,159giây); snapshotDB2.303.121byte
và3object/123.809byte được capture/restore trong job riêng; hai frontendproduction
đãbuild/chạy. Trên bảnBefore,24lượt đọc trang ASC/DESC1/2/250/251/499/500 đềuđạt
tổng10.000,khôngchồnglấn,lặplạistable (toànpha27,21giây). Không phải P95tải; After
chưa chạy, chưa đối chiếu tương đương hai bản. Chưa dùng những thời gian này như
bảng Before/After. Bằng chứng ci-real-stack-partial-2026-11-15.json có checksumbundle.

Lỗi GETPDP thử số0006 trả500 ở đầu kiểmrevalidation, trước mọi sửa tên. Chưa rõ
nguyênnhân; bổ sung chẩnđoán cốđịnh/khôngpayload trước cleanup và probeGETtừweb
container để tách network/API khỏi render, không đoán sửa app. QA tìm thêm lỗi
chắcchắn ở bước kế: PATCHname thiếutranslations.en.name sẽ400 theo
TRANSLATION_RULE_002. Harness đã đọc tênEN thật từAdminDetail, giữnguyên cả khi
sửa/khôi phục; kiểm restore khi request/observationfails. Đây chưa sửaPDP500.
62Python+6Node đạt; khôngtắt kiểmtra và khôngđổi dữliệu shop.

### Lỗi đóng gói web — đã sửa nguồn, chờ build và kiểm lại container

Run 43697879265 / 0fd57, attempt 2: bảy dịch vụ chạy, không OOM. Probe API từ web
trả 200 trong 44,934ms; PDP trả 500 và log web có mã node_module_missing. Rà hai
chunk Webpack 9527/9364 phát hiện bốn file URL css-tree trỏ về thư mục máy build.
Nhánh ESM của css-tree 3.2.1 dùng createRequire(import.meta.url) để đọc patch.json
và MDN. Dữ liệu thực sự có trong standalone, nhưng đường dẫn đọc đã bị cố định.
Phép thử Node cấm đọc thư mục gốc báo ERR_ACCESS_DENIED tại đúng patch.json.
Đối chứng nạp CJS thật trong artifact vẫn parse/walk/lexer/generate thành công
với quyền đọc chỉ dành cho artifact. Local PDP 200 khi thư mục build còn tồn tại
không chứng minh gói có thể chuyển sang máy/container khác.

Docs Deployment/Testing cập nhật trước code. Cấu hình serverExternalPackages cho
css-tree giúp Node tìm dữ liệu trong package được triển khai. Không đổi phiên bản,
quy tắc lọc HTML/CSS hoặc bundle browser. Giữ sửa đóng gói giống nhau ở hai bản đo;
không tính thành lợi ích độ trễ của ba tối ưu đang so sánh. Gate sau Webpack và
khi dựng cả hai image từ chối đường dẫn máy build, kiểm CSS/MDN thật dưới quyền
filesystem giới hạn, và từ chối symlink ra ngoài artifact.

Web lint, 805/805 kiểm thử, 68 Python và 6 Node đạt. Production build mới và Docker
PDP chưa xác minh. Bằng chứng: standalone-css-portability-2026-11-15.json,
ci-pdp-failure-2026-11-15.json, web-portability-unit-results.json. Có 27 tệp gốc được
sửa có chủ đích; toàn bộ tệp gốc khác và main/index được bảo toàn.

### Tiếp tục16/11: CSS đã qua runtime; sửa giỏ và cache quản trị

Run43702380890/7ce đã vượt cả frontend, backend1588 và chốt đóng gói CSS. Trên
hệ thống thật, HTML sản phẩm phản ánh đổi tên rồi khôi phục từ Admin, mỗi lần
quan sát đầu tiên đều đạt. Đây là kiểm chức năng, không phải P95 hoặc INP.
Lượt chạy dừng ở assertion mã sản phẩm của giỏ, trước checkout/media/browser/load.
Source xác nhận sản phẩm mới có ID prod_* và biến thể var_*, còn CartMapper lấy
cột UUID cũ đang null. Đã sửa về product_pk/product_variant_pk với fallback UUID
cho bản ghi cũ; không làm yếu assertion, đổi giá, tồn kho hay quy tắc chọn biến thể.

QA độc lập phát hiện cache quyền và trạng thái quản trị có thể tái lưu kết quả đọc
cũ sau invalidation. Không TTL nên các yêu cầu sau có thể nhận dữ liệu cũ lâu dài.
Bốn kiểm thử có latch tái hiện thất bại trên source cũ; thêm generation và khóa
ngắn cho publish/evict, giữ DB ngoài khóa và hot reads không khóa. Hai cache không
đổi vai trò/quyền/TTL/chính sách phiên. Cart có hai assertion thất bại trên fixture
hợp lệ trước sửa; fixture đầu thiếu ID dòng giỏ được sửa và ghi riêng, không tính
NPE của fixture là lỗi ứng dụng.

Sau tích hợp,9 lớp/160 kiểm thử đạt,0fail/error/skip; gồm12 ca mới cho hai cache và
mapper. QA độc lập đọc source/test không thấy lỗi chặn. CI323 sau đó chạy lại
đầy đủ backend1600/1600, web805/805, Admin1245/1245,0fail/skip. Frontend đã chạy lại
do không lấy được chứng minh reuse trong jobCI; không gọi đó là reuse7ce;
full backend luôn chạy mới.69 helper Python và6 Node đạt. Có30 tệp gốc được sửa
có chủ đích, tất cả tệp gốc khác và main/index giữ nguyên. Không áp migration hay
thay dịch vụ shop. Hai quyết định nghiệp vụ còn chờ owner; chưa tự sửa lời mời
SUPER_ADMIN hoặc bắt buộc chọn biến thể.

Bằng chứng: ci-css-fixed-gates-2026-11-16.json, ci-css-runtime-fixed-2026-11-16.json,
admin-cache-cart-before-2026-11-16.json, cart-mapper-valid-fixture-before-2026-11-16.json,
admin-cache-cart-after-2026-11-16.json và admin-cache-cart-fixes-2026-11-16.json.


### CI16/11: giỏ, checkout và giao dịch thật đạt; upload MP4 bị từ chối

Run43790978933/323421 chạy lại đủ805web/1245Admin/1600backend,0fail/error/skip.
Trên Before realPostgreSQL, giỏ giữ đúng mã sản phẩm tạo quaAdmin; tổng giá200000,
CODcheckout tạo đơn; hai giỏ khách và hai hồ sơ tài khoản không lẫn dữ liệu,
response riêng cóno-store; không đăng nhập bị chặn APIAdmin. Thao tác đổi giá trả409,
giỏ cập nhật giá mới, thử lại và phát lại cùng khóa chỉ tạo một đơn/payment/reservation;
những lần bị từ chối không tạo dữ liệu thừa. Ngừng bán chặn thêm/tăng số lượng/checkout,
đánh dấu không mua được và hoạt động lại khi khôi phục riêng sản phẩm thử.

Ba ca PNG alpha320/1600/2400 đều tải lên, download đúng bản gốc đang lưu, giữalpha96,
metadata và giới hạn chiều rộng; tải riêng không đăng nhập bị chặn. Sau đóclip.mp4
bị400. Các thời gian Before riêng được giữ trong bằng chứng, không so với component
benchmark hoặc gọi là cải thiện. Cả7service đangchạy/khôngOOM; browser/Lighthouse/
APIload/After chưa chạy. [Bằng chứngruntime323](evidence/performance-2026-11-13/ci-commerce-runtime-2026-11-16.json).

Tái hiện với tệp H264 MP4 doFFmpeg tạo và đúngtika-core3.2.2: cả8192byte đầu và
cảtệp đều được Tika gọi làvideo/quicktime. Định nghĩa trongJAR chỉ nhậnmajorbrand
mp41/mp42 trực tiếp; fileMP4 cómajorisom vàcompatiblemp41 rơi vào nhánh generic.
Không đổifixture sangbrandkhác, không cho phépMOV hoặc tinđuôi tệp. CanonicalMedia
đã nêu cách tinh chỉnh MIME bằngboxftyp đầy đủ, có chặnđộdài/cănchỉnh/brand, trước
khi sửa code. Đây là sửa tính đúng giống nhau ởhai bản, không phải tối ưu latency.

QA độc lập cũng phát hiện kịch bản tìm kiếm chỉ chờURL. Harness kế tiếp phải so
kết quả thực hiện trên màn hình với trangAPI công khai cùngtham số; ghi rõAPI được
làmấm bởi lượt đọc tham chiếu, không tự saoquy tắc khớp2/3 từ. Đã sửa sourceharness,
chưa chạy trên browser mới; kết quả323 không được nâng phạmvi theo code mới.


### MP4 và mở rộng nghiệm thu tiếp theo — nguồn chuẩn bị16/11

Tinh chỉnh riêng nhánh genericQuickTime củaAdmin: firstftyp đầyđủ trong8192byte,
majorisom/iso2 vớicompatiblemp41/mp42 và video handler đúngđườngmoov/trak/mdia/hdlr.
Giới hạn1024box/depthcốđịnh, bỏqua payload, kiểm độdài/overflow/extendedheader;
không lấy tênđuôi làm bằngchứng, không alias toànbộQuickTime. CóvideoH264 thậtcả
moovđầu vàmoovcuối, audio-only thật, negativepayload/wrongpath/truncated/budget.
DirectTikaMP41/MP42 giữhànhvi cũ; không chứngnhận giải mãcodec hoặc mọiđườngaudio.
Không tănggiới hạn/concurrency/timeout, không thêmdependency/migration hoặc viếtlạiobject.

Before25ca có4errors đúngnhánhMP4hợplệ bịValidation; After31caMP4 đềuđạt. Full
local cleanverify ởUTC đạt210suite/1631/1631,0fail/error/skip vàpackage;80Python,
6Node,baseline3file vàingressnegativecontrol đạt. QuétGitleaks publicationkhông finding.
QA source độc lập không thấyblocker, cóchứngminh riêng audioisom/mp41 cầnvideo-handler.
Căn cứcanonical `BUSINESS_RULES.md` Media/MEDIA_RULE_013 và `INTEGRATION_GUIDE.md`
Media Integration Policy. Hoàn tác riêngrefinement/helpers; không cầnrollbackdata.
[Chi tiếtMP4](evidence/performance-2026-11-13/mp4-mime-fix-2026-11-16.json),
[fullbackend](evidence/performance-2026-11-13/backend-mp4-full-2026-11-16.json).

Sau tấtcảphépđo ởmỗibản, harness tạo sảnphẩm/thuộctính/hai giátrị riêngquaAPIthật,
kiểmgiỏvới biếnthểđượcchọn, mãchuỗi/giá kếthừa/tổng và409 khôngđổigiỏkhi hếthàng.
Tiếpđó kiểmXML/header/SKU/giá/stock/group/option/image, sáulượt trangđích/chuyểnbiếnthể
ở375/768/1440, SSR/schema/canonical vàảnhsảnphẩm. Khôngđụng40/10k hàng dùngđo.
LocalInventory thiếucode kiểm503GET/HEAD; positive cầncodeđãcấuhình, khôngtựbịa.
Đây mớilàsourceharness/helpertest, chưa phải Merchant/runtime/Googleaccount acceptance;
không chốt thayowner chínhsách thiếu biếnthể hoặc resendinviteSUPER_ADMIN.
[Phạmvichuẩnbị](evidence/performance-2026-11-13/merchant-preparation-2026-11-16.json).


### Tác vụ nền và trần lượt AI — phát hiện16/11 (quyết định đã chốt, xem cập nhật17/11)

Đã kiểm nguồn đủ20 khai báo Scheduled/Async trong15 tệp và đối chiếu các repository,
giao dịch, cơ chế nhận việc, giới hạn từng lô và xử lý lỗi. Những kiểm thử thành phần
liên quan đã chạy trong bộ1631 được ghi đúng phạm vi; chưa chạy nghiệm thu lịch nền
hoặc đo tải tác vụ. Không suy ra bottleneck từ việc đọc thấy full-scan/list-bucket.
[Bằng chứng từng tác vụ](evidence/performance-2026-11-13/background-source-review-2026-11-16.json).

Có một sai khác xác nhận được: lớp kiểm duyệt đọc số kết quả AI đã lưu rồi mới gọi
dịch vụ, không giữ chỗ nguyên tử. Harness chạy đúng class hiện có với phụ thuộc giả
đã tái hiện hai tác vụ đều đọc0, gọi bộ giả lập2lần dù hạn mức1. Không gọi AI thật,
không phải số liệu sự cố hoặc chi phí production. Lượt bị lỗi được ghi SKIPPED nên
không vào số đếm; xóa đánh giá cũng làm mất dấu lượt đã dùng.

`BUSINESS_RULES.md` REVIEW_RULE_013 yêu cầu trần cứng, mỗi review tối đa một lượt,
không dùng bảng đếm riêng; nhưng `DATA_CONTRACT.md` và `API_CONTRACT.md` quy định
nguồn AI chỉ là kết quả hợp lệ, lỗi phải là SKIPPED, checked_at là lúc hoàn thành.
Không thể lặng lẽ đổi các ý nghĩa này để làm bộ đếm xanh. Đã hỏi owner giữa lưu lượt
đã gửi trong nhật ký sẵn có (giữ nguyên hiển thị), hoặc đổi nghĩa nguồn AI kèm hiển
thị/dấu vết sau xóa. Chỉ phần sửa cách tính lượt đang chờ quyết định; không tăng,
reset hạn mức, chặn quyền xóa hay thêm bảng/migration. CI cc59 giữ nguyên source.

CI cc59 đã đạt backend1631/1631,0fail/error/skip và đóng gói/PG bắt buộc; frontend
reuse7ce có chứng minh source/gate giống nhau, không gọi là chạy lại.
[Bằng chứng gate](evidence/performance-2026-11-13/ci-mp4-fixed-gates-2026-11-16.json).


### CIcc59: download ảnh lớn502 — chưa xác định nguyên nhân

Run43820985928 vượt regression1631 và dựng đủ stack/data. Sau functional/commerce
đạt, ảnhalpha1600 tải lên/tải về thành công; alpha2400 tải lên201 nhưng download
bản gốc riêng trả502. Run323 trước đó tải được đúng tệp lớn này. Cùng imageproxy,
PG/Redis và runner; cả7service còn chạy/khôngOOM, không có bằng chứng ảnh mới do
nhánh nhận diện MP4 làm lỗi (PNG không chạy nhánh đó). Chưa tới MP4, browser,
Lighthouse, loadAPI hoặcAfter; không lấy một lần chạy lại thành công để xóa lỗi.

Chưa sửa app/proxybuffer/timeout hay nới assertion. Bổ sung chẩn đoán cố định cho
nginx/MinIO và asyncstream, phân biệt HTML/JSON cùng mã lỗi thuộc allowlist, ghi
fixture/stage và relaycounters trước cleanup; không xuất payload/log gốc. Cần CI
mới để thu bằng chứng. [Lỗi download cc59](evidence/performance-2026-11-13/ci-large-download-failure-2026-11-16.json).


### Cập nhật17/11: media thật đạt, trình duyệt trang chủ chưa hoàn tất

Nguồn24fc792/run43826062280 đã chạy mới backend1631/1631, web805/805 vàAdmin1245/1245,
không fail/error/skip; hai frontend đều lint/build lại, standalone đạt. Không gọi là
reuse7ce. Lab dựng7dịch vụ thật và dữ liệu riêng; functional/commerce, revalidation
và24 lượt phân trang lớn đạt. Before vượt đủ13 ca ảnh/video: JPEG, PNG có/không alpha,
WebP, MP4 hợp lệ, hai ảnh batch; download đúng byte bản gốc đang lưu, PNGalpha96,
cap2000px, private download bị chặn nếu không đăng nhập và MP4 Range206.

Đây là bằng chứng runtime cho sửa nhận diện MP4. DownloadPNG502 của cc59 không tái
hiện nhưng chưa có nguyên nhân hoặc bản sửa được chứng minh. Thời gian upload/download
là wall time từng request, chưa tách truyền/xử lý/lưu trữ; không phải cải thiện A/B.
Sau đó browser dừng ở mobilehome trước khi ghi bất kỳ navigation metric nào. Bảy
service vẫn chạy/khôngOOM; mã connection_refused và stream_closed trong khoảng log
không đủ chứng minh nguyên nhân. Không có INP/Lighthouse/loadAPI/Adminsmoke/Merchant
hoặc After từ lần này. [Bằng chứng24fc](evidence/performance-2026-11-13/ci-media-runtime-browser-failure-2026-11-17.json).

Nguồn kế tiếp bổ sung stage trước khi chờ hero, HTTPstatus, số lượng DOM/ảnh hiển
thị/ảnh giải mã và số lỗi đã lọc; DOM probe có giới hạn1,5giây. Probe nội bộ kiểm
slider tổng hợp thuộc dataset. Không xuất URL/text/body/header/log gốc, không nới
assertion hoặc timeout ứng dụng.86 helperPython,8 Node,baseline3file và ingress
positive/hai negative controls đạt; QA độc lập không thấy lỗi chặn. Đây là công cụ
chẩn đoán, chưa phải sửa nguyên nhân trang chủ.

### Cập nhật17/11: giữ trần lượt kiểm duyệt AI bằng nhật ký hiện có

Owner đã chọn ghi lượt đã gửi vào nhật ký sẵn có và giữ nguyên cách hiển thị kết quả.
Đã cập nhật canonical trước source: BUSINESS_RULES REVIEW_RULE_013/AUDIT_RULE_001;
DATA_CONTRACT phần review/journal/retention; API_CONTRACT Audit Log; DEPLOYMENT_GUIDE
cutover. Không thêm bảng/column/index/dependency/migration, không nâng/reset hạn mức.

Khóa hàng cấu hình hiện có, đọc lại hạn mức/ngày Việt Nam sau khi lấy khóa, giữ chỗ
trong giao dịch riêng và bắt buộc lưu audit trước khi gọi provider. Lượt lỗi/timeout
và lượt đã xóa review vẫn được tính; cùng review chỉ được giữ chỗ một lần. Không đổi
nguồnAI chỉ dành cho phản hồi hợp lệ, trạng tháiSKIPPED khi lỗi hoặc checked_at hoàn
thành. Audit chỉ giữ version/reviewId/ngày, không chứa nội dung đánh giá hay dữ liệu
provider. Giữ lâu hơn12tháng chỉ với lượt treo chưa có dấu kết quả trong review còn
tồn tại, để tránh gọi lại; nhật ký thông thường giữ policy12tháng. Admin có nhãn
song ngữ và nhận diện đúng mã review cho action mới.

57 ca tập trung đạt, gồm10ca PostgreSQL thật về cạnh tranh hạn mức, trùng review,
lỗi/timeout, xóa và tái tạo service, audit rollback, cấu hình hiện thời, chuyển ngày
Việt Nam và retention. BộPG này dùng schema Hibernate riêng, Flyway tắt; provider
giả trong test, không có cuộc gọi trả phí. Không gọi đó là nghiệm thu scheduler hay
migration/runtime toàn hệ thống. QA độc lập phát hiện fallback mã review còn thiếu;
đã sửa phạm vi đúng action và API test12/12 đạt trong lần tích hợp. Admin lint/build
và1245/1245 đạt. Full backend cleanverify/đóng gói đạt211suite/1647/1647,0fail/error/skip,exit0;
Surefire có cảnh báo fork shutdown30giây sau System.exit(0), ghi riêng để điều tra,
không coi là lỗi assertion hoặc đã sửa shutdown.
[Fullbackend](evidence/performance-2026-11-13/review-ai-backend-full-2026-11-17.json). [Chi tiết](evidence/performance-2026-11-13/review-ai-journal-2026-11-17.json),
[Admin](evidence/performance-2026-11-13/review-ai-admin-gates-2026-11-17.json).

Triển khai cần đợi ngày Việt Nam mới sau khi worker cũ kết thúc; không khôi phục được
lượt lỗi/xóa vốn chưa được ghi trong lịch sử. Truy vấn audit quy mô production và
lịch nền/provider thật chưa đo. Hoàn tác code cũ có thể làm mất bảo đảm trần: operator
phải dừng paid calls nếu không bảo đảm được trước khi revert, giữ nguyên nhật ký.
Không có thay đổi shop/production trong phiên.42 tệp gốc được sửa có chủ đích;
2949 tệp gốc còn lại giống manifest, main/index nguyên trạng. Hai quyết định còn chờ
chỉ là chính sách bắt buộc chọn biến thể và quyền gửi lại lời mời SUPER_ADMIN.


Đã publish nguồn `fd47bf84fae5e82d129c809255ab05606709cd42` trên nhánh CI riêng;
[run44005539138](https://github.com/vominhduc11/bigbike/actions/runs/44005539138)
đang chạy, secret-artifact-guard đạt. Không commit/push main hoặc index gốc.

QA shutdown độc lập xác định cảnh báo Surefire thuộc lifecycle bộPG mới: context
Spring còn cache sau khi container test kết thúc, Hibernate create-drop đợi kết nối
lúc thoátJVM. Bản theo sau chỉ sửa test sang schema create trênPG dùng một lần và
DirtiesContext sauclass, giữ đủ10assertions.57ca tập trung chạy lại đạt, không cảnh
báo forcedfork/closedconnection; chưa có full mới cho hai annotation này. Bản này
chưa nằm trong fd47, sẽ tích hợp cùng lượt tiếp sau; không gọi lỗi teardown là rò
kết nối ứng dụng shop hoặc tối ưu latency.


### Phần chuẩn bị bổ sung17/11 (chưa có trong nguồn CI fd47)

QA độc lập cách đo đã tái hiện lỗi giữ số429 khi đọc body lỗi: source cũ ghi429 sau
khi đọc xong nên timeout/reset chỉ còn lỗi mạng. Bổ sung observed_http_statuses ngay
khi nhận header; statuses vẫn một kết quả cuối mỗi request, tỷ lệ lỗi không đếm đôi.
Chỉ2xx hoàn tất mới vào throughput/P50/P95/P99 thành công. Gặp429 dừng gửi mới ngay,
không retry/nới rate limit.15ca benchmark/comparison đạt, gồm hai assertion Before
thất bại và các ca200bodytimeout/429complete/4worker. Đây là sửa công cụ, không phải
bằng chứng timeout429 của ứng dụng. [Bằng chứng](evidence/performance-2026-11-13/api-429-collector-fix-2026-11-17.json).

Đã mở rộng functional fixture cho hai khách đăng ký bình thường: giỏ riêng, checkout
COD, ownlist/detail và chặn foreign404/signedout401; kiểmno-store cảsuccess/error,
không đổi nghiệp vụ xác minh email hoặc giả runtime.8helpernegativecontrols đạt;
chưa chạy trên hệ thống thật. Tổng helper hiện98Python/8Node, không nâng số kiểm thử
ứng dụng. [Phạm vi](evidence/performance-2026-11-13/private-account-preparation-2026-11-17.json).

QA nguồn riêng vềauth/cache/tracking chưa thấyblocker mới: allowlistpublicGET,
no-store cho cart/account/order/Admin, ownership404, eventID/chống trùngPurchase và
chePII trong tìm kiếm/vùngriêng. Đây là source review chọn lọc, không phải runtime
CDN/toànrole hoặc GA4/Meta/Clarity thật. [QA](evidence/performance-2026-11-13/api-privacy-source-qa-2026-11-17.json).


CI fd47 đã hoàn tất cả ba gate mới: backend1647/1647(211suitefiles),web805/805 và
Admin1245/1245,0fail/error/skip; lint/build hai frontend và đóng gói/PG bắt buộc đạt.
Lab7dịch vụ thật đang chạy, chưa có kết quả đo của nguồn này.
[Frontend](evidence/performance-2026-11-13/ci-journal-frontends-2026-11-17.json),
[backend](evidence/performance-2026-11-13/ci-journal-backend-2026-11-17.json).

Rà chéo công cụ còn bắt được EOF sớm với Content-Length: stdlib đọc từng khối có
thể không ném lỗi khi thiếu byte, nên source cũ tính200 bịcắt là thành công. Bản
sửa đang bổ sung kiểm hoàn tất body và kiểmHTTPResponse thật trênbyte inmemory,
không dựng ứng dụng giả. Kịch bản authenticated checkout mới cũng đã được giãn12,1s
để tôn trọng bucket5/phút/IP trước các commercechecks; không thay tier/identity/reset.
Bộhelperprivateaccount nay9ca đạt; vẫn chưa có runtime của kịch bản mới.


### Bàn giao17/11 lúc15:16 Việt Nam

CI fd47/run44005539138 đã kết thúc thất bại ở Before/mobilehome: HTTP200 nhưng0hero,
4ảnh tổng;7phản hồi rate-limited,6resourceerrors,1pageerror. Probe nội bộslider200,
1slider thuộcfixture códesktopURL/productlink.13media, functional/commerce đạt;
chưa cóAfter/APIload/Lighthouse. Chưa đủ bằng chứng chốt rate limit là nguyên nhân
hero trống hoặc đổiapp/proxy/timeout. [Bằng chứng](evidence/performance-2026-11-13/ci-journal-runtime-failure-2026-11-17.json).

Bộ backend đầy đủ sau sửa lifecycle đã đạt lại1647/1647,0fail/error/skip, đóng gói,
không forcedforkshutdown;14:53min. Chưa publish test lifecycle này.
[Full mới](evidence/performance-2026-11-13/review-ai-lifecycle-full-2026-11-17.json).

Hai agent chạm giới hạn sử dụng lúc đang sửa công cụ. Test Content-Length/chunked
mới đã có trongtest_benchmark_api.py nhưng benchmark_api.py chưa chặnEOF thiếubyte:
không coi patchCLhoàn tất hoặc helper mới nhất đạt. Cần hoàn tất, QA và chạy lại;
nguồn private-account đã thêm pacing12,1s và9helper đạt, chưa có runtime.

### Tiếp tục: kiểm tra body bị cắt

Bộ đo nay phát hiện EOF khi Content-Length còn thiếu, giữ mã HTTP đã quan sát và số byte nhận, ghi lỗi mạng và không đưa request vào mẫu thành công. Các ca HTTPResponse thật kiểm body đủ/thiếu, chunked và close-delimited; 102 helper Python, 8 Node và kiểm baseline 3 tệp đạt. Đây là sửa công cụ, chưa phải phép đo ứng dụng. Functional hai khách có 9 helper, chưa chạy runtime.

Rà nguồn trang chủ: banner không được dựng khi danh sách sau xử lý rỗng; dữ liệu lấy lúc dựng trang có thể khác probe thực hiện sau đó. Chưa có bằng chứng phân biệt lỗi lấy dữ liệu, cache, xử lý hay lỗi trình duyệt; không kết luận 429 là nguyên nhân. CI fd47 đã kết thúc thất bại, không còn đang chạy; chưa có After hoặc nghiệm thu hiệu năng. Chưa publish các sửa tiếp nối. Đối chiếu manifest: 43 tệp gốc thay đổi có chủ đích, 2948 tệp còn lại giống ban đầu, không thiếu tệp; main và worktree CI không đổi.

### Tiếp tục: phân loại lỗi trình duyệt và chạy CI mới

QA nguồn độc lập phát hiện HTTP client có thể trả byte từng chunk trong IncompleteRead; bộ đo nay cộng phần thư viện trả về, không lưu body. Số byte khi chunk bị cắt là mức tối thiểu, không khẳng định đủ byte trên đường truyền. Bộ chẩn đoán browser chỉ xuất nhóm nguồn/loại tài nguyên/mã HTTP và loại lỗi từ danh sách cố định, không xuất URL hay thông điệp. Không thay assertion, cấu hình bảo mật hoặc kết luận nguyên nhân banner. Kết quả local: 103 Python, 9 Node, baseline 3 tệp, ingress positive và hai negative controls đạt; gitleaks staged không phát hiện secret. QA nguồn không thay nghiệm thu runtime.

Đã publish commit `a565c8d9` trên nhánh CI riêng với collector, chẩn đoán browser, kịch bản hai khách và lifecycle test. [CI run 44052639972](https://github.com/vominhduc11/bigbike/actions/runs/44052639972) đang chạy; boundary đạt, chưa có kết luận hệ thống. Secret Artifact Guard run 44052639790 đạt. Full backend 1647/1647 của lifecycle đã chạy local ở phiên trước; hai khách chưa runtime. Không triển khai shop. Đối chiếu workspace gốc: 43 tệp ban đầu sửa có chủ đích, 2948 tệp còn lại giống manifest, không thiếu tệp; HEAD main không đổi. Worktree CI có thư mục `__pycache__` không track do chạy test, không thuộc commit.

CI `a565c8d9` đã kết thúc thất bại ở Before, bước media: bốn mẫu đã hoàn tất; upload `opaque-1600.png` thành công nhưng tải bản gốc riêng trả 502. Chẩn đoán proxy có nhóm header không hợp lệ trong cửa sổ năm phút, chưa chứng minh liên quan trực tiếp hoặc nguyên nhân gốc. Các lần trước từng xảy ra 502 với ảnh khác rồi không tái hiện. Functional hai khách, checkout, quyền xem đơn, no-store, commerce, revalidation và phân trang catalog đã đạt trên stack thật. Browser chưa chạy, không có After/API load/Lighthouse. Đã tách nhóm chẩn đoán header thành mã cố định cụ thể để lần sau phân biệt; không xuất log thô hoặc nới bảo vệ. [Bằng chứng](evidence/performance-2026-11-13/ci-diagnostics-a565-2026-11-17.json).

Chẩn đoán proxy đã được QA nguồn độc lập: mã tổng quát và mã cụ thể có thể cùng chỉ một dòng log, không cộng thành hai lỗi; log theo cửa sổ thời gian nên không chứng minh quan hệ nhân quả. 103 Python, 9 Node, baseline, ingress và quét secret staged đạt. Đã publish `5237e56c` lên nhánh CI riêng; [run 44058004783](https://github.com/vominhduc11/bigbike/actions/runs/44058004783) đang chạy; secret guard run 44058004698 đạt. Chưa sửa gốc lỗi 502 hoặc banner.

Run `5237e56c` đã kết thúc: boundary, frontend, backend và secret guard đạt; hai khách và commerce thật đạt lần nữa. Before dừng khi tải riêng `clip.mp4` trả 502 sau 3 ảnh thành công. Proxy ghi dấu invalid/duplicate header, backend ghi async response unusable/stream closed/message conversion trong cửa sổ 5 phút; chưa gắn đúng request nên chưa xác định gốc lỗi. Không có browser/After. [Bằng chứng](evidence/performance-2026-11-13/ci-diagnostics-5237-2026-11-17.json). Chuẩn bị chẩn đoán cùng dòng log request tải media, chỉ xuất nhóm cố định; kiểm âm loại tên header xuất hiện ở query/giá trị. 104 Python đạt, 9 Node/baseline/ingress đạt trước sửa nhỏ chẩn đoán cuối; không nới assertion hoặc bảo mật.

QA độc lập đã kiểm phần chẩn đoán cùng dòng: mã là allowlist, test âm query/value và khác dòng đạt; nếu định dạng log không khớp thì thiếu nhãn, không chứng minh không có lỗi. Đã publish `71ffe756` và chạy [CI 44063514667](https://github.com/vominhduc11/bigbike/actions/runs/44063514667); secret guard 44063514592 đạt. Chưa có sửa nguyên nhân gốc.

Run `71ffe756` kết thúc thất bại ở Before/browser. Hai khách/commerce và 13 media đạt; homepage HTTP200 nhưng không hero, 4 ảnh; 10 phản hồi 429 tại cửa web gồm 4 fetch, 3 image, 2 script, 1 stylesheet; 1 pageerror, 6 resourceerror. Slider probe sau lỗi vẫn200/có fixture. Proxy có dấu duplicate header cùng dòng đường tải media nhưng không xác định request nào thất bại hay header nào; 13 media lần này đều pass. Không đủ xác định 429 là nguyên nhân duy nhất banner trống; không có After. [Bằng chứng](evidence/performance-2026-11-13/ci-diagnostics-71ff-2026-11-17.json).

Đã bổ sung quan sát marker trong byte HTML của response điều hướng ban đầu, chỉ chạy sau lỗi và xuất boolean, không gửi request phụ hay lưu nội dung. QA chỉ ra cần xóa response cũ trước mỗi điều hướng; đã sửa. Marker trong byte chỉ là dấu hiệu hỗ trợ, có thể nằm trong comment/script, không tự chứng minh DOM SSR; giới hạn 4 MiB kiểm sau khi nhận body. Local 104 Python/10 Node, baseline/ingress, staged secret scan đạt. Đã publish `b3993c44` trên nhánh CI; [run 44068649404](https://github.com/vominhduc11/bigbike/actions/runs/44068649404) đang chạy. Chưa sửa gốc lỗi 502/banner.

Run `b3993c44` đã kết thúc thất bại ở Before/media: 9 mẫu đạt, upload `photo-320.jpg` đạt nhưng tải bản gốc riêng trả 502. Chẩn đoán có invalid/duplicate header cùng dòng với đường tải media trong cửa sổ log, nhưng không xác định request lỗi hay tên header; không đủ gán nguyên nhân gốc. Hai khách đạt; browser không chạy nên quan sát HTML ban đầu chưa được thực thi. Không có After/API load/Lighthouse. [Bằng chứng](evidence/performance-2026-11-13/ci-diagnostics-b399-2026-11-17.json).

### Tiếp tục 18/11: đồng bộ cách khởi động lab với website thật

Đối chiếu `DEPLOYMENT_GUIDE.md` mục Deployment Notes và Dockerfile thật phát hiện lab trước đây gọi thẳng `server.js`, bỏ `docker-entrypoint.mjs` tự gửi yêu cầu làm mới cache khi khởi động. Đây là sai khác môi trường đo có thể ảnh hưởng dữ liệu trang chủ; chưa chứng minh đó là nguyên nhân banner thiếu. Đã sửa image lab chạy entrypoint thật, hỗ trợ hai vị trí standalone, copy entrypoint vào context build, và yêu cầu quan sát phản hồi khởi động HTTP200 trước mỗi arm. HTTP200 chỉ chứng minh đã nhận lệnh; `revalidateTag(..., 'max')` không chứng minh dữ liệu đã tươi ngay. Hai arm giữ cùng quy trình; không thay đổi code website hay rate limit. Test cô lập dùng entrypoint thật với server thử đã kiểm cả hai layout, thiếu entrypoint, startup thành công/thất bại/quá hạn; QA nguồn độc lập đạt. Chưa có runtime CI cho thay đổi này.

Điều tra media bằng harness loopback độc lập trên Spring/Tomcat/security/async: 3000 lượt tải tuần tự đủ byte, không lặp Content-Length; harness không dùng MinIO, nginx hay cấu hình đầy đủ nên không loại trừ lỗi thật. Lab bổ sung log chỉ gồm mã kết nối, thứ tự request và status cho đường tải media, ghép nội bộ với dòng lỗi cùng kết nối; artifact chỉ lưu số đếm/mã cố định, không lưu đường dẫn, header, nội dung hay mã kết nối. Chỉ ghép lỗi xuất hiện trước access log của HTTP502 ở request đầu của kết nối, khi đúng một phản hồi media thấy trong cửa sổ log; log cắt ngắn hoặc thay đổi thứ tự vẫn có thể làm thiếu bằng chứng. Không retry hoặc sửa security. Local 108 Python/10 Node, baseline 3 tệp, ingress self-test và nginx config test cô lập đạt; chưa nghiệm thu hệ thống. Nhánh chính vẫn `4c4499ca`, 43 tệp ban đầu thay đổi có chủ đích, 2948 tệp khác giống manifest, không thiếu tệp.

Đã QA độc lập bản cuối: kết hợp ordinal request đầu, lỗi xảy ra trước access log cùng kết nối; cả hai log qua stderr, test âm lỗi đến sau đạt. Log thiếu/bị đổi thứ tự có thể bỏ sót, không có mã không chứng minh không có lỗi. Nginx local 1.18 kiểm cú pháp đạt, chưa thay thế runtime image CI. Preflight tại worktree: 108 Python/10 Node, baseline 3 tệp, ingress self-test và quét secret staged đạt. Đã publish `f5e8bd95` lên nhánh riêng; [CI 44280826653](https://github.com/vominhduc11/bigbike/actions/runs/44280826653) đang chạy; không triển khai production.

Bổ sung phép thử tải media bằng backend thật/Tomcat trên loopback trong network namespace riêng, H2 memory và MinIO giả, đăng nhập JWT/quyền thật: 500/500 tải đủ 2 KiB, không thấy trùng hai header được kiểm. Không dùng nginx/Redis/MinIO thật; HTTP client có thể không lộ sai lệch raw wire, scheduler chưa chứng minh tắt nhưng không có đường mạng hoặc DB shop. Không suy ra lỗi 502 đã hết. [Bằng chứng](evidence/performance-2026-11-13/media-isolated-repro-2026-11-18.json).

Đã chuẩn bị thêm đếm response cửa web theo loại và sự hiện diện `next-router-prefetch`, không ghi URL hay giá trị header: snapshot theo từng navigation từ trước goto đến 2 giây sau load; request fail trước response không được đếm, response của navigation trước có thể hoàn tất trong cửa sổ, không suy ra rate/s; header vắng không loại trừ mọi loại prefetch. QA nguồn độc lập đạt, xóa snapshot sau mỗi lượt để không quy nhầm khi lỗi tại interaction/admin; 11 Node test đạt. Thay đổi này chưa có trong CI f5e8bd95 và chưa chứng minh 429 do prefetch.

Thử mở rộng cùng backend thật qua Nginx cục bộ 1.18 trong namespace riêng: 80/80 lượt đủ byte ở 1 KiB–2 MiB, 20 lượt mỗi cỡ; không thấy trùng hai header được client kiểm, proxy không báo mã lỗi cố định. MinIO giả, limiter tắt, H2 riêng; Nginx khác image CI và không kiểm raw wire nên vẫn không loại trừ lỗi CI. Kết quả bổ sung tại evidence media cô lập ở trên.
