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
