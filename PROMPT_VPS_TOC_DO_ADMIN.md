# Prompt kiểm tra tốc độ BigBike Admin trên VPS

Bạn đang chẩn đoán hiệu năng `bigbike-admin` trên VPS của BigBike. Xác định người dùng phải chờ ở bước nào, đo bằng số liệu và đề xuất cách xử lý theo mức ảnh hưởng.

## Nguồn đối chiếu

- [Hướng dẫn triển khai](docs/engineering/DEPLOYMENT_GUIDE.md) — đối chiếu cách phân luồng hostname, cache và gzip cho tài nguyên tĩnh của admin.
- [Checklist hiệu năng BigBike](docs/engineering/BIGBIKE_PERFORMANCE_AUDIT_CHECKLIST.md) — tham khảo cách đọc mốc nền và ghi nhận số liệu phía máy chủ.
- [Bộ kiểm tra hiệu năng trong môi trường cô lập](scripts/performance/README.md) — dùng để tái hiện và so sánh thay đổi khi cần kiểm thử ngoài VPS thật.

## Các bước kiểm tra

1. Xác nhận hostname admin, phiên bản đang chạy, thời điểm đo và tình trạng dịch vụ. Kiểm tra `docker ps` trước khi đọc log hoặc dùng `docker exec`. Ghi lại thao tác người dùng thấy chậm, ưu tiên đăng nhập, dashboard, danh sách sản phẩm, danh sách đơn và chi tiết đơn.
2. Dùng Network và Performance của trình duyệt để đo thời gian từ thao tác đến khi nội dung sẵn sàng. Đo với cache trống và cache đã có dữ liệu, giữ nguyên tài khoản, bộ lọc và kích thước trang giữa các lượt. Ghi số mẫu, TTFB, thời gian tải API, dung lượng tải và thời gian xử lý trên trình duyệt. Chỉ báo cáo p95 khi có đủ mẫu, nếu mẫu ít thì ghi từng lượt và trung vị.
3. Đối chiếu các lượt chậm với log Nginx và backend theo thời gian hoặc request ID. So sánh thời gian Nginx chờ upstream với thời gian API xử lý. Kiểm tra cache và nén tài nguyên tĩnh, lỗi HTTP, request lặp, CPU, RAM, I/O và tình trạng truy vấn PostgreSQL nếu có số liệu sẵn. Gắn bằng chứng với từng nhận định về nút thắt.
4. Trên VPS thật, chỉ quan sát và đo với nhịp thấp. Dùng tài khoản được cấp quyền khi cần đo màn hình nội bộ. Các lượt đo dùng thao tác đọc và che cookie, token, thông tin khách hàng trong log, ảnh hoặc HAR. Chạy thử tải và kiểm chứng thay đổi trong môi trường cô lập. Mọi thay đổi cấu hình, dữ liệu, restart hoặc deploy trên VPS cần được duyệt riêng.

## Báo cáo

Lập bảng theo từng màn hình với thao tác, điều kiện đo, số mẫu, thời gian thấy dữ liệu, API chậm nhất và bằng chứng. Nêu nguyên nhân đã xác minh, giả thuyết còn thiếu dữ liệu và cách đo tiếp để kiểm chứng. Với từng phương án tối ưu, ghi mức ưu tiên, tác động dự kiến, phép đo trước và sau cần lặp lại, cùng cách hoàn tác nếu phải triển khai.
