-- SEO_RULE_017: biên tập đúng các mục rà ngày 01/12/2026.
-- Điều kiện so sánh giữ lại nội dung đã được biên tập sau ngày rà.

UPDATE articles AS target
SET seo_description = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('do-bao-ho-quan-ao-scoyco', 'Tìm hiểu đồ bảo hộ Scoyco tích hợp vải Cordura cao cấp. Sản phẩm bền bỉ, thiết kế hiện đại, bảo vệ an toàn trên mọi cung đường. Xem ưu điểm chi tiết tại đây!', 'Tìm hiểu áo quần bảo hộ Scoyco dùng vải Cordura, các đặc điểm của vật liệu và những điểm cần xem khi chọn đồ đi moto.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.publish_status = 'PUBLISHED'
  AND target.seo_description IS NOT DISTINCT FROM copy.previous_value;

UPDATE brands AS target
SET seo_description_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('kewig', 'Kewig is a motorcycle accessory brand from China, founded in 2015 in Dongguan, Guangdong, specializing in manufacturing: Motorcycle phone holders, anti-vibration', 'Kewig makes motorcycle accessories including phone holders and mounts. Browse the range and compare mounting options at BigBike.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible
  AND target.seo_description_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE brands AS target
SET seo_description = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('agv', 'AGV là một thương hiệu hàng đầu về mũ bảo hiểm đua xe. Với hơn 70 năm kinh nghiệm, AGV đã trở thành biểu tượng của sự an toàn và chất lượng đỉnh cao trong ngành bảo', 'Khám phá mũ bảo hiểm AGV, thương hiệu gắn với đường đua. Xem các mẫu mũ AGV, màu sắc và kích cỡ đang có tại BigBike.'),
    ('alpinestar', NULL, 'Xem trang thương hiệu Alpinestars tại BigBike để tra cứu mẫu đồ bảo hộ moto và tình trạng hàng đang hiển thị.'),
    ('caberg', 'Caberg được thành lập năm 1974 tại Bergamo ở miền Bắc nước Ý. Ca-Berg là từ viết tắt của Caschi di Bergamo (Mũ bảo hiểm từ Bergamo). Với hơn 50 năm kinh nghiệm sản', 'Caberg là thương hiệu mũ bảo hiểm thành lập tại Bergamo, Ý. Xem các mẫu mũ moto Caberg và lựa chọn kích cỡ tại BigBike.'),
    ('ego', NULL, 'Xem các mẫu mũ bảo hiểm EGO tại BigBike, kèm thông tin kiểu mũ, lựa chọn kích cỡ và tình trạng hàng.'),
    ('givi', 'GIVI là một thương hiệu nổi tiếng trong lĩnh vực sản xuất phụ kiện cho xe máy và xe mô tô. Được thành lập vào năm 1978 tại Italy, GIVI đã trở thành một tên tuổi uy', 'GIVI được thành lập năm 1978 tại Ý. Xem thùng xe, balo và túi xe máy GIVI, kèm thông tin dung tích và cách lắp của từng mẫu.'),
    ('hevik', 'HEVIK - một thương hiệu mới mẻ trong ngành hàng bảo hộ motor/xe máy thuộc công ty GIVI.CO. HEVIK chuyên cung cấp các sản phẩm đồ bảo hộ cao cấp dành cho các Biker', 'HEVIK thuộc GIVI.CO, chuyên đồ bảo hộ và phụ kiện cho người đi xe máy. Xem các mẫu HEVIK tại BigBike.'),
    ('hjc', 'HJC là một hãng sản xuất và phân phối mũ bảo hiểm hàng đầu trên thế giới. Được thành lập vào năm 1971 tại Hàn Quốc, HJC đã nhanh chóng trở thành một trong những tên', 'HJC là hãng mũ bảo hiểm thành lập tại Hàn Quốc năm 1971. Tham khảo các dòng mũ HJC, màu sắc và bảng size tại BigBike.'),
    ('kewig', 'Kewig là thương hiệu phụ kiện xe máy đến từ Trung Quốc, công ty được thành lập vào năm 2015 tại Đông Quan, Quảng Đông chuyên sản xuất: Giá đỡ điện thoại xe máy, giá', 'Xem giá đỡ điện thoại, phụ kiện gắn camera và các phụ kiện xe máy Kewig. So sánh kiểu gá lắp theo nhu cầu tại BigBike.'),
    ('komine', 'Komine là một nhà sản xuất nổi tiếng trong lĩnh vực trang thiết bị và đồ bảo hộ cho người lái xe mô tô. Được thành lập tại Nhật Bản, Komine đã có hơn 70 năm kinh', 'Komine là hãng đồ bảo hộ moto Nhật Bản. Xem áo giáp, quần bảo hộ, găng tay và phụ kiện Komine tại BigBike.'),
    ('scoyco', 'Scoyco là một thương hiệu chuyên về sản xuất và kinh doanh các sản phẩm liên quan đến đồ bảo hộ và phụ kiện cho người lái xe mô tô và xe đạp. Hãng này có xuất xứ từ', 'Khám phá đồ bảo hộ và phụ kiện moto Scoyco tại BigBike. Xem mẫu áo, giày và các lựa chọn kích cỡ đang có.'),
    ('taichi', 'Tất cả bắt đầu từ niềm đam mê của một tay đua Nhật Bản: Người sáng lập RS TAICHI là Taichi Yoshimura. Tận dụng kinh nghiệm dày dặn của anh ấy với tư cách là một tay', 'RS Taichi là hãng đồ bảo hộ moto Nhật Bản do Taichi Yoshimura sáng lập. Xem áo giáp, găng tay và giày RS Taichi tại BigBike.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible
  AND target.seo_description IS NOT DISTINCT FROM copy.previous_value;

UPDATE brands AS target
SET seo_title_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('kewig', 'KEWIG', 'Kewig Motorcycle Mounts and Accessories')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible
  AND target.seo_title_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE brands AS target
SET seo_title = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('agv', 'AGV', 'Mũ bảo hiểm AGV chính hãng'),
    ('alpinestar', 'Alpinestars', 'Đồ bảo hộ moto Alpinestars'),
    ('caberg', 'Caberg', 'Mũ bảo hiểm Caberg chính hãng'),
    ('dainese', 'DAINESE', 'Đồ bảo hộ moto Dainese'),
    ('ego', NULL, 'Mũ bảo hiểm EGO chính hãng'),
    ('givi', 'GIVI', 'Thùng, balo và túi xe máy GIVI'),
    ('hevik', 'HEVIK', 'Đồ bảo hộ và phụ kiện moto Hevik'),
    ('hjc', 'HJC', 'Mũ bảo hiểm HJC chính hãng'),
    ('ilm', 'ILM', 'Mũ và đồ bảo hộ moto ILM'),
    ('kewig', 'KEWIG', 'Giá đỡ và phụ kiện xe máy Kewig'),
    ('komine', 'KOMINE', 'Đồ bảo hộ moto Komine'),
    ('scoyco', 'SCOYCO', 'Đồ bảo hộ moto Scoyco'),
    ('spyke', 'SPYKE', 'Áo giáp và đồ bảo hộ moto Spyke'),
    ('taichi', 'TAICHI', 'Đồ bảo hộ moto Taichi')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible
  AND target.seo_title IS NOT DISTINCT FROM copy.previous_value;

UPDATE categories AS target
SET seo_description_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('gang-tay-xe-may-moto', 'Genuine motorcycle gloves in HCMC: Komine, RS Taichi, LS2, ILM. Fingerless, full-finger and full leather styles with CE armour. From 550,000đ. Zalo 0764640679', 'Explore genuine motorcycle gloves by Komine, RS Taichi, LS2 and ILM. Compare full-finger, fingerless and leather options.'),
    ('mu-bao-hiem-dual-sport', 'Dual-sport helmets for mixed road and off-road riding. LS2 MX436, Caberg Tanami Carbon, ILM WS-902. ECE certified, ADV style. Bigbike.vn HCMC — Zalo 0764 640 679.', 'Compare dual-sport helmets for road and off-road rides, including LS2 MX436, Caberg Tanami Carbon and ILM WS-902.'),
    ('tui-deo-hong-tui-deo-dui', 'Genuine GIVI waist bags and leg bags for riders in HCMC. Eight models from 1L to 4L, including tarpaulin waterproof versions. From 380,000đ. Zalo 0764640679', 'Compare GIVI waist and leg bags from 1 to 4 litres, including waterproof tarpaulin options for carrying small items on a ride.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible AND NOT target.deleted
  AND target.seo_description_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE categories AS target
SET seo_description = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('balo-tui-deo-tui-treo-xe', 'Balo phượt, túi đeo hông, túi đeo đùi và túi treo xe máy chính hãng GIVI, Komine, Rhinowalk tại TP.HCM. Có túi hít bình xăng 12L. Giá từ 380.000đ. Zalo 0764640679', 'Khám phá balo phượt, túi đeo hông, túi đeo đùi và túi treo xe GIVI, Komine, Rhinowalk. Xem dung tích và cách lắp của từng mẫu.'),
    ('giay-bao-ho-moto-phuot', 'Giày bảo hộ moto chính hãng tại TP.HCM: ILM, Komine, LS2, RS Taichi, Scoyco. Nhóm mùa hè thoáng và nhóm touring, ADV chống nước. Giá từ 2.080.000đ. Zalo 0764640679', 'Xem giày bảo hộ moto ILM, Komine, LS2, RS Taichi và Scoyco. Có dòng lưới cho mùa nóng và dòng chống nước cho touring.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible AND NOT target.deleted
  AND target.seo_description IS NOT DISTINCT FROM copy.previous_value;

UPDATE categories AS target
SET seo_title_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('gang-tay-mua-he', 'SUMMER GLOVES', 'Summer Motorcycle Gloves for Hot Weather'),
    ('gang-tay-touring', 'TOURING GLOVES', 'Motorcycle Touring Gloves for Longer Rides'),
    ('giay-mua-he', 'MESH RIDING BOOTS', 'Breathable Mesh Motorcycle Riding Boots')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible AND NOT target.deleted
  AND target.seo_title_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE categories AS target
SET seo_title = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('balo-tui-deo-tui-treo-xe', 'Balo phượt, túi đeo hông, túi treo xe GIVI Komine Rhinowalk | Bigbike.vn', 'Balo phượt, túi đeo và túi treo xe máy'),
    ('giay-mua-he', 'Giày moto mùa hè', 'Giày bảo hộ moto mùa hè thoáng khí'),
    ('giay-touring', 'Giày moto touring', 'Giày bảo hộ moto touring đi đường dài'),
    ('phu-kien-cho-xe', 'Phụ kiện cho xe', 'Phụ kiện lắp trên xe máy và moto')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.is_visible AND NOT target.deleted
  AND target.seo_title IS NOT DISTINCT FROM copy.previous_value;

UPDATE products AS target
SET seo_description_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('ao-bao-ho-ilm-jam1', 'Breathable & abrasion-resistant: This motorcycle jacket is designed with many mesh panels to maximize airflow, suitable for all weather. Good breathability helps', 'The ILM JAM1 motorcycle jacket uses breathable mesh panels to help keep air flowing on warm-weather rides.'),
    ('ao-bao-ho-ilm-jrc2', 'Waterproof & breathable: The ILM mesh motorcycle jacket comes with a removable waterproof liner, suitable for rainy rides. With its large mesh area, the jacket', 'The ILM JRC2 mesh motorcycle jacket has a removable waterproof liner for rides in changing weather.'),
    ('ao-bao-ho-moto-mua-he-ilm-jrf4', '360° reflective visibility: The entire body of this motorcycle jacket is coated with high-visibility reflective material, helping you stand out from every angle,', 'The ILM JRF4 motorcycle jacket uses reflective material for visibility from multiple directions, including in low light.'),
    ('ao-giap-moto-mua-he-ls2-airy-man', 'AIRY MAN ARMORED JACKET – ARMOR INCLUDED, LIGHTWEIGHT, EXTREMELY COOL FOR SUMMER 1. Material & Design: • Smooth airy mesh fabric — no pressure points, extremely', 'The LS2 Airy Man is a lightweight summer motorcycle jacket with breathable mesh and included armour.'),
    ('ao-lot-thun-lanh-mac-trong-ao-bao-ho-taichi-rsu329', 'The Taichi RSU329 cool-touch base-layer shirt is a premium inner garment specially designed to bring comfort and confidence to the wearer. The soft, cool stretch', 'The RS Taichi RSU329 is a cool-touch stretch base-layer shirt for wearing under a motorcycle jacket.'),
    ('ao-lot-thun-lanh-mac-trong-giap-moto', 'A cool-dry base-layer shirt worn under motorcycle protective gear for comfort while wearing armor - wicks sweat, balances body temperature, and keeps your armor', 'This cool-dry motorcycle base-layer shirt helps move sweat away from the skin when worn under riding armour.'),
    ('ao-mua-bo-givi-ars03', 'GIVI ARS03 ACQUARIDE RAIN SUIT Material and waterproofing The GIVI ARS03 Acquaride rain suit is made of Nylon 210T fabric, 70D×70D thread density, with a premium', 'GIVI ARS03 Acquaride is a motorcycle rain suit made with 210T nylon. View the fabric, fit and waterproofing details.'),
    ('ao-mua-ilm-rs03', 'Premium Waterproof Motorcycle Rain Suit – Breathable & Durable • Superior waterproofing: A waterproof coating rated >10,000mm H₂O, combined with waterproof zippers', 'The ILM RS03 motorcycle rain suit uses a waterproof coating rated over 10,000 mm H₂O and waterproof zippers.'),
    ('balo-moto-phuot-chong-nuoc-givi-25l-pbp02', 'GIVI 25L PBP02 WATERPROOF TOURING MOTORCYCLE BACKPACK The PBP02 is a dedicated waterproof backpack designed for people who frequently ride a motorcycle in harsh', 'The GIVI PBP02 is a 25-litre waterproof touring backpack designed to carry luggage on motorcycle rides in wet weather.'),
    ('balo-moto-phuot-givi-ea148', 'GIVI EA148B TOURING MOTORCYCLE BACKPACK Strong waterproofing – Ergonomic design – A stable companion on every road The GIVI EA148 is a versatile backpack designed', 'Explore the GIVI EA148B touring motorcycle backpack, designed for waterproof storage and an ergonomic fit on the road.'),
    ('balo-moto-phuot-ilm-bp01', '30L Multi-Purpose Backpack – Water-Resistant, Good Load Capacity • Large 30L capacity: Meets daily and outdoor carrying needs. • High-elasticity mesh straps,', 'The ILM BP01 is a 30-litre multipurpose motorcycle backpack with water-resistant construction and flexible mesh straps.'),
    ('balo-moto-phuot-komine-sa-208-chong-nuoc', 'The Komine SA-208 Waterproof Backpack is a great choice for touring enthusiasts and motorcycle commuters, with a practical design, high durability, and effective', 'The Komine SA-208 is a 20-litre waterproof backpack for motorcycle touring and commuting. See its dimensions and weight.'),
    ('balo-phuot-chong-nuoc-komine-sa-200', 'The Komine SA-200 Waterproof Backpack is a great choice for touring enthusiasts and motorcycle commuters, with a practical design, high durability, and effective', 'The Komine SA-200 is a 30-litre waterproof motorcycle backpack with room for a 15.6-inch laptop.'),
    ('balo-phuot-givi-ea129b', 'Givi 15-Liter Backpack - EA129B Material: Durable 600D fabric, stain-resistant and abrasion-resistant. The inner PU lining adds rigidity and helps the backpack keep', 'The GIVI EA129B is a 15-litre motorcycle backpack with durable 600D fabric and a PU lining that helps it hold its shape.'),
    ('day-rang-rokstraps-co-gian-motocycle-stretch-strap-150-cm', 'Experience ultimate convenience with the versatile 1,500mm ROK Straps, helping you secure anything in seconds Ideal size: Up to 1500mm long and 25mm wide, perfect', 'Secure motorcycle luggage with a 25 mm-wide ROK stretch strap that adjusts up to 1,500 mm.'),
    ('day-rang-rokstraps-co-gian-pack-strap-stretch-strap-1-060-mm', '@bigbike.vn Saving a few tens of thousands on a cheap strap, only to scratch your whole bodywork worth millions !? Is it worth it?? #ROKSTRAPS #biker #Dayrang', 'Use the 106 cm ROK Strap to secure luggage on a motorcycle. See the tie-down details and check availability at BigBike.'),
    ('gang-tay-bao-ho-taichi-rst463', 'Taichi RST463 gloves are a perfect choice for motorcyclists looking for a pair of gloves that are both comfortable and protective. They are made of high-quality', 'Explore RS Taichi RST463 motorcycle gloves for a balance of hand protection and comfort. Check sizes and availability at BigBike.'),
    ('gang-tay-komine-gk-259-protect-fingerless-mesh', 'Komine GK-259 genuine fingerless gloves, the latest 2022 model, for motorcycle and touring protection, offering the most comfortable experience for beginners.', 'The Komine GK-259 is a fingerless mesh glove for motorcycle riders. View the design and available sizes at BigBike.'),
    ('gang-tay-moto-mua-he-ilm-jc44', 'ILM JC44 Motorcycle Protective Gloves – Comprehensive Protection, Breathable, Smart Touchscreen ControlThe ILM JC44 are a product developed to ILM''s standards,', 'The ILM JC44 motorcycle glove combines breathable mesh, knuckle padding and touchscreen control for everyday rides.'),
    ('gang-tay-moto-mua-he-komine-gk-1633-3d-protect-mesh', 'Genuine Komine GK-1633 3D Protect Mesh gloves: optimal protection, breathable, high-quality materials, carbon palm slider, 3D mesh, 4D anti-counterfeit stamp.', 'The Komine GK-1633 motorcycle glove combines breathable 3D mesh with a carbon palm slider. See sizing at BigBike.'),
    ('gang-tay-moto-mua-he-taichi-rst129-cool-ride-inner', 'The TAICHI RST129 INNER GLOVES are considered a suitable solution for those whose hands sweat a lot. Beyond their cool-touch function, they quickly diffuse sweat', 'RS Taichi RST129 Cool Ride inner gloves are designed to help spread perspiration under a pair of motorcycle gloves.'),
    ('gang-tay-moto-mua-he-taichi-rst465', 'TAICHI RST465 Gloves RST465 is a touring glove designed primarily to provide maximum protection for the rider. Inspired by gloves used on the racetrack, the RST465', 'The RS Taichi RST465 is a touring motorcycle glove with a track-inspired design. Review protection features and available sizes.'),
    ('gang-tay-moto-mua-he-taichi-rst468', 'Featuring a dynamic street-casual design together with outstanding breathability, the RS Taichi Air Through Mesh gloves are the perfect choice for city rides or', 'RS Taichi RST468 Air Through Mesh gloves use a breathable, street-oriented design suited to urban riding.'),
    ('gang-tay-moto-phuot-ls2-ray-lady', 'LS2 Ray motorcycle touring gloves for women with a strong design, safe protective knuckles, soft and breathable material. The index finger is smartphone compatible.', 'LS2 Ray Lady touring gloves feature breathable material, knuckle protection and a touchscreen-compatible index finger.'),
    ('giay-moto-phuot-chong-nuoc-taichi-rss011-drymaster-fit-hoop', 'TAICHI RSS011 DRYMASTER- FIT HOOP with Taichi''s special waterproof and breathable technology "Dry Master" used on the exterior, makes these shoes suitable for all', 'RS Taichi RSS011 Fit Hoop motorcycle boots feature a waterproof, breathable Drymaster outer layer for touring.'),
    ('giay-moto-phuot-chong-nuoc-taichi-rss014-break-shoes-khaki', 'The Taichi RSS014 Drymaster Break sneaker-style motorcycle shoes are not only suitable for street style, but also fulfill essential functions such as waterproofing', 'The RS Taichi RSS014 Drymaster Break is a waterproof motorcycle riding shoe with a sneaker-style design.'),
    ('giay-moto-phuot-taichi-rss013-drymaster-chong-nuoc', 'Enjoy your tour with Taichi RSS013 Drymaster waterproof motorcycle touring shoes - ensuring dryness and comfort, along with the BOA system for maximum security.', 'RS Taichi RSS013 Drymaster touring shoes pair waterproof construction with a BOA fit system. Check details and sizes.'),
    ('khan-trum-dau-hevik-hvb210', 'HEVIK BALACLAVA TECHNICAL HEAD COVER - HVB210 PRODUCT MATERIALS AND FEATURES Hevik''s Balaclava line uses a combination of several specialized fibers: Polypropylene', 'The HEVIK HVB210 is a technical balaclava for use under a motorcycle helmet. Review its fabric and fit details at BigBike.'),
    ('quan-bao-ho-ilm-pjn1', 'Abrasion resistance: For bikers who value both style and safety, the ILM PJN1 men''s motorcycle jeans are reinforced with aramid fiber at key areas (hips, thighs,', 'ILM PJN1 motorcycle jeans use aramid reinforcement in key areas for abrasion resistance. Check the fit and sizing at BigBike.'),
    ('quan-giap-moto-mua-he-hevik-neptune-hvt409', 'HEVIK NEPTUNE HVT409 PROTECTIVE PANTS Outer fabric 60% Cotton – 37% Polyester – 3% Spandex: As comfortable as regular jeans but durable, holding its shape with a', 'HEVIK Neptune HVT409 motorcycle pants use cotton, polyester and spandex for a flexible, jeans-like fit. See sizes at BigBike.'),
    ('quan-lot-thun-lanh-mac-trong-quan-bao-ho-taichi-rsu328', 'Taichi RSU328 Cool-Touch Base-Layer Pants The Taichi RSU328 base-layer pants are an ideal choice for those seeking comfort, coolness, and durability all day long.', 'RS Taichi RSU328 cool-touch pants are a comfortable base layer designed to wear under motorcycle riding trousers.'),
    ('trum-dau-fullface-sixs-balaclava-italy', 'A head scarf used as a liner when wearing a Fullface, dual sport or premium 3/4 helmet made in Italy from the Sixs/Six2 Balaclava brand feels great when always in', 'The SIXS full-face balaclava is made in Italy to wear under a motorcycle helmet. See the fit and materials at BigBike.'),
    ('trum-dau-mang-ben-trong-mu-bao-hiem-bigbike-keo-cam-thun-lanh', 'The “BIGBIKE balaclava” is part of the protective-accessory line for motorcyclists, especially big-bike riders, used to: Main uses: • Keep the inside of the helmet', 'The BigBike Cool-Dry balaclava can be worn under a motorcycle helmet. Read about its fit and use before choosing a size.'),
    ('trum-dau-taichi-rsx158-cho-mu-bao-hiem', 'RS Taichi RSX158 Cool Ride Balaclava ▪️ Material: 83% polyester, 17% polyurethane ▪️ Cool-touch stretch fabric, UV-resistant, with a seam structure that hugs the', 'The RS Taichi RSX158 Cool Ride balaclava uses a cool-touch stretch fabric made of 83% polyester and 17% polyurethane.'),
    ('trum-nua-dau-mang-ben-trong-mu-bao-hiem', 'A half-head balaclava is an ideal accessory for outdoor activities such as motorcycling, running, skiing, cycling, climbing, or long hikes in cold weather. 🔹', 'Wear this half-head balaclava as a liner under a motorcycle helmet or during outdoor activities. See shape and fit details.'),
    ('tui-chong-nuoc-ilm-bl01', 'Product information 🔹 Key features • Spacious 40-liter capacity: Comfortably holds a laptop, 2 full-face helmets, a rain suit, accessories, and personal items for', 'The ILM BL01 is a 40-litre waterproof storage bag for motorcycle trips, with room for riding gear and personal items.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.publish_status = 'PUBLISHED'
  AND target.seo_description_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE products AS target
SET seo_description = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('ao-bao-ho-di-xe-may-ls2-bolton-air-man', '♦ Áo thiết kế 2 lớp tiện lợi ♦ Phù hợp đi mùa hè và mưa bất chợt ♦ Giáp đạt chuẩn CE tại vai, tay, lưng là 1 option mua kèm ♦ Tặng áo lót thun lạnh mặc bên trong', 'Áo moto LS2 Bolton Air Man có thiết kế hai lớp cho mùa hè và mưa bất chợt. Các miếng giáp vai, khuỷu tay và lưng bán kèm tùy chọn.'),
    ('ao-bao-ho-ilm-jam1', 'Thoáng khí & chống mài mòn: Áo khoác đi xe máy được thiết kế với nhiều mảng vải lưới, tối đa hóa luồng không khí, phù hợp cho mọi thời tiết. Khả năng thoáng khí tốt', 'Áo khoác moto ILM JAM1 dùng nhiều mảng vải lưới để tăng lưu thông không khí khi đi xe. Xem chi tiết chất liệu và cách chọn size.'),
    ('ao-bao-ho-ilm-jrc2', 'Chống thấm nước & thoáng khí: Áo khoác moto lưới ILM đi kèm lớp lót chống nước có thể tháo rời, phù hợp cho những chuyến đi mưa. Với diện tích lưới lớn, áo mang lại', 'Áo giáp moto ILM JRC2 kết hợp vải lưới thoáng với lớp lót chống nước tháo rời cho những chuyến đi gặp mưa.'),
    ('ao-bao-ho-moto-mua-he-ilm-jrf4', 'Tầm nhìn phản quang 360°: Toàn bộ thân áo khoác đi xe máy được phủ vật liệu phản quang độ hiển thị cao, giúp bạn nổi bật từ mọi góc độ, đặc biệt trong điều kiện', 'Áo khoác moto ILM JRF4 dùng vật liệu phản quang giúp người đi xe dễ được nhìn thấy từ nhiều hướng khi thiếu sáng.'),
    ('ao-bao-ho-taichi-rsj335-quick-dry-parka', 'Điểm nổi bật của áo bảo hộ Taichi RSJ335 Quick Dry Parka là tính năng "Quick Dry", giúp áo mau khô sau khi bị ướt. Điều này rất quan trọng trong trong môi trường ẩm', 'Áo bảo hộ RS Taichi RSJ335 Quick Dry Parka có vải mau khô sau khi bị ướt. Tham khảo cấu tạo và kích cỡ của mẫu áo.'),
    ('ao-mua-bo-givi-ars03', '♦ Chỉ số chống thấm nước 20.000 mm ♦ Phản quang 3M ♦ Đai dán cổ giúp giữ ấm và tăng khả năng chống nước vào cổ ♦ Mặc ngoài giáp bảo hộ moto ♦ Túi đựng tích hợp', 'Bộ áo mưa GIVI ARS03 chống thấm 20.000 mm, có chi tiết phản quang 3M và đai dán cổ. Thiết kế để mặc ngoài đồ bảo hộ moto.'),
    ('balo-moto-phuot-komine-sa-208-chong-nuoc', '♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hỗ trợ trả góp 3-6-9-12 tháng ♦ Dung tích 20 lít, nặng 800gr ♦ Kích thước 45cm x 30cm x 15cm. ♦ Đựng', 'Balo Komine SA-208 dung tích 20 lít, nặng 800 g. Xem kích thước 45 × 30 × 15 cm và thông tin chống nước của mẫu.'),
    ('balo-phuot-chong-nuoc-komine-sa-200', 'Hỗ trợ trả góp 3-6-9-12 tháng Dung tích 30 lít, nặng 600gr Kích thước 51cm x 34cm x 18cm. Đựng được laptop 15.6″ và nhiều vật dụng khác Chất liệu chống mài mòn', 'Balo Komine SA-200 dung tích 30 lít, nặng 600 g và có chỗ đựng laptop 15,6 inch. Xem kích thước và chất liệu tại BigBike.'),
    ('gang-tay-bao-ho-taichi-rst463', 'Găng tay Taichi RST463 một sự lựa chọn hoàn hảo cho người đi mô tô đang tìm kiếm một đôi găng tay vừa thoải mái vừa bảo vệ. Chúng được làm bằng vật liệu chất lượng', 'Xem găng tay moto RS Taichi RST463. Tham khảo chất liệu, khả năng bảo vệ bàn tay và cách chọn kích cỡ trước khi mua.'),
    ('gang-tay-moto-mua-he-ilm-jc44', '♦ Găng tay bảo hộ xe máy ILM JC44 chính hãng ILM Helmet ♦ Chất liệu vải Mesh thoáng mát ♦ Thiết kế kiểu dáng phù hợp đi hằng & tour ngắn ♦ Bảo vệ knuckle Foam dạng', 'Găng tay moto ILM JC44 dùng vải lưới thoáng và có đệm bảo vệ khớp ngón. Kiểu găng phù hợp đi hằng ngày và tour ngắn.'),
    ('gang-tay-moto-mua-he-komine-gk-269-adventure-mesh', '♦ Chính hãng Komine Nhật Bản có tem 4D chống hàng giả ♦ Bảo hành 3 tháng lỗi NSX ♦ Vải lưới thoáng khi ♦ Thích hợp mùa hè, dễ dàng sử dụng điện thoại ♦ Size: M, L,', 'Găng tay Komine GK-269 Adventure Mesh dùng vải lưới cho mùa nóng, hỗ trợ thao tác màn hình cảm ứng và có tem 4D chống hàng giả.'),
    ('gang-tay-moto-mua-he-taichi-rst469-urban-air', '♦ Găng tay RS Taichi RST469 được phân phối chính hãng tại Bigbike.vn ♦ Chất liệu vải lưới công nghệ AIR THRU thoáng khí ♦ Thiết kế thông minh giúp thao tác tay ga', 'Găng tay RS Taichi RST469 Urban Air dùng vải lưới AIR THRU thoáng khí. Xem cấu tạo và cách chọn kích cỡ tại BigBike.'),
    ('gang-tay-moto-phuot-ls2-ray-lady', 'Găng tay moto phượt LS2 Ray cho phái đẹp với thiết kế mạnh mẽ, gù bảo vệ an toàn, chất liệu mềm mại, thoáng khí. Ngón trỏ sử đụng được điện thoại smartphone', 'Găng tay touring LS2 Ray Lady có chất liệu thoáng, gù bảo vệ khớp ngón và ngón trỏ thao tác được trên màn hình cảm ứng.'),
    ('gay-gan-camera-kewig-qg-2', 'Kewig QG-2 thay đổi vị trí kẹp giữa baga, crash bar và ghi đông. Kẹp càng cua dùng cho ống 12mm tới 45 mm, vít chống trộm giữ kẹp trên xe, không khoá máy quay.', 'Kewig QG-2 thay đổi vị trí kẹp giữa baga, crash bar và ghi đông. Kẹp càng cua dùng cho ống 12mm tới 45 mm, vít chống trộm giữ kẹp trên xe.'),
    ('giap-bao-ho-tay-vai-lung-d30', 'D3O được thiết kế bởi các chuyên gia về bảo vệ tác động tại D3O. đã mang lại cải thiện 45% khả năng thoáng khí trong khi vẫn duy trì được tính năng vượt trội.', 'Xem miếng giáp D3O cho tay, vai và lưng của áo bảo hộ moto. Kiểm tra kiểu và kích cỡ tương thích với túi giáp của áo.'),
    ('giap-goi-titanium-hevik-hvk001', '♦Vỏ ngoài bằng hợp kim Titanium độ bền cao - khả năng chịu lực tốt. ♦Bảo vệ tòan bộ vùng đầu gối - ống quyển. ♦Đệm EVA bên trong để tạo sự thoải mái. ♦Dây đai đàn', 'Giáp gối HEVIK HVK001 có vỏ hợp kim titanium, che đầu gối và ống quyển. Lớp đệm EVA giúp người dùng dễ chịu hơn khi đeo.'),
    ('giap-lung-ls2', 'THÔNG SỐ KỸ THUẬT - Đạt tiêu chuẩn EN 1621-2:2014 Level 2 - Chất liệu Viscoflex cho hiệu quả hấp thu xung động và bảo vệ tốt hơn - Trang bị 10 lỗ thông gió giúp', 'Miếng giáp lưng LS2 dùng vật liệu Viscoflex, đạt EN 1621-2:2014 cấp 2 và có 10 lỗ thông gió. Xem thông số trước khi chọn.'),
    ('giay-moto-touring-komine-bk-088', 'Giày bảo hộ chống nước Komine BK-088 là sản phẩm được thiết kế dành riêng cho những người lái xe máy, mang đến sự bảo vệ tối ưu và cảm giác thoải mái khi di chuyển', 'Giày Komine BK-088 dành cho người đi moto touring, có thiết kế chống nước. Xem cấu tạo giày và các kích cỡ tại BigBike.'),
    ('mu-bao-hiem-fullface-ls2-ff808-stream-ii', 'LS2 FF808: Mũ bảo hiểm Fullface hai kính, vỏ KPA, 2 kính, sẵn chốt Pinlock 70, chuẩn ECE 22.06, phù hợp người đi làm xa, phượt cuối tuần và có hỗ trợ đeo kính cận.', 'Mũ fullface LS2 FF808 Stream II có vỏ KPA, hai kính, chốt Pinlock 70 và chuẩn ECE 22.06. Tham khảo mẫu và size.'),
    ('quan-bao-ho-ilm-bjn01', NULL, 'Xem quần giáp moto mùa hè ILM BJN01, kèm thông tin cấu tạo, cách chọn kích cỡ và tình trạng hàng tại BigBike.'),
    ('quan-bao-ho-ilm-pjn1', 'Khả năng chống mài mòn: Dành cho những biker coi trọng cả phong cách lẫn an toàn, quần jeans moto nam ILM PJN1 được gia cố sợi aramid tại các vị trí quan trọng', 'Quần jean moto ILM PJN1 gia cố sợi aramid ở các vị trí cần chống mài mòn. Xem cấu tạo và chọn kích cỡ phù hợp.'),
    ('quan-bao-ho-jean-spirit', 'Thoạt nhìn bạn nghĩ đây là chiếc quần jean thời trang mát mẻ, giản dị, nhưng nó được làm từ vải aramid loại vải này được sử dụng trong bộ đồ đua chống mài mòn.', 'Quần giáp jean moto Spirit dùng vải aramid chống mài mòn. Xem thiết kế, thông số và các kích cỡ tại BigBike.'),
    ('tai-nghe-bluetooth-mesh-intercom-scs-t2-plus-cho-mu-bao-hiem', '♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Sản phẩm chính hãng SCS tại Việt Nam ♦ Intercom 10 người 1000m ♦ Bảo hành 1 đổi 1 lỗi NSX trong 2 năm', 'Tai nghe mũ bảo hiểm SCS T2 Plus hỗ trợ Mesh Intercom cho nhóm đến 10 người. Xem thông số và tính năng kết nối.'),
    ('trum-dau-taichi-rsx158-cho-mu-bao-hiem', 'Made in Korea Sản phẩm chính hãng Taichi Nhật Bản Đường may ôm sát không bị cấn Chống tia UV tốt (tỷ lệ che chắn tia cực tím trên 90%) Chất liệu: 83% polyester, 17%', 'Khăn trùm đầu RS Taichi RSX158 có đường may ôm sát, dùng chất liệu polyester pha polyurethane và được sản xuất tại Hàn Quốc.'),
    ('tui-chong-nuoc-ilm-bl01', '♦ Bảo hành https://bigbike.vn/chinh-sach-bao-hanh.html ♦ Hỗ trợ trả góp 3-6-9-12 tháng thông qua thẻ tín dụng ♦ Dung tích: 40 lít ♦ Chất liệu vải chống gió,', 'Túi chống nước ILM BL01 dung tích 40 lít giúp mang đồ đi tour. Xem thông tin sức chứa và thông số sản phẩm tại BigBike.'),
    ('tui-deo-dui-moto-givi-ea140b', 'Túi GIVI EA140 thiết kế để đeo bên má đùi, kích thước : 140x220x70, chất liệu Polyester 600D PU và Polyester PU nhiều lớp.Mua chính hãng tại BIGBIKE.VN', 'Túi đeo đùi GIVI EA140B có kích thước 140 × 220 × 70 mm, dùng polyester 600D PU và polyester PU nhiều lớp.')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.publish_status = 'PUBLISHED'
  AND target.seo_description IS NOT DISTINCT FROM copy.previous_value;

UPDATE products AS target
SET seo_title_en = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('ao-lot-thun-lanh-mac-trong-giap-moto', 'COOL-DRY BASE-LAYER SHIRT FOR WEARING UNDER MOTORCYCLE PROTECTIVE GEAR', 'Cool-dry base layer for motorcycle armour'),
    ('gang-tay-moto-mua-he-taichi-rst129-cool-ride-inner', 'RS Taichi RST129 Cool Ride Inner summer motorcycle gloves', 'RS Taichi RST129 Cool Ride Inner Gloves'),
    ('giay-moto-phuot-chong-nuoc-taichi-rss014-break-shoes-khaki', 'TAICHI RSS014 BREAK KHAKI WP MOTORCYCLE TOURING SHOES - BIGBIKE.VN', 'RS Taichi RSS014 Drymaster Break Touring Shoes'),
    ('trum-dau-mang-ben-trong-mu-bao-hiem-bigbike-keo-cam-thun-lanh', 'Bigbike Cool-Dry baclaclava', 'BigBike Cool-Dry Helmet Balaclava')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.publish_status = 'PUBLISHED'
  AND target.seo_title_en IS NOT DISTINCT FROM copy.previous_value;

UPDATE products AS target
SET seo_title = copy.new_value, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('ao-mua-ilm-rs03', 'Đồ đi mưa ILM RS03', 'Bộ áo mưa moto ILM RS03 chống thấm'),
    ('gang-tay-komine-gk-259-protect-fingerless-mesh', 'KOMINE GK-259 GĂNG TAY CHÍNH HÃNG CỤT NGÓN MỚI NHẤT 2022', 'Găng tay cụt ngón Komine GK-259 lưới thoáng')
) AS copy(slug, previous_value, new_value)
WHERE target.slug = copy.slug
  AND target.publish_status = 'PUBLISHED'
  AND target.seo_title IS NOT DISTINCT FROM copy.previous_value;

UPDATE site_settings
SET setting_value_en = 'Shop genuine motorcycle helmets, jackets, gloves and boots at BigBike in Ho Chi Minh City. In-store fitting and nationwide delivery.',
    updated_at = CURRENT_TIMESTAMP
WHERE setting_key = 'seo_home_description'
  AND setting_value_en = 'BigBike has sold genuine motorcycle helmets, jackets, gloves and boots in Ho Chi Minh City since 2014. Honest advice, in-store fitting, nationwide delivery.';

-- Liên kết các banner đã đối chiếu với sản phẩm trong hình. Giữ liên kết mới của chủ shop.
UPDATE sliders AS slider
SET product_id = product.id, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('slider_home_1', '/media/wp-uploads/2025/08/csbrdve-1.jpg', 'mu-bao-hiem-fullface-ilm-mf509'),
    ('slider_home_3', '/media/wp-uploads/2025/08/ls2-como-vs-garda.jpg', 'ao-giap-bao-ho-mua-he-ls2-garda-air'),
    ('slider_home_4', '/media/wp-uploads/2024/10/scs-s9x.jpg', 'tai-nghe-scs-s9x-bluetooth-cho-mu-bao-hiem'),
    ('slider_home_6', '/media/wp-uploads/2023/12/spyke.jpg', 'ao-giap-moto-adventure-spyke-sahara-vented'),
    ('slider_home_7', '/media/wp-uploads/2023/08/SCS-NEW-03-03-2.png', 'tai-nghe-bluetooth-intercom-dual-camera-scs-s12')
) AS audited(slider_id, image_url, product_slug)
JOIN products AS product ON product.slug = audited.product_slug
WHERE slider.id = audited.slider_id
  AND slider.location = 'home'
  AND slider.is_active
  AND slider.product_id IS NULL
  AND slider.desktop_image ->> 'url' = audited.image_url
  AND product.publish_status = 'PUBLISHED'
  AND NOT product.discontinued
  AND NULLIF(BTRIM(product.name_en), '') IS NOT NULL;
