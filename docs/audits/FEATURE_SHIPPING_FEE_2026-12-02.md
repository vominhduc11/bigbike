# Kiểm tra phí giao hàng trên BigBike.vn ngày 02/12/2026

Căn cứ [SHIP_RULE_001](../business/BUSINESS_RULES.md#shipping) và [luồng đặt hàng](../engineering/API_FLOW_MAP.md#checkout). Máy chủ tính 30.000 đồng cho giỏ có hàng và khi tạo đơn. Trang quản trị đọc khoản phí đã lưu. Kết quả `SELECT` qua `docker exec bigbike-postgres` trước khi triển khai xác nhận cả hai đơn web kể từ ngày 23/11 có phí 30.000 đồng.

## F1 — Trang xác nhận ghi miễn phí sau khi khách đặt đơn

- **Mức độ:** Medium
- **Bằng chứng:** `OrderConfirmView.tsx` hiển thị chữ cố định. `CheckoutService.java` lưu phí vào đơn và `OrderDetailScreen.jsx` đọc phí đó cho nhân viên.
- **Hậu quả:** Khách có thể hiểu sai khoản phải trả khi đối chiếu với tổng tiền.
- **Xử lý:** Hiển thị phí đã lưu, dùng chung định dạng tiền với giỏ và chi tiết đơn. Kiểm tra cả hai ngôn ngữ và giá trị 0 đồng của đơn cũ.

## F2 — Nội dung sản phẩm còn lời hứa miễn phí giao hàng

- **Mức độ:** Medium
- **Bằng chứng:** Khảo sát chỉ đọc tiếng Việt và tiếng Anh tìm thấy 39 sản phẩm đã xuất bản và 9 sản phẩm trong thùng rác còn nội dung cũ. Nội dung xuất hiện trong nhãn tin cậy, cam kết, mô tả, thông số và FAQ do quản trị quản lý. Bộ mẫu nhập sản phẩm cũng còn nhãn cũ.
- **Hậu quả:** Khách đọc được lời hứa trên trang sản phẩm rồi gặp phí lúc đặt hàng.
- **Xử lý:** V1100 sửa các cụm đã kiểm chứng trong dữ liệu. Nhãn cập nhật thành phí 30.000 đồng mỗi đơn. Các câu mô tả và cam kết giữ nội dung chính hãng, COD, bảo hành và quyền lợi giặt giày. Bộ mẫu nhập dùng nội dung mới.
- **Kiểm thử dữ liệu:** Chạy V1100 trên bản sao 267 sản phẩm trong PostgreSQL cô lập. Rà lại cả hai ngôn ngữ, kiểm tra COD và quyền lợi giặt giày, rồi chạy migration lần hai để xác nhận dữ liệu ổn định.

## Triển khai và nghiệm thu

- Build bằng `docker compose --env-file .env.vps build` lần lượt cho `bigbike-backend` và `bigbike-web`. Sau khi sao lưu PostgreSQL và giữ lại hai phiên bản cũ, nạp từng dịch vụ bằng `up -d --no-deps --no-build --wait`. Cả hai dịch vụ báo healthy. Trang chủ, cấu hình công khai và nguồn sản phẩm Google đều trả HTTP 200.
- `docker exec bigbike-postgres` xác nhận V1100 thành công. Số bản ghi còn lời hứa freeship bằng 0 khi rà sản phẩm, bài viết, danh mục, thương hiệu, cấu hình, menu và trường chữ của ảnh/video. Kiểm tra trực quan năm banner trang chủ ở cả hai bản desktop và mobile.
- Kiểm tra nội dung công khai đạt 92/92 URL, gồm 78 trang sản phẩm tiếng Việt và tiếng Anh của 39 sản phẩm đã sửa và 14 trang chính. Không tìm thấy lời hứa freeship. Các trang chính sách được kiểm đều công bố mức 30.000 đồng.
- Trên BigBike.vn, giỏ nhanh, giỏ đầy đủ và bước đặt hàng hiển thị 30.000 đồng ở cả hai ngôn ngữ. Giỏ khách dùng để thử đã được dọn. Trang xác nhận hiển thị 30.000 đồng ở 1440, 768 và 375 px bằng phản hồi tra cứu đơn mẫu trong trình duyệt.
- Kiểm tra mã web và 93 ca máy chủ về giỏ hàng, đặt hàng và đọc đơn đều đạt. Bộ web đạt 811/815 ở lần chạy toàn bộ. Bốn ca chạm giới hạn 5 giây cùng đạt khi chạy lại với một luồng và giới hạn 20 giây.
