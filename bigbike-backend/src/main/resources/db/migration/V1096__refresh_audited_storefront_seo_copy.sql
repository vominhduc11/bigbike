-- Mô tả SEO tiếng Việt đối chiếu với nội dung đang công bố (SEO_RULE_009).
-- Chỉ thay các giá trị cũ đã kiểm tra để giữ bản biên tập mới hơn.
UPDATE products AS p
SET seo_description = copy.new_description,
    updated_at = NOW()
FROM (VALUES
    ('ao-bao-ho-riva-man', '♦ Bảo hành: https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Thương hiệu LS2 của Tây Ban Nha ♦ Áo khoác có giáp bảo hộ đi kèm (giáp lưng, vai, khuỷu tay) và', 'Áo giáp moto LS2 Riva Man dùng vải lưới thoáng, có giáp vai, khuỷu tay và lưng tháo rời, kèm lớp lót chống nước cho chuyến touring.'),
    ('quan-giap-jean-bao-ho-komine-wj-7543r-cmax-protect-cool-dry', '♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hàng chính hãng KOMINE 100% có tem chống hàng giả ♦ Tặng kèm quần lót thun lạnh mặc trong quần ♦ Vải', 'Quần giáp jean moto Komine WJ-7543R có vải co giãn, giáp gối CE cấp 2 và khóa ngoài để tháo miếng giáp khi cần vệ sinh.'),
    ('quan-giap-bao-ho-komine-pk-742r-kevlar', '♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hàng chính hãng KOMINE 100% có tem chống hàng giả ♦ Tặng kèm quần lót thun lạnh mặc trong quần ♦ Vải', 'Quần giáp moto Komine PK-742R có vải jean co giãn, lớp Kevlar gia cố đầu gối, giáp gối CE cấp 2 và khóa ngoài để tháo giáp.'),
    ('quan-lot-thun-lanh-mac-trong-quan-bao-ho-taichi-rsu328', '♦ Hỗ trợ trả góp 0% LS 3-6-9-12 tháng ♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hàng chính hãng Taichi 100% ♦Mặc áo quần lót bên trong trước khi', 'Quần lót Taichi RSU328 mặc trong quần giáp moto. Vải thun lạnh co giãn, hút ẩm và đai mềm giúp dễ chịu khi chạy xe trời nóng.'),
    ('ao-lot-thun-lanh-mac-trong-ao-bao-ho-taichi-rsu329', '♦ Hỗ trợ trả góp 0% LS 3-6-9-12 tháng ♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hàng chính hãng Taichi 100% ♦Mặc áo quần lót bên trong trước khi', 'Áo lót Taichi RSU329 mặc trong áo giáp moto. Vải thun lạnh mềm, thấm hút mồ hôi và dáng ôm giúp dễ mặc thêm lớp áo bảo hộ.'),
    ('quan-giap-moto-mua-he-komine-pk-761', '♦ Hỗ trợ trả góp 3-6-9-12 tháng ♦ Bảo hành chính hãng Komine ♦ Có tem chống hàng giả Komine ♦ Tặng kèm quần lót thun lạnh', 'Quần giáp lưới moto Komine PK-761 cho mùa nóng, có giáp gối CE cấp 2, đệm hông EVA và chi tiết phản quang khi chạy đêm.'),
    ('quan-giap-moto-mua-he-komine-wj-7495r', '♦ Hỗ trợ trả góp 3-6-9-12 tháng ♦ Bảo hành chính hãng Komine ♦ Có tem chống hàng giả Komine ♦ Tặng kèm quần lót thun lạnh', 'Quần giáp moto nữ Komine WJ-7495R bằng denim co giãn, dáng ôm, có giáp gối CE cấp 1 và chi tiết phản quang ở viền quần.')
) AS copy(slug, old_description, new_description)
WHERE p.slug = copy.slug
  AND p.publish_status = 'PUBLISHED'
  AND p.seo_description = copy.old_description;

UPDATE brands AS b
SET seo_description = copy.new_description,
    updated_at = NOW()
FROM (VALUES
    ('bigbike', 'Xem khăn trùm và lót đầu BigBike để đội bên trong mũ bảo hiểm. Tham khảo kiểu trùm kín đầu và kiểu trùm nửa đầu.'),
    ('dainese', 'Khám phá đồ bảo hộ Dainese tại BigBike, gồm áo giáp moto nữ adventure Tonale D-Dry. Xem chi tiết mẫu và kích cỡ.'),
    ('xpeed', 'Xem mũ bảo hiểm nửa đầu Xpeed IS-2V tại BigBike. Tham khảo các lựa chọn màu, nước sơn và kích cỡ trên trang sản phẩm.'),
    ('spirit-moto', 'Khám phá quần giáp jean moto mùa hè Spirit Moto tại BigBike. Xem thông tin mẫu quần và lựa chọn kích cỡ.'),
    ('quadlock', 'Xem giá đỡ điện thoại gắn tay lái Quad Lock tại BigBike, gồm Motorcycle Handlebar Mount dành cho xe máy.')
) AS copy(slug, new_description)
WHERE b.slug = copy.slug
  AND b.is_visible
  AND NULLIF(BTRIM(b.seo_description), '') IS NULL
  AND NULLIF(BTRIM(b.description), '') IS NULL;

UPDATE brands
SET seo_title = 'Phụ kiện lót mũ bảo hiểm BigBike',
    updated_at = NOW()
WHERE slug = 'bigbike'
  AND is_visible
  AND seo_title = 'BIGBIKE';

UPDATE products
SET seo_title = 'Khăn trùm đầu BigBike lót mũ bảo hiểm',
    updated_at = NOW()
WHERE slug = 'trum-dau-mang-ben-trong-mu-bao-hiem-bigbike-keo-cam-thun-lanh'
  AND publish_status = 'PUBLISHED'
  AND seo_title = 'Trùm đầu lót trong mũ bảo hiểm Bigbike';
