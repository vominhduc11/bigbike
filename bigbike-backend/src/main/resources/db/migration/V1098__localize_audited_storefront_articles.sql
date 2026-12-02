-- SEO_RULE_017: bản biên tập tiếng Anh từ bài gốc của BigBike.
-- Giữ nguyên bản dịch và nội dung nguồn nếu chúng đã được sửa.

ALTER TABLE articles ADD COLUMN cover_image_url_en TEXT;
ALTER TABLE articles ADD COLUMN cover_image_alt_en VARCHAR(255);

UPDATE articles
SET title_en = 'How to Remove Odours from a Motorcycle Helmet',
    cover_image_url_en = '/media/wp-uploads/2026/05/non-bao-hiem-fullface.jpg',
    cover_image_alt_en = 'A full-face motorcycle helmet',
    body_en = $english$
<p>Sweat and moisture tend to build up in the lining of a motorcycle helmet. Full-face, open-face and half helmets differ in construction, but the basic approach to cleaning the padding is much the same. Follow the care instructions for your specific helmet and let every part dry before your next ride.</p>
<h2>Quick ways to freshen a helmet</h2>
<p>After a ride, wipe sweat from the inner padding with a clean cloth and leave the helmet in a dry, ventilated place. An odour remover specifically designed for helmets can help when you are short on time. Apply it according to its instructions. A dry sachet of activated charcoal or a moisture absorber can help overnight. A washable helmet liner can also reduce how much sweat reaches the padding during repeated rides.</p>
<h2>How to clean the lining properly</h2>
<ol><li>Get a soft cloth, lukewarm water, mild cleaner and a clean towel. Read the helmet manual before taking anything apart.</li><li>If the comfort liner and cheek pads are removable, detach them carefully and wash them according to the manufacturer’s instructions. For a fixed lining, wipe it in place with a lightly dampened cloth.</li><li>Wipe away any cleaner residue. Clean the visor separately with products approved for the visor and any coating.</li><li>Air-dry the lining and pads in the shade. Reinstall them only when completely dry, and check they are secure before riding.</li></ol>
<h2>When stronger odours need attention</h2>
<p>Clean a helmet promptly if it smells sour after a short ride, the lining is grimy, or the helmet has been worn repeatedly in the rain. Absorbent sachets can help after cleaning. Fragrance alone can mask a smell while moisture remains. Avoid soaking the impact-absorbing foam, putting strong chemicals on the lining or visor, and drying the helmet with direct heat.</p>
<h2>Preventing odours between rides</h2>
<p>Let your hair dry before putting the helmet on. Air it out after sweaty rides and keep it out of damp storage. Clean more often during heavy use or rainy weather. Inspect the lining and chin strap during cleaning. If padding can no longer be cleaned, check whether the manufacturer offers replacement pads. If the shell, strap or protective structure is damaged, have the helmet assessed and follow the manufacturer’s replacement guidance.</p>
$english$,
    seo_title_en = COALESCE(NULLIF(BTRIM(seo_title_en), ''), 'How to Remove Odours from a Motorcycle Helmet'),
    seo_description_en = COALESCE(NULLIF(BTRIM(seo_description_en), ''), 'Clean helmet padding, dry it safely and prevent persistent odours with this guide to maintaining your motorcycle helmet.'),
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'cach-khu-mui-mu-bao-hiem'
  AND publish_status = 'PUBLISHED'
  AND md5(body) = '4981a85fb43b6983122782193f2eed03'
  AND NULLIF(BTRIM(title_en), '') IS NULL
  AND NULLIF(BTRIM(body_en), '') IS NULL;

UPDATE articles
SET title_en = 'How to Clean Motorcycle Boots Without Losing Their Shape',
    cover_image_url_en = '/media/wp-uploads/2026/06/ve-sinh-dung-cach-giup-giay-bao-ho-sach-va-ben-hon.jpg',
    cover_image_alt_en = 'Wiping dirt from a black motorcycle boot by hand',
    body_en = $english$
