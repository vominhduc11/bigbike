# Kiểm tra bốn hạng mục SEO BigBike ngày 02/12/2026

## Phạm vi và nguồn

- Website công khai tại BigBike.vn, bản web đang chạy trên cùng máy ở cổng 3000 và bản build thử nghiệm ở cổng 3018. Bản build đọc dữ liệu hiện hành từ backend ở cổng 8080. Riêng bản dịch bài viết dùng giá trị từ bản sao của dòng dữ liệu gốc sau khi chạy SQL trên PostgreSQL cục bộ cô lập.
- Xác nhận dịch vụ đang chạy bằng `docker ps`. Đọc phiên bản đang áp dụng và đúng một bài viết qua `docker exec bigbike-postgres … psql … SELECT`. Kiểm ảnh trong kho media đang phục vụ, nội dung công khai và hai URL đích bằng HTTP. Việc đọc dữ liệu và bản build thử nghiệm không thay đổi cấu hình các dịch vụ dùng chung.
- Căn cứ gồm `SEO_RULE_015`–`018`, `ARTICLE_RULE_003`, `PRICE_DISPLAY_RULE_001` và `ANALYTICS_RULE_001`–`006`. [Quy tắc kinh doanh](../business/BUSINESS_RULES.md)

## Nội dung và giá

- Dữ liệu danh mục có tám tên EN, trong khi ALT media dùng chung đang là tiếng Việt. Lưới EN dùng tên đã bản địa hóa của từng danh mục, với kiểu chữ câu cho nhãn viết toàn chữ hoa. Lưới VI giữ ALT đã lưu.
- Bài VI đang công bố có bảy loại gồm áo lưới, áo textile nhẹ, áo touring nhiều lớp, áo adventure, quần textile touring, jean hoặc cargo có giáp và bộ touring hoặc adventure đồng bộ. Bản EN cũ có năm loại. Nội dung sửa dùng đúng bảy loại, mô tả tìm kiếm mới và ảnh có sẵn của BigBike chụp người mặc đồ bảo hộ cạnh xe. Ảnh gốc rộng 750 × 422 và chỉ có logo BigBike. Hai danh mục cuối trả HTTP 200 trực tiếp trên BigBike.vn.
- SQL `V1101` chỉ áp dụng cho bản đã đối chiếu và giữ lại các bản được biên tập sau. Đã chạy trên bản sao PostgreSQL với bài hiện hành, bài khác và bản EN đã thay đổi. Chỉ bài đã đối chiếu được cập nhật. Lần chạy thứ hai giữ nguyên kết quả.
- Bộ định dạng dùng chung lấy dấu phân nhóm theo ngôn ngữ. Giá bán, giá gốc, phụ phí và tổng tiền tiếp tục đọc các số do hệ thống trả về. SKU đối chiếu là `QGH-ILM-PM1-S` giá 2.340.000 đồng. Sản phẩm đối chiếu khuyến mãi có giá bán 50.000 đồng, giá gốc 150.000 đồng.

## Core Web Vitals từ khách thật

