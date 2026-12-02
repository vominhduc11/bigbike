# Đối chiếu checklist SEO BigBike ngày 23/11/2026

Đọc toàn bộ 10 hạng mục và các tab bằng chứng, gồm ảnh nhúng ở hai tab Page Speed và Language. Đối chiếu HTML trả về cho Googlebot, danh sách URL sitemap, dữ liệu danh mục công khai và điều kiện cập nhật trên PostgreSQL. [Checklist SEO BigBike](https://docs.google.com/spreadsheets/d/1v39tlSF7N8w3qiAb3rqIKIOaE0mC2VZOlgz344p-DVU/edit?gid=1870250634#gid=1870250634)

| Hạng mục | Đối chiếu trên website | Xử lý |
| --- | --- | --- |
| URL 4xx và phân trang | Tab 4xx có một URL Cloudflare che email, với 773 liên kết được ghi nhận khi quét. URL đó vẫn trả 404 khi truy cập độc lập và xuất hiện trong HTML công khai. `/vi/` đã trả 301 về `/`. Các danh mục mẫu không phát liên kết phân trang sai. `?page=99999` nằm ngoài giới hạn đã hỗ trợ, trả trang đầu cùng URL chuẩn. Bộ lọc giá vẫn xem được và phát `noindex, follow`. | Giữ quy tắc URL và bộ lọc theo `SEO_RULE_004/010`. Mục che email cần kiểm tra tại Cloudflare, nơi tạo liên kết. |
| Tốc độ tải | Hai ảnh Lighthouse nhúng trong tab Page Speed đo ngày 09/11/2026 lúc 16:45. Điện thoại đạt 59 điểm hiệu năng, FCP 3,3 s, LCP 14,5 s và TBT 200 ms. Máy tính đạt 65 điểm, FCP 0,3 s, LCP 1,7 s và TBT 430 ms. CLS bằng 0 ở cả hai. Lighthouse nêu cơ hội giảm dung lượng ảnh khoảng 1.388 KiB trên điện thoại và 1.793 KiB trên máy tính. Banner đầu đã được ưu tiên tải, nhưng mọi ảnh sau được đánh dấu tải ngay khi trình chiếu hoạt động. | Ưu tiên ảnh đầu và cho trình duyệt trì hoãn các ảnh sau. Cần đo lại theo cùng cấu hình sau khi triển khai để biết mức thay đổi. |
| Mô tả SEO trùng | Cả 12 URL danh mục/thương hiệu vẫn dùng một trong hai mô tả chung. Bảy sản phẩm vẫn dùng mô tả cũ lấy từ gạch đầu dòng về bảo hành/trả góp hoặc trùng với mẫu khác. LS2 Garda Air đã có mô tả riêng. | Danh mục ưu tiên nội dung giới thiệu có sẵn sau hai trường mô tả. Thương hiệu dự phòng theo tên hãng. `V1096` ghi mô tả riêng cho 7 sản phẩm và 5 hãng có mẫu sản phẩm xác minh được. Hai hãng Alpinestars và Kriega dùng câu có tên hãng vì lưới mẫu hiện trống. |
| Chuyển hướng 3xx | Luồng tài khoản, Google và Zalo có chuyển hướng theo chức năng. Nút chia sẻ X còn qua miền Twitter và địa chỉ bài viết `.html` cũ. | Facebook và X nhận địa chỉ bài viết chuẩn theo đúng ngôn ngữ và dùng HTTPS. Giữ chuyển hướng chức năng và đường dẫn cũ đã có. |
| Thiếu title | Cả ba URL trong tab bằng chứng hiện có title. | Hai trang tài khoản tiếp tục phát `noindex` theo `SEO_RULE_004`. |
| Title trùng H1 | Thương hiệu BigBike và khăn trùm đầu có title giống tiêu đề trang. | `V1096` chỉnh hai title để nêu rõ dòng hàng hoặc công dụng, theo nội dung công khai. |
| Thiếu meta description | Cả ba URL báo thiếu đã có mô tả. | Đã kiểm tra HTML trả về. |
| Thiếu H1 | Ba URL đăng ký, đăng nhập và bài balo đã có H1. Trang Liên hệ vẫn thiếu H1. | Thêm H1 VI/EN cho trình đọc màn hình và HTML, giữ bố cục Liên hệ theo `CONTACT_PAGE_RULE_001/003`. |
| Ảnh dung lượng lớn | File quét có 456 dòng ảnh, 164 ảnh trên 200.000 byte. Có 114 ảnh quá ngưỡng là biến thể Next Image rộng 3.840 px. Mức lớn nhất trong file khoảng 3,39 MB. | Thay đổi tải banner đã thực hiện. Cần đo kích thước ảnh trình duyệt thực sự chọn trên điện thoại và máy tính trước khi giảm các mức ảnh dùng chung. |
| Ngôn ngữ | Trang chủ VI và EN có thẻ ngôn ngữ riêng và dùng chung ảnh trình chiếu. Banner đầu ILM MF509 đã có chữ tiếng Anh. Bốn banner desktop còn lại (LS2 Garda/Como, SCS S9X, Spyke Sahara và bộ SCS) vẫn có chữ tiếng Việt. Trang Việt của thương hiệu BigBike khai liên kết sang trang Anh dù trang Anh trả `noindex, follow`. | Kiểm tra hai chiều cho cả sản phẩm, danh mục, thương hiệu và bài viết theo `SEO_RULE_001/002`. Các banner còn chữ tiếng Việt cần bản tiếng Anh theo khung desktop và mobile. |

## Bằng chứng và kiểm tra

- Kiểm trực tiếp 36 URL công khai bằng `curl` và đọc HTML với Googlebot user agent. `robots.txt` và `sitemap.xml` trả 200. Sitemap có 811 địa chỉ riêng biệt và loại hai trang tài khoản được nêu trong checklist.
- Bản công khai của trang thương hiệu BigBike tiếng Anh trả 200 với `noindex, follow` và không xuất hiện trong sitemap. Quy tắc khai liên kết hai chiều nay dùng cùng điều kiện từ API theo từng ngôn ngữ.
- Ảnh nhúng ở tab Language còn ghi nhận thẻ tin, ảnh đại diện video và tiêu đề nội dung nổi bật tiếng Việt trên giao diện EN. Bản thử xác nhận bài Cách giặt giày bảo hộ vẫn rơi về nội dung VI ở đường dẫn EN, với `noindex` theo `SEO_RULE_002`. Nội dung, ảnh và phụ đề EN cần được biên tập tại nguồn. Tên đăng ký hộ kinh doanh là dữ liệu pháp lý.
- Bản web thử ở cổng 3014 đọc API thật tại cổng 8080. Mười URL trả 200. Kiểm HTML thấy H1 Liên hệ ở cả hai ngôn ngữ, mô tả từ đoạn giới thiệu danh mục, bộ `hreflang` hai chiều cho cặp đủ nội dung, và bỏ liên kết ngôn ngữ với bản bị ẩn hoặc lọc theo giá. Hai bản của bài Cách giặt giày bảo hộ gửi đúng URL của mình khi chia sẻ.
- Web đạt lint, build và 810 kiểm tra Vitest. Prettier đạt trên các tệp web trong bản sửa. Kiểm tra ranh giới cửa truy cập của nginx đạt.
- Bộ máy chủ chạy 1.647 bài với PostgreSQL kiểm thử. 1.646 bài đạt. Bài còn lại đang chờ mốc V1095 trong khi cơ sở dữ liệu mới đã lên V1096. Sau khi cập nhật mốc chờ, chạy lại riêng bài kiểm tra cơ sở dữ liệu mới và đạt.
- Trước triển khai, kiểm tra bằng `docker exec bigbike-postgres … psql` trong giao dịch `READ ONLY` xác nhận bốn câu lệnh `PREPARE` hợp lệ và các điều kiện cập nhật khớp 14 mục. Flyway chạy được V1096 trên PostgreSQL 16 dành cho kiểm thử.
- Google giải thích [cách viết mô tả tìm kiếm theo từng trang](https://developers.google.com/search/docs/appearance/snippet) và [cách bố trí đường dẫn phân trang](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading). [Cloudflare giải thích cách tạo liên kết che email](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/).

## Xác minh trên BigBike.vn ngày 26/11/2026

- `docker inspect` xác nhận `bigbike-web` và `bigbike-backend` đang chạy image mới `4df2491d60c6` và `02cddfd4df7a`, đều healthy. Giờ khởi chạy lần lượt là 11:39 và 11:38 ngày 23/11/2026 (giờ Việt Nam).
- PostgreSQL ghi nhận V1095 và V1096 đã chạy thành công. Kiểm tra chỉ đọc khớp nội dung mới của đủ 7 mô tả sản phẩm, 5 mô tả thương hiệu và 2 tiêu đề.
- Tám URL công khai trả HTTP 200 qua `curl`. HTML của trang Liên hệ VI/EN có tiêu đề chính, danh mục Găng tay moto mùa hè có mô tả riêng, trang thương hiệu BigBike có tiêu đề và mô tả mới, và bài Cách giặt giày bảo hộ có địa chỉ chia sẻ chuẩn. Cặp danh mục VI/EN đủ điều kiện có liên kết hai chiều, còn trang thương hiệu EN bị ẩn không xuất hiện trong liên kết ngôn ngữ.

Tài liệu chuẩn liên quan gồm [BUSINESS_RULES.md](../business/BUSINESS_RULES.md), [API_CONTRACT.md](../engineering/API_CONTRACT.md), [API_FLOW_MAP.md](../engineering/API_FLOW_MAP.md) và [DATA_CONTRACT.md](../engineering/DATA_CONTRACT.md).