<p>Motorcycle boots collect road dust, mud, sweat and moisture. Cleaning them by hand and allowing them to dry gradually helps protect the materials and keeps the boots in shape. Start with the care label, especially if the boots have leather, a waterproof membrane or bonded reinforcement.</p>
<h2>Get your supplies ready</h2>
<p>Use a soft brush, a cloth, lukewarm water and a mild cleaner suitable for the boot material. A second brush is useful for the sole. Avoid bleach, harsh solvents and stiff scrubbing brushes on the upper.</p>
<h2>Six steps to clean motorcycle boots</h2>
<ol><li>Remove laces and insoles if the manufacturer allows it.</li><li>Brush off loose dirt. Loosen caked mud from the sole, taking extra care around seams and fastenings.</li><li>Clean the upper with a soft brush or damp cloth. Work a small area at a time and wipe away excess cleaner.</li><li>Wipe sweat from the inside with a lightly dampened cloth. Let the boot ventilate to reduce lingering odours.</li><li>Clean removable laces and insoles separately, following their material care instructions.</li><li>Air-dry the boots in a ventilated, shaded area. Use clean paper or shoe trees to support the shape and change damp paper as needed.</li></ol>
<h2>Care for different materials</h2>
<p>Use a suitable leather cleaner on leather boots and avoid soaking them. Brush mesh or fabric gently so you do not pull the fibres. Clean waterproof boots with products recommended for the membrane, and avoid saturating them through the opening. Boots with reinforced soles or toe caps need particular care at seams and joins. Follow the maker’s washing and drying instructions.</p>
<h2>What to avoid</h2>
<p>Keep boots out of the washing machine unless the care label expressly permits it. Avoid twisting, wringing, prolonged soaking, direct midday sun and hot dryers. Thoroughly dry the inside before wearing the boots again. Look for cracked uppers, worn-out tread, loose soles or damaged fasteners. If the protective parts no longer work as intended, consult the manufacturer or replace the boots.</p>
$english$,
    seo_title_en = COALESCE(NULLIF(BTRIM(seo_title_en), ''), 'How to Clean Motorcycle Boots Without Losing Their Shape'),
    seo_description_en = COALESCE(NULLIF(BTRIM(seo_description_en), ''), 'Learn how to wash, dry and care for leather, mesh and waterproof motorcycle boots without damaging their shape.'),
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'cach-giat-giay-bao-ho'
  AND publish_status = 'PUBLISHED'
  AND md5(body) = 'd3d5b2d7829c45d213e8b266de3d9d1d'
  AND NULLIF(BTRIM(title_en), '') IS NULL
  AND NULLIF(BTRIM(body_en), '') IS NULL;

UPDATE articles
SET title_en = 'A Brief History of the Motorcycle Helmet',
    cover_image_url_en = '/media/wp-uploads/2026/05/non-bao-hiem-la-gi.jpg',
    cover_image_alt_en = 'Three side views of early-style helmets',
    body_en = $english$