Dữ liệu CrUX điện thoại ở phân vị 75, kỳ 01–28/11/2026, cấp tên miền có LCP **2,586 giây**, INP **120 ms** và CLS **0,00**. Ba chỉ số của riêng URL trang chủ thiếu số liệu cho kỳ này. Khoảng đo này có trước bản sửa. [CrUX Vis cho BigBike.vn](https://cruxvis.withgoogle.com/#/?view=cwvsummary&url=https%3A%2F%2Fbigbike.vn%2F&identifier=origin&device=PHONE&periodStart=0&periodEnd=-1&display=p75s)

## Đo Lighthouse mobile

Lighthouse 12.8.2, Chromium headless, cấu hình mobile 412 × 823, DPR 1,75, mô phỏng 150 ms RTT, 1.638,4 Kbps và CPU chậm 4×. Ba lượt tuần tự mỗi nhóm, mở trang chủ VI với phiên trình duyệt mới. Giữ GA4 và Meta hoạt động khi đo. Đối chiếu bản trước và sau qua hai cổng nội bộ trên cùng máy. BigBike.vn có thêm đường truyền và lớp Cloudflare.

Hai CSS chặn hiển thị trên BigBike.vn có tổng dung lượng khoảng 39,6 KB. Trung vị dấu vết gốc ghi nhận 43 ms chờ bắt đầu tải ảnh, 213 ms tải ảnh và 313 ms từ tải xong tới hiển thị. Ảnh chính được tải ưu tiên. JavaScript của trang cùng GA4, Meta và script ở Cloudflare chiếm các tác vụ dài. Dấu vết gốc và kết quả Lighthouse mô phỏng dùng thang thời gian riêng.

Bản sửa giữ ảnh chính trong HTML và dùng thao tác cuộn của trình duyệt cho banner. Các nút, liên kết, đổi ảnh tự động và thao tác kéo vẫn có mặt. Trang chỉ tải giao diện tìm kiếm và giỏ nhanh khi khách mở. Hai bộ đo lường giữ hàng đợi sự kiện, tải thư viện ở thời gian rảnh sau khi tải trang và dùng quy tắc quyền riêng tư hiện hành. Ảnh nền video tải theo vị trí hiển thị. Bản build không có cấu hình Sentry tránh tải bộ ghi phiên.

| Nhóm | Lượt | Performance /100 | LCP (giây) | TBT (ms) |
|---|---:|---:|---:|---:|
| BigBike.vn trước khi sửa | 1 | 54 | 3,918 | 4.699 |
| BigBike.vn trước khi sửa | 2 | 47 | 4,113 | 3.669 |
| BigBike.vn trước khi sửa | 3 | 51 | 3,971 | 4.329 |
| BigBike.vn trước khi sửa | Trung vị | **51** | **3,971** | **4.329** |
| Bản đang chạy cùng máy | 1 | 54 | 3,960 | 4.695 |
| Bản đang chạy cùng máy | 2 | 53 | 4,042 | 5.223 |
| Bản đang chạy cùng máy | 3 | 58 | 3,413 | 3.880 |
| Bản đang chạy cùng máy | Trung vị | **54** | **3,960** | **4.695** |
| Bản build đã sửa | 1 | 58 | 3,530 | 4.163 |
| Bản build đã sửa | 2 | 56 | 3,614 | 4.467 |
| Bản build đã sửa | 3 | 63 | 2,981 | 3.874 |
| Bản build đã sửa | Trung vị | **58** | **3,530** | **4.163** |

Mốc checklist 49/100 và 3,76 giây được giữ để tham chiếu. So với bản trước trên cùng máy, bản sửa tăng 4 điểm, giảm 430 ms LCP và 532 ms TBT. Mục tiêu **Performance ≥ 90** và **LCP ≤ 2,5 giây** đều chưa đạt. Tổng JavaScript từ website trong dấu vết giảm từ 527 KB xuống 373 KB, khoảng 29%. Số CSS chặn hiển thị giảm từ hai xuống một, còn khoảng 38 KB. Trung vị thời gian tải ảnh trong dấu vết gốc là 56 ms. Trung vị chờ hiển thị sau khi tải giảm từ 393 ms xuống 285 ms. CSS dùng chung, thao tác khởi tạo giao diện và các tác vụ GA4/Meta vẫn chiếm thời gian xử lý. Báo cáo JSON và dấu vết của ba nhóm nằm trong `/tmp/bb-seo-four/` với tiền tố `live-`, `before-` và `standalone-`.

## Kết quả kiểm thử

- Build Webpack, kiểm tra TypeScript, 816 kiểm tra Vitest, ESLint trên các tệp sửa và kiểm tra dữ liệu nghiệp vụ trong web đã đạt.
- 10 kịch bản Playwright đã đạt trên bản chạy theo cách đóng gói production. Đã kiểm đủ tám ALT mỗi ngôn ngữ, ảnh tải thành công ở danh sách Tin tức và trang bài EN, ảnh (OG) chia sẻ trả 200, hai liên kết danh mục mở trực tiếp 200, tiêu đề và mô tả EN, cùng `hreflang` và URL chuẩn của cặp bài. Đã kiểm nút banner, tự đổi ảnh, vuốt trên điện thoại, kéo bằng chuột và sự kiện đo lường của banner và liên hệ. Nút đổi ngôn ngữ mở đúng bài theo cả hai chiều.
- Trong Chromium ở kích thước điện thoại, đã kiểm thẻ sản phẩm, trang chi tiết, giá khuyến mãi và giá gốc, tìm kiếm toàn trang và tìm nhanh, giỏ nhanh, giỏ hàng, thanh toán. Biến thể size S giữ số tiền 2.340.000 đồng trong cả hai bản đo. Bản EN hiển thị `2,340,000 VND`, bản VI tiếp tục dùng quy ước tiếng Việt. Các lần thử dừng ở bước thanh toán trước khi đặt đơn.
- Sitemap XML trên website công khai và bản thử đều trả 200 với 820 URL duy nhất. Có hai trang chủ, cặp bài VI/EN và hai danh mục cần kiểm. Hai sơ đồ HTML hoạt động. Kiểm trang 2 của danh sách và mẫu danh mục, thương hiệu tự khai URL chuẩn có `?page=2`. Đã đọc tiêu đề, mô tả và URL chuẩn của các trang vừa sửa trên bản build.
- Chưa triển khai bản sửa hay áp dụng SQL vào dữ liệu đang phục vụ BigBike.vn. Việc làm mới ảnh chia sẻ trong bộ nhớ đệm của mạng xã hội và kiểm lại bản công khai chờ lần triển khai được phép.

## Đợt bổ sung trên máy local, tối 02/12/2026

Đọc lại toàn bộ 15 tab và 22 ảnh của [checklist On Digitals](https://docs.google.com/spreadsheets/d/13qgsg6KDy6pNnBakotLThdAlPFxn7dmS8JAFBa9821w/edit?gid=1870250634#gid=1870250634). Phạm vi sửa do chủ shop đồng ý gồm chân trang EN, ALT, bài gợi ý EN và tên sản phẩm bị cắt. Sau đó chủ shop yêu cầu làm mọi việc làm được trên máy local, gồm phần tốc độ.

| Mục | Cách xử lý | Căn cứ |
| --- | --- | --- |
| Chân trang EN | Tên tiếng Anh kèm tên đăng ký gốc trong ngoặc, địa chỉ và người đại diện không dấu. Khối thông tin đơn vị ở trang chính sách EN dùng cùng nguồn. `V1102` đổi đúng chuỗi địa chỉ và tên người tư vấn trong hai nội dung EN của Cài đặt. | `POLICY_PAGE_RULE_004` |
| ALT rỗng | Bảy logo hãng trong bộ lọc và huy hiệu Bộ Công Thương có ALT theo ngôn ngữ trang. Ảnh nền khối video và điểm ảnh đo lường giữ ALT rỗng. | `SEO_RULE_019` |
| ALT bài viết EN | Ảnh bìa dùng chung không còn trả ALT tiếng Việt ở EN. Thiếu ALT tiếng Anh thì web dùng tiêu đề bài. | `SEO_RULE_019` |
| Bài gợi ý EN | Hai khối gợi ý chỉ lấy bài đủ tiêu đề và nội dung tiếng Anh. | `ARTICLE_RULE_004`, `SEO_RULE_017` |
| Tên sản phẩm | Thẻ ở lưới danh sách hiện đủ tên, giá vẫn thẳng hàng. Đo trên 24 thẻ EN của trang công khai, số tên bị cắt giảm từ 17 xuống 0 ở 390 px, từ 24 xuống 0 ở 768 px và từ 6 xuống 0 ở 1440 px. | `SEO_RULE_020` |

Đã kiểm:

- Web đạt 819 kiểm tra Vitest, TypeScript, ESLint và build. Bản build chạy ở cổng 3018 đạt 2/2 kịch bản chân trang VI/EN. Kịch bản này được cập nhật vì còn đếm thiếu liên kết sơ đồ trang thêm ở đợt trước.
- `V1102` chạy trên PostgreSQL 16 tạm của bộ kiểm thử, sau toàn bộ migration trước đó.

Chưa kiểm:

- Dữ liệu hiện hành của VPS. Dữ liệu local cũ từ tháng 8 không nâng được quá V1028, vì V1029 yêu cầu 109 sản phẩm được gán bảng size và dữ liệu này chỉ khớp 62. Giữ nguyên điều kiện của migration. Trước khi nâng cấp đã sao lưu ra `backups/bigbike-local-1020_20261202.dump` và cập nhật checksum V1005, tệp chỉ đổi một dòng chú thích. Phần thử trên máy dùng cơ sở dữ liệu riêng ở mục dưới.
- Chưa triển khai lên website.

Phát hiện thêm: trang `/sp/?page=2` công khai bị ngắt giữa chừng 2 trong 9 lượt tải dù trả 200, sáu lượt liên tiếp sau đó đều đủ. Trang chủ, `/sp/` và trang đối chứng ngoài BigBike không gặp. Chưa xác định nguyên nhân, cần đối chiếu log Nginx trước khi đóng mục "Lỗi tải trang không ổn định".

### Thử trên dữ liệu máy local

Chạy backend và web build từ mã hiện tại với cơ sở dữ liệu thử riêng `bigbike_seo_test`. Cấu trúc dựng từ đầu tới V1102, dữ liệu danh mục và bài viết chép từ bản local cũ. Email và Gemini được tắt trong bản thử. Dữ liệu local cũ giữ nguyên.

- Bộ lọc VI/EN có ALT cho mọi logo, huy hiệu có ALT đúng ngôn ngữ. Hai trang danh sách không còn ảnh thiếu ALT.
- 24 thẻ sản phẩm ở 390, 768 và 1440 px, VI và EN, không có tên bị cắt, không đè thẻ và không cuộn ngang. Ở 768 px bản VI có một hàng lệch giá.
- Sáu bài EN đều có bốn bài cuối trang và năm bài cột bên, không có tiêu đề hay ALT tiếng Việt.
- Trang chủ, Liên hệ và Giới thiệu EN chỉ còn chữ tiếng Việt trong ngoặc của tên pháp lý. Tên người tư vấn ở Liên hệ và hai trang chọn size EN được sửa cùng đợt.
- Chạy 146 kịch bản Playwright liên quan, 72 đạt, 1 bỏ qua và 73 trượt. Chạy lại đúng 73 kịch bản này trên web build từ HEAD `a5ac420b5`, cùng địa chỉ và dữ liệu, có 70 kịch bản cũng trượt. Nhóm lỗi chính là dữ liệu local thiếu hai biểu tượng menu, vài sản phẩm, thương hiệu và bài viết bản mới. Ba kịch bản còn lại quá 90 giây khi máy tải cao và đạt 9/9 khi lặp lại trên bản mới.

### Tốc độ

Đo bằng Playwright của dự án, màn hình 412 × 823, CPU chậm 4×, mạng 1,6 Mbps và trễ 150 ms. Bản trước là HEAD `a5ac420b5`, hai bản chạy trên cùng máy và đo xen kẽ. Đây không phải điểm Lighthouse và chưa có GA4, Meta hay Cloudflare.

| Chỉ số trang chủ | Trước | Sau |
| --- | ---: | ---: |
| Dữ liệu tải lần đầu | 709 KB | 576 KB |
| Trong đó JavaScript | 376 KB | 307 KB |
| LCP, trung vị ba vòng | 2,75 s | 2,62 s |
| Tải xong trang, trung vị ba vòng | 3,62 s | 3,25 s |
| TBT, trung vị 12 lượt | 243 ms | 178 ms |

- Danh sách liên kết chân trang dựng ở máy chủ. Trước đó mọi trang tải kèm toàn bộ nội dung các trang chính sách.
- Mã trình duyệt không còn kéo Zod qua `env.ts`. SDK Sentry chỉ tải khi có DSN và có lỗi cần báo.
- Trang chủ không tự tải trước chính nó.
- Ảnh tối ưu lưu đệm 7 ngày thay cho 4 giờ.
- Không bật AVIF. Ba banner thử nhỏ hơn WebP từ 11% đến 29% nhưng tốn CPU gấp 3–6 lần khi nén, trong khi web production từng hết bộ nhớ.

Mục tiêu Performance ≥ 90 và LCP ≤ 2,5 giây chưa được chứng minh. Cần đo lại bằng PageSpeed Insights sau khi nạp lên website.
