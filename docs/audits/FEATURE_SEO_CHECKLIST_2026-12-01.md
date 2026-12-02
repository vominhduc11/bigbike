# Sửa checklist SEO BigBike ngày 01/12/2026

Phạm vi lấy từ [checklist và các tab bằng chứng](https://docs.google.com/spreadsheets/d/13qgsg6KDy6pNnBakotLThdAlPFxn7dmS8JAFBa9821w/edit?gid=1870250634#gid=1870250634). Quy tắc đã chốt nằm trong [BUSINESS_RULES.md](../business/BUSINESS_RULES.md), SEO_RULE_015–017.

| Mục | Cách xử lý trong bản sửa | Điều kiện đóng trên website công khai |
| --- | --- | --- |
| Chuyển hướng 3xx | Menu tự nhập trỏ vào danh mục dùng slug hiện hành. Các ô nổi bật và banner dựng liên kết sản phẩm theo ngôn ngữ. | Quét lại 22 URL cũ và các nguồn liên kết trong tab bằng chứng. |
| Cảnh báo 4xx | Giữ che email. Tài liệu triển khai ghi biểu thức loại đúng URL kỹ thuật Cloudflare. E2E kiểm liên kết gửi email trong trình duyệt. | Kiểm trang chủ, Liên hệ và áp quy tắc loại trừ trong công cụ quét. |
| Sitemap HTML | Có hai bản VI/EN, liên kết chân trang và chuyển hướng từ /sitemap.html. Danh sách dùng chung nguồn với XML. | Kiểm hai trang, liên kết hai chiều và không có URL chuyển hướng trong danh sách. |
| Ngôn ngữ | Tin tức và trang chủ EN lọc bài đủ bản dịch trước khi phân trang. Thêm năm bản biên tập EN và ảnh bìa từ kho hiện có. Banner EN dùng ảnh sản phẩm và chữ EN. Tiêu đề video được biên tập và thẻ phát ghi âm thanh VI. | Kiểm ảnh, nhãn, tiêu đề, thân bài và liên kết ngôn ngữ trên web mới. Video tiếp tục dùng âm thanh nguồn. |
| Tiêu đề dài | Biên tập theo slug và ngôn ngữ. | Quét lại đủ 5 URL. |
| Tiêu đề ngắn | Biên tập dữ liệu và nội dung tĩnh. Các trang nối tiếp dùng cùng tiêu đề theo danh mục. | Quét lại đủ 38 URL, gồm URL phân trang chuyển sang địa chỉ mới. |
| Mô tả dài | Biên tập các URL được nêu về tối đa 155 ký tự. Giới hạn chung của BigBike vẫn là 165. | Quét lại đủ 79 URL. |
| Mô tả ngắn | Bổ sung mô tả có nội dung cụ thể, gồm trang giao hàng và đổi trả. | Quét lại đủ 11 URL. |
| Tốc độ | Ảnh banner được cấp nguồn theo kích cỡ màn hình và dùng cùng nguồn trong lần tải ưu tiên. Ảnh các khung sau tải trì hoãn. | Đo Lighthouse sau nạp với cấu hình so sánh và chờ dữ liệu khách thật của kỳ 28 ngày. |
| Lỗi bài viết chập chờn | Danh sách Tin tức trả đúng bài theo URL ngay lần tải đầu. E2E mở bài từ kết quả và tải lại đúng URL trong ảnh. Cấu hình giám sát kiểm tra nội dung bài. | Kiểm đường dẫn qua Cloudflare sau nạp và xác nhận runner giám sát đang lên lịch. |
| Địa chỉ chuẩn phân trang | Trang 2 trở đi dùng ?page=N. ?paged=N chuyển sang URL chuẩn và giữ tham số lọc. Bản máy chủ và liên kết trình duyệt dùng cùng số trang. | Đối chiếu nội dung trang 1, 2, 3, VI/EN và bộ lọc giá. |
| ALT ảnh | Các logo đã được đặt cạnh tên hãng. Huy hiệu đã có nhãn đọc màn hình trong cùng liên kết. Có phép kiểm E2E cho các nhãn này. | Kiểm lại trên web vừa nạp. |

## Sitemap XML và kiểm tra dữ liệu

- HTTP/2 công khai bị ngắt với cả gzip và identity. Lượt kiểm 02/12 cũng tái hiện khi dùng HTTP/1.1. Cùng lượt kiểm bằng `curl --resolve bigbike.vn:443:127.0.0.1` qua Nginx trả đủ 398.789 byte. Bản sửa dựng trọn XML, trả độ dài theo byte và `no-transform`. Nguồn lỗi trả 503. Bản xem thử dùng máy chủ dữ liệu đang chạy trả 815 URL đủ trong 10/10 lượt, gồm hai URL sitemap HTML. [Hướng dẫn nén và chuyển tiếp độ dài phản hồi của Cloudflare](https://developers.cloudflare.com/speed/optimization/content/compression/)
- Ngày 02/12, đường công khai từng trả 200 với trang bài viết dài 574.598 byte và trang tìm bài dài 426.378 byte, cả hai thiếu thẻ đóng HTML. Lượt kiểm qua Nginx trực tiếp có đầy đủ nội dung. Lượt công khai sau đó cũng đủ, phù hợp với lỗi chập chờn. Bản hiện hành trả 200 ở API tìm bài nhưng danh sách cần JavaScript để đổi kết quả trang đầu. Bản sửa đọc đúng tham số tìm kiếm và phân trang trên máy chủ.
- Kiểm giám sát thử ngày 02/12 phát hiện thêm dấu hiệu tương tự ở XML của Google Merchant. Hai lượt công khai trả 200 nhưng dừng ở 80.394 byte. Hai lượt trực tiếp qua Nginx trả đủ 1.768.153 byte và đọc được XML. Feed nằm ngoài 12 mục của đợt này. Trang chủ, trang sản phẩm và bài viết đều qua lần kiểm thử giám sát đó.
- Đối chiếu điều kiện migration bằng `docker exec bigbike-postgres … psql` trong giao dịch `READ ONLY`. Khớp 108 trường biên tập SEO sau khi gộp URL trùng, năm bài, năm banner và 35 tiêu đề video. Migration giữ lại trường SEO khi giá trị đã đổi, nội dung gốc khi đã sửa và bản dịch khi đã có.
- Cấu hình mẫu giám sát nằm ở `deploy/monitoring/gmc/config.example.json`. Phép kiểm sitemap đọc và kiểm tra toàn bộ XML. Phép kiểm bài viết yêu cầu có nội dung cấu trúc Article và tiêu đề của bài trong HTML.

## Bản build và kết quả kiểm thử

- Build với `docker compose --env-file .env.vps build`. Web `e2619d1377b5`, máy chủ dữ liệu `0e3a6f6fb6c6`. Bản web được mở ở cổng xem thử riêng và dùng dữ liệu công khai từ máy chủ hiện hành.
- Web đạt lint và 812 kiểm tra Vitest. Image web hoàn chỉnh đạt 6/6 kiểm tra Playwright. Bốn bộ kiểm máy chủ báo 19 lượt đạt. PostgreSQL riêng chạy và xác nhận đủ migrations đến V1098. Bộ kiểm giám sát đạt 10/10. Cấu hình ranh giới truy cập qua kiểm dương và hai kiểm âm.
- Bản web đóng gói trả 200 ở hai sitemap HTML. URL cũ `/sitemap.html` và `/sp/?paged=2` trả 301. Sitemap XML có cùng dấu vân tay trong 10/10 lượt, với 815 URL và 399.637 byte trước khi áp dụng dữ liệu mới.
- Trang 2 Tin tức và URL tìm kiếm đã có liên kết đúng trong phản hồi đầu tiên. Phản hồi trang tìm kiếm giảm từ 744.949 xuống 284.140 byte. Chromium mô phỏng Pixel 7 và máy tính đều mở được bài từ trang 2 rồi tải lại thành công, không có lỗi JavaScript.
- Trình duyệt mô phỏng Pixel 7 tải ảnh banner đầu với 159.281 byte ở bản hiện hành và 91.050 byte ở bản mới. Bản mới yêu cầu ảnh theo kích thước màn hình và đặt ưu tiên tải cao. Hai ảnh dùng cùng nội dung gốc.
- Hai image mới đã sẵn sàng. Kiểm chứng dữ liệu song ngữ và toàn bộ URL SEO sau khi nạp backend có migration rồi nạp web. Mốc 10 lượt qua Cloudflare, kết quả Core Web Vitals của khách thật và lịch giám sát ngoài VPS cần được kiểm trên đợt vận hành đó.

### Đo tốc độ trên cùng máy

Lighthouse 12.8.2 chạy ba lượt luân phiên cho mỗi bản qua cổng nội bộ. Điện thoại có trung vị LCP **4,81 → 3,93 giây**. Các lượt của bản mới là 6,65 giây khi ảnh chưa có sẵn trong bộ đệm, 3,64 giây và 3,93 giây. Đây là phép đo kiểm thử tại máy chủ, với dữ liệu hiện hành dùng chung cho hai bản.

Máy tính có trung vị LCP **5,95 → 5,83 giây**. Trung vị thời gian trình duyệt bận xử lý (TBT) tăng từ 4,08 lên 5,97 giây ở điện thoại và từ 0,45 lên 0,55 giây ở máy tính. Cần ghi nhận lại trên website công khai để đánh giá tốc độ thực tế sau cập nhật.

## Triển khai ngày 02/12/2026

- Dùng `.env.vps` nạp backend và web. Hai cập nhật dữ liệu V1097 và V1098 thành công. Bản sao PostgreSQL trước cập nhật được ghi trên NAS, kiểm SHA-256 và đọc mục lục. Hai image cũ có tag hoàn tác.
- Bộ kiểm thử trình duyệt đạt 6/6 trực tiếp trên BigBike.vn. Quét lại đủ 43 mục tiêu đề và 90 mục mô tả theo ngưỡng đã chốt. Cả 22 URL cũ chuyển đúng đích trong một bước. Trang chủ EN giảm từ 19 liên kết cũ xuống 0. Lượt quét phát hiện ba khối giới thiệu danh mục EN còn bảy URL cũ, được xử lý riêng trong V1099.
- V1099 đã chạy thành công sau phép kiểm Flyway trên PostgreSQL riêng. Đã xác minh đủ bảy liên kết mới trên ba trang danh mục công khai và trang 2 của danh mục mũ bảo hiểm. Image đang chạy gồm web `e2619d1377b5` và backend `f1b3c69b7f6e`. Backend và web được nạp riêng với `docker compose --env-file .env.vps up -d --no-deps --no-build --wait`. Đã kiểm sức khỏe của toàn stack và tải trang giỏ hàng, đặt hàng qua HTTPS.
- Lượt quét cuối trên tên miền công khai đạt 133/133 mục tiêu đề và mô tả, 22/22 URL cũ chuyển đúng đích và 0 liên kết nội bộ trỏ về 22 URL đó trên 78 trang nguồn đã đối chiếu.
- Log Nginx xác nhận lỗi khi tạo tệp tạm ở đúng các lượt XML bị ngắt qua Cloudflare. Sau khi giữ phản hồi trong bộ đệm bộ nhớ ở vhost BigBike, sitemap trả đủ 820 URL trong 10/10 lượt HTTP/1.1 và HTTP/2, cùng nội dung với bản Nginx trực tiếp. Feed Google Merchant trả đủ 1.212 mặt hàng và khớp bản Nginx trực tiếp.
- Phép kiểm giám sát thử đạt 5/5 URL. Lịch giám sát trên máy ngoài VPS, số liệu Core Web Vitals của khách thật và quy tắc loại URL che email trong công cụ quét của team SEO vẫn chờ xác nhận.