<p>Today’s motorcycle helmet combines a protective outer shell, an impact-absorbing liner and a retention system. Head protection existed long before the motorcycle. Its history helps explain why modern helmets put so much emphasis on coverage, fit and testing.</p>
<h2>From early head protection to motorcycling</h2>
<p>Early protective headgear used materials available at the time, from leather and bronze to other metals. Helmets developed for warfare protected the head against the threats of each period. Over time, protective headgear became specialised for particular jobs, with designs for industrial work, sport and road travel.</p>
<p>As motorcycles became more widespread in the twentieth century, headgear for riders developed its own purpose and design. A tough outer shell alone was insufficient. Designers incorporated energy-absorbing liners, reliable chin straps and more coverage. Visors and ventilation addressed the needs of people riding at speed in changing weather.</p>
<h2>How modern helmets have changed</h2>
<p>Manufacturers use materials such as thermoplastics and composite shells. The shell, inner liner and strap work together, so the shell material on its own does not determine how protective a helmet is. Modern certification tests evaluate complete helmets. Improved materials also allow manufacturers to consider weight and comfort alongside protection.</p>
<h2>Common helmet types</h2>
<ul><li>Half helmets cover a smaller part of the head and leave the face open.</li><li>Open-face helmets add coverage around the sides and back but have no fixed chin bar.</li><li>Full-face helmets enclose more of the head and include a fixed chin bar.</li><li>Modular helmets have a movable chin section. Off-road and dual-sport helmets use shapes suited to their intended riding conditions.</li></ul>
<h2>Choosing a helmet now</h2>
<p>Choose a helmet designed for your riding and certified for use where you live. Measure your head and try the helmet with the strap fastened. It should sit securely without painful pressure or excessive movement. Check that the label, shell, liner and fastener are intact. Avoid buying a used helmet of unknown history. Follow the manufacturer’s guidance after an impact and when deciding how long to keep using a helmet.</p>
$english$,
    seo_title_en = COALESCE(NULLIF(BTRIM(seo_title_en), ''), 'A Brief History of the Motorcycle Helmet'),
    seo_description_en = COALESCE(NULLIF(BTRIM(seo_description_en), ''), 'Follow the development of protective headgear and see how modern shells, impact liners, standards and fit shape motorcycle helmets today.'),
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'lich-su-mu-bao-hiem'
  AND publish_status = 'PUBLISHED'
  AND md5(body) = '3fc16b67940cc2811e23b48f9dc6e9da'
  AND NULLIF(BTRIM(title_en), '') IS NULL
  AND NULLIF(BTRIM(body_en), '') IS NULL;

UPDATE articles
SET title_en = 'Which Helmets Are Unsuitable for Motorcycling in Vietnam?',
    cover_image_url_en = '/media/wp-uploads/2026/06/cac-kieu-mu-khong-nen-dung-khi-di-xe-may.jpg',
    cover_image_alt_en = 'A pile of discarded helmets, including visibly damaged shells',
    body_en = $english$
<p>A hat shaped like a helmet may provide little or no motorcycle protection. The Vietnamese guide explains how to recognise unsuitable headgear and choose a correctly marked, well-fitting motorcycle helmet.</p>
<h2>What to look for in a motorcycle helmet</h2>
<p>Check for the applicable Vietnamese conformity marking, including the CR mark, and clear manufacturer and product labelling. A helmet should have a sound outer shell, an impact-absorbing layer and a chin strap with a working fastener. Try it on before buying. It should sit securely when the strap is fastened and should not turn freely on your head.</p>
<h2>Nine common examples to avoid</h2>
<ol><li>Helmets with no conformity mark or product information.</li><li>Thin novelty helmets with an inadequate shell.</li><li>Helmets missing their impact liner, chin strap or fastener.</li><li>Counterfeit helmets sold under another brand’s name.</li><li>Homemade or modified helmets with unsafe attachments.</li><li>Bicycle or industrial helmets used in place of motorcycle helmets.</li><li>Toy helmets marketed for children without motorcycle protection.</li><li>Promotional helmets with no traceable source or markings.</li><li>Helmets with a cracked shell, a damaged strap or a history of a hard impact.</li></ol>
<h2>Road use and choosing a replacement</h2>
<p>Use an appropriate motorcycle helmet with the strap fastened correctly when riding or travelling as a passenger. A cap, a novelty shape or a label alone does not establish that a helmet is suitable. For the rules and penalties, consult the official text of <a href="https://vanban.chinhphu.vn/?classid=1&amp;docid=212167&amp;pageid=27160">Vietnam’s Decree 168/2024/NĐ-CP</a>. If a helmet has been damaged or impacted, follow the manufacturer’s replacement guidance even if damage is difficult to see.</p>
$english$,
    seo_title_en = COALESCE(NULLIF(BTRIM(seo_title_en), ''), 'Which Helmets Are Unsuitable for Motorcycling in Vietnam?'),
    seo_description_en = COALESCE(NULLIF(BTRIM(seo_description_en), ''), 'Learn how to spot non-compliant, counterfeit and damaged helmets, and what to check before choosing a motorcycle helmet in Vietnam.'),
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'cac-loai-mu-bao-hiem-bi-cam'
  AND publish_status = 'PUBLISHED'
  AND md5(body) = 'a5496c6bf8875ccbdc4c7ab26c5f29bf'
  AND NULLIF(BTRIM(title_en), '') IS NULL
  AND NULLIF(BTRIM(body_en), '') IS NULL;

UPDATE articles
SET title_en = 'AGV Motorcycle Helmets: Brand, Fit and Authenticity',
    cover_image_url_en = '/media/wp-uploads/2020/06/agv_pista_gpr_carbon_rossi_soleluna2016_helmet_zoom.jpg',
    cover_image_alt_en = 'Side view of an AGV full-face helmet with Rossi graphics',
    body_en = $english$
<p>AGV is a motorcycle helmet brand with a racing heritage. Its road helmets vary by model and intended use. Compare what each helmet offers before choosing by graphics or colour alone.</p>
<h2>Design and protective features</h2>
<p>Many AGV full-face models cover the head and chin. Check the shell specification, impact liner, ventilation, visor and fastening system for the exact model. Select the certification and features you need for your riding, and make sure the helmet fits when you fasten it.</p>
<h2>Checking authenticity</h2>
<p>Compare the model name and markings with the manufacturer’s information. Check the finish, labels, packaging and paperwork, and choose a retailer that can describe the product’s source. Keep the receipt and follow the manufacturer’s care instructions for the visor and padding.</p>
$english$,
    seo_title_en = COALESCE(NULLIF(BTRIM(seo_title_en), ''), 'AGV Motorcycle Helmets: Brand, Fit and Authenticity'),
    seo_description_en = COALESCE(NULLIF(BTRIM(seo_description_en), ''), 'Learn what to check when choosing a genuine AGV motorcycle helmet, from model and fit to labels and buying records.'),
    slug_en = COALESCE(NULLIF(BTRIM(slug_en), ''), 'genuine-agv-motorcycle-helmets'),
    updated_at = CURRENT_TIMESTAMP
WHERE slug = 'tieu-die%cc%89m-mu%cc%83-ba%cc%89o-hie%cc%89m-agv-chinh-ha%cc%83ng'
  AND publish_status = 'PUBLISHED'
  AND md5(body) = '915fa65b630569750c933311dc8ca816'
  AND NULLIF(BTRIM(title_en), '') IS NULL
  AND NULLIF(BTRIM(body_en), '') IS NULL;


-- Chữ hiển thị cho video EN, đối chiếu theo ID và tiêu đề nguồn.
UPDATE home_videos AS video
SET title_en = copy.new_title, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
    ('hv_yt_K7qe6LL5i58', 'GIÁ ĐỠ BÌNH NƯỚC KEWIG', 'Kewig Bottle Holder'),
    ('hv-wp-4703eaa7', 'forma low', 'Forma Low Motorcycle Boots'),
    ('hv-wp-5e3db53b', 'oneal', 'O’Neal Motorcycle Gear'),
    ('hv-wp-9c730ffd', 'fog city', 'Fog City Anti-Fog Insert'),
    ('hv-wp-a13cf3c3', 'ray man', 'Ray Man Motorcycle Gear'),
    ('hv-wp-a4a5b1b6', 's9x', 'SCS S9X Helmet Bluetooth Headset'),
    ('hv-wp-c0ea64c4', 'ff900', 'LS2 FF900 Motorcycle Helmet'),
    ('hv_yt_06WxMtunVBI', 'FULLFACE HJC XPEED NEX 70', 'Full-Face Helmets: HJC, Xpeed and Nex 70'),
    ('hv_yt_221ReSR578U', 'Bảo quản áo mưa đúng cách', 'How to Take Care of a Motorcycle Rain Suit'),
    ('hv_yt_2chY6AmOdDE', 'Unboxing nón fullface HJC Rpha 60', 'Unboxing the HJC RPHA 60 Full-Face Helmet'),
    ('hv_yt_4jBF3sTyvaE', 'Nón lật hàm lật được cái hàm', 'How a Flip-Up Helmet Chin Bar Works'),
    ('hv_yt_OD1zJ73GMFQ', 'Một miếng vải tốn 1 500 đô tại nhà máy Givi', 'A $1,500 Piece of Fabric at the GIVI Factory'),
    ('hv_yt__G-flWXjgKQ', 'Anh khách chất chốt nón chất', 'A Customer Chooses a New Helmet'),
    ('hv_yt_bW4rd0LlyMI', 'FULLFACE DRIFT EVO II', 'Caberg Drift Evo II Full-Face Helmet'),
    ('hv_yt_cLuiZ1sGjGk', 'Gắn giá đỡ điện thoại cho xe sport như thế nào', 'How to Mount a Phone on a Sport Motorcycle'),
    ('hv_yt_dMPR6whzLjA', 'Trải nghiệm về áo Taichi rsj355 cho nữ', 'Trying the Women’s RS Taichi RSJ355 Jacket'),
    ('hv-wp-04048020', 'nic', 'NIC Motorcycle Helmet'),
    ('hv_yt_SvFmqF6wsu0', 'Góc lái hơi đơn điệu, muốn gắn thêm phụ kiện mà chưa biết bắt đầu từ đâu?', 'Where to Start With Cockpit Accessories'),
    ('hv_yt_gKrkbrNYpPI', 'cùng tầm giá nhưng điểm nổi bật là gì', 'What Stands Out at the Same Price?'),
    ('hv-wp-cda6d77f', 'smk', 'SMK Motorcycle Helmet'),
    ('hv_yt_1cAaHeI7yDI', 'FULLFACE ILM MF 510A', 'ILM MF510A Full-Face Helmet'),
    ('hv_yt_3FUSPQIne2A', 'FULLFACE ILM MF510', 'ILM MF510 Full-Face Helmet'),
    ('hv_yt_JoebncbUrf4', 'FULLFACE NIC 01F', 'NIC 01F Full-Face Helmet'),
    ('hv_yt_KKt7s68nZKM', 'CABERG CÓ THỰC LÀ NÓN FULLFACE PHÙ HỢP CHO HÀNH TRÌNH DÀI  Một chiếc nón fullface carbon mà nhiều an', 'Is a Caberg Full-Face Helmet Suited to Long Rides?'),
    ('hv_yt_OOETnRtpdG0', 'ĐÔI GĂNG TAY CHO NGƯỜI BIẾT MUỐN GÌ', 'Choosing a Pair of Motorcycle Gloves'),
    ('hv_yt_RNyVn9kPrms', 'GẮN ĐỒ CHO KHÁCH NHƯNG ĐẦY DRAMMA', 'Fitting Motorcycle Accessories for a Customer'),
    ('hv_yt_RxjmU9MUB9I', 'TEST CHỐNG NƯỚC', 'Waterproofing Test'),
    ('hv_yt__j-DDC85Z_Q', 'TAI NGHE BỘ ĐÀM RESO, CÓ KẾT NỐI ĐƯỢC VỚI SCS ?', 'Can a Reso Radio Connect to an SCS Headset?'),
    ('hv_yt_aC6NJKVNJHE', 'ANH KHÁCH CHẤT LƯỢNG', 'A Customer Visit at BigBike'),
    ('hv_yt_jD3z2yszLFQ', 'CAM S CÓ GẮN ĐƯỢC CHO HONDA CB650R ĐƯỢC KHÔNG', 'Can the SCS Cam-S Fit a Honda CB650R?'),
    ('hv_yt_kUr2N7CX4Ak', 'THANH LÝ NÓN FULLFAE P.2', 'Full-Face Helmet Clearance, Part 2'),
    ('hv_yt_pqF95zo3MqA', 'NÓN 34 EGO E33', 'EGO E33 Open-Face Helmet'),
    ('hv_yt_vvA4FU9HVgc', 'GĂNG TAY ĐỘC LẠ', 'An Unusual Pair of Motorcycle Gloves'),
    ('hv-wp-d8833058', 'smk retro', 'SMK Retro Helmet'),
    ('hv-wp-fa4cc07c', '354', 'Motorcycle Gear Video 354')
) AS copy(id, old_title, new_title)
WHERE video.id = copy.id
  AND video.is_active
  AND video.title = copy.old_title
  AND NULLIF(BTRIM(video.title_en), '') IS NULL;
