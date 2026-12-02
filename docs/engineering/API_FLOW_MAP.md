# API Flow Map

SEO_RULE_015–017. Danh sách sản phẩm, danh mục và thương hiệu xuất liên kết phân trang chuẩn theo URL đang xem. Sitemap HTML và XML dựng từ cùng các danh sách công khai theo ngôn ngữ. Trang chủ và Tin tức EN yêu cầu `translatedOnly=true` cả ở lần dựng trang và lần phân trang phía trình duyệt.

## Client To API To Service

| Client surface | Endpoint(s) | Backend entrypoint | Core side effects / data | Status |
|---|---|---|---|---|
| Admin topbar quick search | `GlobalSearch` → `GET /api/v1/admin/quick-search?q=...`; selecting a row opens the existing detail route, and “Xem tất cả” opens the corresponding list with `?search=...` | `AdminQuickSearchController` → `AdminQuickSearchService` → order/customer/catalog/content/admin-user read repositories | Read-only, permission-scoped groups; accent-insensitive staff search, exact/prefix/contains ranking, five preview rows plus exact group totals, compact matching variant metadata, isolated group errors. Nhóm bài viết chỉ tra tiêu đề VI/EN, không tra thân bài, slug, mô tả SEO, tóm tắt hay tên tác giả | `OWNER_CONFIRMED_2026-09-20` |
| Web search | Kết quả tìm kiếm: trang `/tim-kiem` gọi cùng lúc `GET /api/v1/products?q=...&sort=relevance` và `GET /api/v1/articles?q=...`; gợi ý gõ nhanh (dropdown header) gọi `GET /api/v1/search-suggest` qua route `/app/api/search-suggest`. Hai bề mặt vẫn dùng quy tắc sản phẩm về phạm vi, ranh giới từ, độ bao phủ và thứ tự; riêng bài viết chỉ so khớp tiêu đề VI/EN theo ranh giới từ và từ cuối đang gõ, không tra thân bài, slug, mô tả SEO, tóm tắt hay tác giả. (`GET /api/v1/search` đã gỡ 2026-07-15, AUD-066 — không client nào dùng.) | `PublicSearchController`, `PublicProductController`, `ContentController` | Search result payload from global search service and public catalog/content reads | `OWNER_CONFIRMED_2026-09-20` |
| Web header category menu | `GET /api/v1/menus/primary?lang=vi|en` | `PublicMenuController` → `AdminMenuService` | Mục danh mục cấp 1 lấy `iconUrl` từ `category.image` và storefront tô theo màu chữ trong khung 24×24px; cấp 2/cấp 3 hoặc danh mục thiếu ảnh không có icon nhưng vẫn giữ mục menu. Cập nhật danh mục làm mới cache `menus`; không còn fallback theo đường dẫn WordPress cũ. | `OWNER_CONFIRMED_2026-08-29` |
| Web catalog price filter | Catalog archive pages fetch `GET /api/v1/catalog/facets` without the active price bounds, render the returned dynamic `priceRange` histogram, and fetch `GET /api/v1/products` with exact `min_price`/`max_price` after a slider commit or an explicit `Apply`/`Áp dụng` action. Leaving one numeric box never applies by itself. Mobile edits remain a draft until the sheet's single `View N products` action. The range honors category/search/brand/color/gender/size context and keeps true endpoints stable while the customer drags; the web derives a round, density-aware display scale from the existing histogram and treats its final capped tick as open-ended. Each commit snaps only the handle the customer moved and carries the other committed bound unchanged into the result and URL. | `CatalogController` -> `CatalogReadService` -> `CatalogReadSupport` / catalog repositories | Effective sale price (valid sale below retail, otherwise retail), at most 24 density buckets, dual-handle keyboard/touch slider, exact integer input, bilingual full-number labels, and URL-safe clamp/swap only | `OWNER_CONFIRMED_2026-08-14_REFINED_2026-08-15` |
| Web catalog size filters | Catalog archive pages fetch `GET /api/v1/catalog/facets` with the current category/search/brand/non-size filters, then fetch `GET /api/v1/products` with repeated `kich-co` values. Legacy unqualified values remain accepted. | `CatalogController` -> `CatalogReadService` -> configured size-scale catalog | Four ordered size groups without subgroups and OR-matched product list; size counts exclude the active size dimension but honor the remaining page context | `OWNER_CONFIRMED_2026-08-14` |
| Web catalog filter workspace | The category/all/search/brand pages server-render the exact URL context, then use repeated `pwb-brand`/`filter_color`/`filter_finish`/`kich-co`, scalar gender/price and `in_stock` for later client updates. Desktop debounces one product+facet pair; while the mobile full-screen sheet is open only facets refresh until the customer applies. | `CatalogController` -> `CatalogReadService` -> visual-facet configuration + catalog/order repositories | OR inside a facet, AND across facets; canonical colors and finishes; descendant-aware category counts; exact `resultCount`; real best-selling order; no unfiltered-to-filtered content flash | `OWNER_CONFIRMED_2026-08-15` |
| Admin size-scale manager | Product editor opens the manager, reads `GET /api/v1/admin/size-scale-groups` and `GET /api/v1/admin/size-scales`, then creates/updates one scale with `POST/PATCH /api/v1/admin/size-scales` using `{ name, groupId, values[] }`. | `AdminSizeScaleController` -> `AdminSizeScaleService` -> size-scale repositories | Server derives technical metadata, validates duplicates and usage conflicts, and preserves product-to-scale links | `OWNER_CONFIRMED_2026-08-14` |
| Admin size filter-group manager | Same manager, second tab. Reads `GET /api/v1/admin/size-scale-groups?includeInactive=true`, then `POST/PATCH/DELETE /api/v1/admin/size-scale-groups` for add / rename / enable-disable / delete. | `AdminSizeScaleController` -> `AdminSizeScaleService` -> size-scale + group repositories -> `WebRevalidationService` | Server derives the immutable group key and sort order; delete blocked with `409` while scales reference the group; deactivating keeps all rows but drops the group from the public size facet; storefront cache revalidated on every write | `OWNER_CONFIRMED_2026-09-04` |
| Tin tức list page (`/tin-tuc`, `/en/tin-tuc`) | Web dựng danh sách ngay từ `GET /api/v1/articles` theo số trang, kích thước trang, tìm kiếm và ngôn ngữ trong URL. Bản EN gửi `translatedOnly=true`. | `ContentController` -> `ContentReadService` | Giữ tham số tìm kiếm khi đổi trang. Đoạn giới thiệu trên thẻ lấy từ đầu thân bài. | `ARTICLE_RULE_010`, `ARTICLE_RULE_011`, `SEO_RULE_017` |
| Article detail recommendations | `GET /api/v1/articles/{slug}/recommendations?lang=` | `ContentController` -> article recommendation reader -> article repository | Tối đa 5 bài được nhân viên chọn tay, mới hơn trước; nếu không có bài hợp lệ thì dùng bài mới nhất. Khối cuối có tối đa 4 bài mới nhất; bài đang đọc và mọi bài trùng giữa hai khối đều bị loại. Bản EN chỉ lấy bài đủ tiêu đề và nội dung tiếng Anh. | `ARTICLE_RULE_004`, `SEO_RULE_017` |
| SEO song ngữ trang chi tiết | `GET /api/v1/{products,categories,brands,articles}/{slug}?lang=vi\|en` | Web metadata → API chi tiết tương ứng → `SeoIndexPolicy` | Khi trang hiện tại được hiển thị, web đọc thêm bản còn lại. Chỉ phát `hreflang` nếu cả hai bản đủ điều kiện. Bộ lọc giá và trang có `noindex` bỏ qua lần đọc thêm. | `SEO_RULE_001`, `SEO_RULE_002`, `SEO_RULE_010` |
| Địa chỉ VN (storefront) | không gọi API — dùng dữ liệu tích hợp sẵn `VN_PROVINCES` (`vn-address-data.ts`, hai cấp tỉnh/thành → phường/xã). Backend API `GET /api/v1/address/provinces[...]` đã gỡ 2026-07-15 (AUD-056, owner decision #8 — không có caller). | — | Không có side effect | `REMOVED` |
| Cart UI | `/api/v1/cart`, `/api/v1/cart/items` | `CartController` -> `CartService` | Session/customer cart, item snapshots | `CONFIRMED_FROM_CODE` |
| Checkout UI | `POST /api/v1/checkout` | `CheckoutController` -> `CheckoutService` | Order/payment/shipping snapshots, per-variant `isAvailable` gate (no quantity decrement, V261), notifications, WS event | `CONFIRMED_FROM_CODE` |
| Customer address UI | `/api/v1/customer/addresses` | `CustomerAddressController` -> `CustomerAddressService` | Own-address CRUD | `CONFIRMED_FROM_CODE` |
| Customer orders UI | `/api/v1/customer/orders` | `CustomerOrderController` -> `OrderReadService` | Own order list/detail | `CONFIRMED_FROM_CODE` |
| Storefront Trợ lý BigBike | session/history/delete/messages/stream/images; cart thường | Visitor/account ownership -> clarity/count policy -> verified tools/guard; REST ghi; cart revalidate | Nhớ trong phiên trình duyệt (`CHAT_RULE_049`, owner decision 2026-09-05), retention 90 ngày; clarification không tính trần; 40 lượt mở hội thoại nối tiếp. Mỗi lượt AI dùng Gemini 3.7 Flash, lỗi chỉ thử lại chính model rồi mở các kênh liên hệ trực tiếp. | `OWNER_CONFIRMED_2026-08-30` |
| Storefront authentication screens (`/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/xac-nhan-email`) | Login/registration retain `POST /api/v1/customer/auth/login` (+ `remember`), `POST /register` (+ required privacy agreement), `GET /oauth/{provider}/authorize` + `/callback`; reset and verification retain their existing auth calls. The guest exit is client-only and makes no API call. | `CustomerAuthController` / `CustomerOAuthController` -> `CustomerAuthService` / `CustomerOAuthService` | Session cookies issued; `remember` drives refresh-cookie lifetime; newly created password/OAuth customers receive one server-recorded Privacy Policy agreement; existing social customers keep normal sign-in. A guest exit accepts only an internal safe public `tiep`; account, authentication, missing or unsafe/external destinations resolve to localized home. | `OWNER_CONFIRMED_2026-08-30` |
| Product review panel | `GET /api/products/{productId}/reviews` qua BFF chỉ-đọc; `POST /api/v1/products/{productId}/reviews` và `/reviews/photos` gọi thẳng API public từ trình duyệt với `credentials: include` | `PublicReviewController` -> `PublicReviewService` | Gửi trực tiếp giữ đúng `bb_session` của host API để backend tự lấy danh tính khách đã đăng nhập, đồng thời giữ IP thật cho hai hạn mức gửi đánh giá/tải ảnh; review mới ở `PENDING`, ảnh upload được claim nguyên tử khi submit và upload bỏ dở được dọn sau 24 giờ (`REVIEW_RULE_007`, `REVIEW_RULE_009`–`REVIEW_RULE_011`) | `CONFIRMED_BACKEND_ENFORCED` |
| Post-purchase review invitation | Checkout gửi thêm `locale=vi|en`; email dùng link fragment tới đúng PDP; form gửi `inviteToken` ẩn trong `POST /api/v1/products/{productId}/reviews`; trang từ chối gọi `POST /api/v1/review-invitations/unsubscribe`; không có mặt quản trị | `ReviewInvitationScheduler` / `ReviewInvitationService` / public invitation controller; `PublicReviewService` | Scheduler tự mở cutoff ở callback đầu tiên sau deploy; delay cố định 7 ngày, queue 04:30, một lần thử/10 phút 09:00–20:50, quota ngày nguyên tử 20, một thư/đơn, mã chỉ lưu bản băm, review vẫn `PENDING`, opt-out vĩnh viễn (`REVIEW_RULE_014`–`016`) | `OWNER_CONFIRMED_2026-09-01` |
| Admin Brand logo | Brand form dùng `GET /api/v1/admin/brands/{id}`/`GET /api/v1/admin/brands`, chọn media qua `/api/v1/admin/media` và `/api/v1/admin/media/{id}/download`, hoặc nhập URL qua `POST /api/v1/admin/brands/logo/import-url`; sau khi admin xác nhận vùng cắt thì `POST/PATCH /api/v1/admin/brands` gửi URL nội bộ + `logo.mediaId` | `AdminCatalogController` / `AdminMediaController` -> `BrandLogoValidationService` + `BrandMutationService` / `AdminMediaService` | Non-square source mở crop 1:1 phía admin; server xác minh JPEG/PNG/WebP, tối thiểu 400×400 và tỉ lệ ±1% trên object MinIO cuối, không áp trần dung lượng riêng của logo. Transparency chỉ là cảnh báo; URL ngoài không được lưu trực tiếp; nguồn URL bị giới hạn 10 MB và vẫn qua SSRF/redirect checks. Logo legacy vẫn đọc/sửa các field khác, quality chỉ cảnh báo | `OWNER_CONFIRMED_2026-08-29` |
| Admin media UI | `/api/v1/admin/media`, `/api/v1/admin/media/{id}/download` | `AdminMediaController` -> `AdminMediaService` | Tải lên và quản lý metadata trong MinIO; tải riêng object gốc bằng stream xác thực; không có đường thay file. Sau upload, thư viện làm mới mỗi nhóm dữ liệu một lượt; picker giữ metadata file vừa tải để chọn ngay và làm mới danh sách một lượt, giữ bộ lọc thư mục/thẻ, xóa từ khóa tìm cũ và về trang 1. | `CONFIRMED_FROM_CODE` |
| Admin dashboard out-of-stock alert | `GET /api/v1/admin/inventory/summary` | `AdminInventoryController` -> `AdminInventoryService` | Standalone admin inventory screen removed 2026-06-23; only the summary endpoint is still called (by the Dashboard "Hết hàng" alert). Còn/Hết toggled per-variant in the product editor (`products.update`). The orphan `grouped` / `movements` / `PATCH .../availability` / `export.csv` endpoints were deleted 2026-07-15 (AUD-056, owner decision #8). Serial tracking removed V259, quantity model removed V261 | `CONFIRMED_FROM_CODE` |
| Admin product editor live preview | `POST /api/v1/admin/products/preview` | `AdminCatalogController` -> `AdminCatalogMutationService.previewProduct` -> `JpaCatalogReadRepository.mapPreviewProduct` | Dry-run render of the unsaved upsert payload to the public `Product` shape; **no persistence** (`@Transactional(readOnly=true)`); admin embeds the bigbike-web `/preview/product` iframe and postMessages the result | `CONFIRMED_FROM_CODE` |
| Admin AI content brief | Category editor reads the existing category detail/tree plus `GET /api/v1/catalog/facets?category={slug}&lang={lang}`; product editor reads `GET /api/v1/admin/products/{id}` when the preview opens and again at copy time | Existing catalog read services; no new mutation endpoint | The preview performs one read and caches the localized HTML brief for the open panel; copying always refreshes the profile first. Both paths are clipboard/read-only, make no AI call, and write no database data | `OWNER_CONFIRMED_FROM_OWNER_DECISION_2026-08-18` |
| Admin product list CSV export | `ProductListScreen` → export Dialog → `GET /api/v1/admin/products/export.csv` | `ProductListScreen` / `adminApi.exportFullProductCatalogCsv` -> `AdminProductExportController` -> filtered keyset export service | Operator chooses `FILTERED`, `SELECTED`, or explicit `ALL`, status expansion and a column preset; CSV is streamed with UTF-8 BOM and every export records effective scope, filters, columns and row count | `CONFIRMED_FROM_OWNER_DECISION` (2026-08-09) |
| Admin Orders list + CSV | `GET /api/v1/admin/orders`; `GET /api/v1/admin/reports/orders/export` | `AdminOrderController` / `AdminReportController` -> shared order/history filter specification | List and CSV share `q`/`status`/`from`/`to`/`orderScope`/`attention`; calendar dates use `Asia/Ho_Chi_Minh`. UI defaults Operational, API defaults All; historical rows remain searchable/read-only and CSV is uncapped with explicit scope columns (`ORDER_RULE_011`–`015`). | `OWNER_CONFIRMED_2026-08-31` |
| Admin Customers list/detail + CSV | `GET /api/v1/admin/customers`, `/summary`, `/{customerId}`; `PATCH /{customerId}`, `PATCH /{customerId}/status`, `DELETE /{customerId}/avatar`; `GET /api/v1/admin/reports/customers/export` | `AdminCustomerController` / `AdminReportController` -> `AdminCustomerService` / `AdminCustomerCsvExportService` | List and CSV share `q`/`status`/`synthetic`/`emailVerified`; CSV returns every match without a row cap. Purchase KPIs exclude cancelled orders; registered-account KPIs exclude synthetic rows. Admin profile edits are limited to display name/phone, synthetic status is locked, and a real avatar removal writes an audit event (`CUSTOMER_RULE_004`–`CUSTOMER_RULE_009`). | `CONFIRMED_BACKEND_ENFORCED` |
| Admin live order feed | WebSocket `/ws` + topic `/topic/admin/orders` | `WebSocketConfig` + `AdminOrderWsService` | Admin push notifications after commit | `CONFIRMED_FROM_CODE` |
| Admin notification catch-up and unread badge | `GET /api/v1/admin/notifications` on load plus WebSocket `/topic/admin/orders` or `/topic/admin/inventory`; `POST /api/v1/admin/notifications/mark-all-read` when the bell opens | `AdminNotificationController` -> `AdminNotificationService` -> per-admin read marker repository | Permission-scoped recent backlog (≤50), exact server `unreadCount`, per-admin read state; order rows need `orders.read`, daily stock digest rows need `inventory.read`; six-month retention remains shared | `OWNER_CONFIRMED_2026-08-31` |
| Daily overdue-order digest | Stored private `order_overdue_days` (owner-fixed effective value `2`; no Settings editor) → 04:20 Vietnam scheduler → active operational PENDING query → one run/date + one reminder/order ledgers → one `ORDER_OVERDUE_DIGEST` notification | `OrderOverdueReminderScheduler` -> `OrderOverdueReminderService` -> order/history/notification repositories | No active history batch, invalid stored setting or empty result is silent; one digest/day, each order once, no PII/list payload, click opens the exact overdue operational filter | `OWNER_CONFIRMED_2026-09-01` |
| Daily out-of-stock digest | Existing private settings keys → minute scheduler at configured Vietnam time → published/non-discontinued product snapshot → one daily run ledger → `admin_notifications` + `/topic/admin/inventory` refresh event + existing internal mail path | `InventoryOutOfStockDigestScheduler` -> digest/coordinator/email services | Silent on empty/disabled; a notified day carries two complete bilingual sections and direct product edit links; SMTP is claimed at most once per date and does not fan out | `OWNER_CONFIRMED_2026-08-31` |
| Admin vận hành Trợ lý BigBike | conversations/detail/stats/images; Settings giữ quota/cách nói tự nhiên/nhớ gần nhất | `AdminChatController` -> chat/settings services | Transcript, ảnh và thống kê đọc bằng `chat.read`; không có hàng chờ, live reply hoặc chat realtime. Không có model/evaluation/cost/lead/feedback/attribution/report phụ. | `OWNER_CONFIRMED_2026-08-30` |
| Video YouTube trang chủ tự động | `youtube_url` được đọc/ghi ngay trên màn Video trang chủ qua Settings API hiện có; storefront đọc `GET /api/v1/home-videos?lang=vi|en` | `HomeVideoSyncScheduler` → `YouTubeHomeVideoClient` → `YouTubeHomeVideoSyncService` → `HomeVideoJpaRepository` | 04:10 giờ Việt Nam: đọc đúng feed kênh, chống trùng toàn kho, thêm mới lên đầu, rút video đã xoá/ẩn, public tối đa 10; lỗi ngoài là no-op và chỉ sau commit mới revalidate `home-videos` | `OWNER_CONFIRMED_2026-08-31` |

## Flow Highlights

### Admin session renewal and unsaved product forms

`bootstrap / protected request 401 -> same-tab shared promise -> exclusive origin Web Lock -> current httpOnly refresh cookie -> store new access token in memory -> replay once / load canonical profile`

Login/logout take the same lock. Different tabs renew sequentially, using the rotated
cookie, without exchanging tokens. A late 401 for an older access token uses the
already renewed token. Only confirmed authentication rejection or the existing
server access-change signal broadcasts forced reauthentication; network/5xx/429 and
unsupported coordination preserve the mounted editor. Bootstrap offers retry for
temporary failures. See `API_CONTRACT.md` §Admin auth endpoints.

Before a confirmed session end clears the query cache or unmounts the editor, Admin
emits a local session-ending event. The product editor flushes its current dirty form
through its existing local autosave, also on `pagehide`, instead of relying solely on
the ten-second debounce. After sign-in, the existing explicit draft-recovery prompt
is used; nothing is submitted automatically. Existing limits remain: one-hour TTL,
best-effort browser storage (quota/private mode can fail), JSON form data only,
shared product keys across tabs/accounts, and recovery is skipped when the server
record is newer. This is not universal draft protection: other editors, passwords,
upload bytes and browser/process crashes are not covered by this product form hook.
No new storage of credentials, customer or order forms is introduced.

### Google Merchant catalog sync

`admin publishes/edits the existing product -> public catalog APIs -> GMC scheduled GET /google-merchant.xml -> complete uncached XML -> Google processing -> customer opens /product/{slug}/?variant={id}`

The web feed reads every public catalog page and current product detail, then emits one real SKU per offer. It makes no Google API write and stores no Google credentials. Failed/incomplete reads return 503. A single exact variant query selects the matching price, stock and options in server HTML and Product JSON-LD; the canonical URL remains the parent product URL. Account registration and successful Google fetch must be verified separately using `GMC_SETUP.md`. Rules: `GMC_RULE_001`–`005`.

### Catalog size scale

`admin product editor -> GET /admin/size-scales -> select sizeScaleId -> product upsert validation -> product.size_scale_id + existing variant options -> public facets/list filter`

Scale and value labels/order/namespace are data-driven. The manager only edits
the scale name, its group and the ordered comma-separated values; technical
metadata is derived on the server. Adding a scale or value does not require
frontend/backend classification code; a product must be explicitly assigned
before its size options can be saved.

Once a product carries a scale, the variant size picker lists only that scale's
values, matched with the same normalization the save-time guard uses, plus any
already-stored value that falls outside the scale so legacy rows never lose a
selection. Filter groups follow the same data-driven rule: they are runtime rows
managed from the manager's second tab, keyed by a server-derived immutable key
that becomes each scale's public filter namespace.

Status: `OWNER_CONFIRMED_2026-08-14`

### Admin variant attribute dictionary

`admin product editor -> GET /admin/attributes -> GET /admin/attributes/{id}/values -> select attribute value -> product upsert with attributeValueId`

Every variant attribute uses the same dictionary flow. The editor can create a
new value in place and immediately select it; it never falls back to free-text
values. The backend remains authoritative for the attribute/value relationship,
and rejects an empty, unknown or mismatched dictionary id at the exact option
field. Used values cannot be renamed or deleted, so public variant labels and
filters remain stable.

Status: `OWNER_CONFIRMED_2026-08-24`

### Catalog filters

`request URL -> server page parses exact context -> products + facets fetched for the same key -> desktop chips/sidebar or mobile draft sheet -> 250 ms coalescing -> native history update -> refreshed products/facets`

Color/finish aliases are resolved through configuration data. Direct legacy
color URLs remain valid and are normalized to base-color keys. Base canonical
and nofollow behavior do not change; filtered URLs are never added to sitemap
or opened for indexing.

Status: `OWNER_CONFIRMED_2026-08-20`

### Legacy URL and history catalog

`old URL -> bigbike-web/proxy.ts -> active redirect snapshot (fallback: single lookup) ->
301/410 or locale route -> exact lookup in admin-managed legacy_discontinued_products (or a
PUBLISHED product with discontinued=true) -> bilingual history page + 4–8 ranked active
suggestions (same brand, then same product kind, then same/parent category or popularity
fallback)`

The redirect table remains the source of truth for 301/410 rules. History entries are
persisted and operated in Admin, never a static `/sp/` source registry. A legacy-only entry
renders the history layout; a matching `PUBLISHED + discontinued=true` product keeps its
existing PDP content and replaces only the purchase area with a discontinued status panel.
The 4–8 suggestion ranking, no-image single-column layout, breadcrumb/brand links, trust
strip, Zalo contact and bottom safety note are owner display decisions from 2026-08-18;
the owner removed the discontinued-page inline search on 2026-08-20. These display
decisions do not change API shape, URL, catalog exclusion or redirect behavior.

Status: `OWNER_CONFIRMED_2026-08-15`

### Cart review — mobile quick view and full page (2026-09-07)

- Mobile navigation opens the existing cart sheet for a quick review; “Xem giỏ hàng” opens the full cart page. Both read and update the same cart query. The primary action is “Tiếp tục đặt hàng” / “Continue to checkout”, navigating to the existing checkout form without creating an order.
- Keep product name, selected variant, quantity and line total visible in the quick view; omit the secondary SKU. The item list scrolls independently while the total, fixed shipping fee (`SHIP_RULE_001`) and primary action remain visible. Keep the full page for reviewing longer carts.
- Updating/removing a line locks further cart mutations and checkout across both views until the response settles. Use server-confirmed quantities/totals; restore the confirmed quantity when an edit fails. Keep existing items visible on an update/refetch failure, show a readable error and offer a retry. Never expose raw network/server messages. Cart reads/edits attempt the request even when the browser reports offline, so a failed request produces a recoverable error instead of silently queuing an edit to run later.
- The sheet has a visible close button and backdrop dismissal, restores focus to its mobile trigger, and closes when navigating away or switching to desktop. Do not show a decorative drag handle without a working drag gesture.
- Loading/empty/error/unavailable states use the same availability rules as the full cart. Both views show the shipping amount and total returned by the same cart request.

### Checkout

`cart client -> CheckoutService -> order/address/payment tables -> email + /topic/admin/orders`. Checkout charges the same fixed 30,000 VND shown in the cart (`SHIP_RULE_001`) (per-variant `isAvailable` gate; no stock movements written — V261)

The confirmation page reads the order's saved `shippingAmount` from the guest order lookup and displays it in both locales.

Status: `CONFIRMED_FROM_CODE`

### Storefront measurement and cancellation revenue correction

`storefront action -> shared analytics helper -> one GA4 install + one direct Meta Pixel (+ optional Clarity action)`

`customer/admin cancellation -> order transaction -> ga4_event_outbox -> scheduled Measurement Protocol dispatcher -> GA4 refund`

- Browser actions never call GA4/Meta/Clarity directly. The shared runtime de-duplicates scroll,
  section, purchase and authenticated-social-flow events and attaches only public product context.
- A settled header suggestion result and a successfully loaded direct search-result page each emit
  one standard `search` event through the helper. `search_surface` keeps the two observations
  separate; the header counts returned product suggestions and the page counts all matching
  products. Private-looking search terms are replaced with `[redacted]` before dispatch.
- Checkout records standard `add_payment_info` only when the customer confirms COD. There is no
  bank-transfer branch.
- Meta receives only `ViewContent`, successful `AddToCart`, `InitiateCheckout`, COD-confirmed
  `AddPaymentInfo`, once-only `Purchase`, sanitized `Search` and channel-only `Contact`. Its
  commerce ids use the same selling variant SKU as GA4/feed, values are numeric integer VND, and
  `Purchase` carries `eventID` `purchase_<orderNumber>` for a future CAPI de-duplication path.
  Meta owns automatic PageView history tracking; the storefront does not add a route-change PageView.
- Both cancellation callers enqueue eligible orders placed since the 2026-09-06 GA4 cutover inside
  the order transaction; the unique order/event key prevents repeated cancellation calls from
  creating another correction. Delivery commits `SENDING` before the network call and never
  automatically resends a failed or uncertain request.
- Clarity is optional and masks assistant/auth/account/checkout/order/review content.

Status: `OWNER_CONFIRMED_2026-09-12`; see `ANALYTICS_RULE_001`–`006` and
`INTEGRATION_GUIDE.md` §§ Google Analytics 4 / Meta Pixel / Microsoft Clarity.

### POS — REMOVED (owner decision 2026-06-23, online-only)

The admin POS flow was removed entirely. There is no `admin POS UI -> AdminPosController -> PosOrderService` path anymore; all sales flow through the storefront checkout (`Checkout UI` row above).

Status: `REMOVED`

### Customer login + remember-me

`login screen -> CustomerAuthController.login -> CustomerAuthService.login -> CustomerSessionService.createSession(remember)`

The `remember` flag chooses the refresh-cookie lifetime (1 day when false, 30 days when true) and is persisted on `customer_sessions.remember` so `refresh` preserves it on rotation.

Status: `CONFIRMED_FROM_CODE`

### Social login (OAuth2)

`login or registration screen -> /oauth/{provider}/authorize -> provider consent -> /oauth/{provider}/callback -> CustomerOAuthService.exchangeCode + linkOrCreate -> CustomerAuthService.createSessionForCustomer -> session cookies -> 302 to storefront`

`linkOrCreate` (CUSTOMER_RULE_010/011): reuse the account matching `(provider, subject)`; else link onto an existing **passwordless** account with a verified matching email (so Google/Facebook can still merge with each other); else create a new active customer only when the registration OAuth state carries `privacyConsent=true` and locale `vi|en`. Missing consent returns the localized registration route without creating a customer or session. A new customer and its `customer_privacy_consents` row commit together. Password accounts are still never adopted, even on a verified email match. Every successful OAuth pass still syncs `display_name`/`avatar_url` from the provider (`syncProfileFromProvider`).

Status: `OWNER_CONFIRMED_2026-08-27`

### Inventory receiving caveat

The `stock_receipts` schema was **dropped in V120** — no receiving flow was ever built. Since V261 inventory is a boolean availability toggle (no quantity, no stock-in); the `stock_movements` ledger is dormant.

Status: `REMOVED`

### Trợ lý BigBike

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


`CHAT_RULE_001` (owner decision 2026-09-07): FloatingChat ẩn launcher ở checkout, edit-account và edit-address, gồm cả URL Việt/Anh và dấu `/` cuối; khi điều hướng vào các trang này thì đóng panel, giữ nguyên hội thoại. `CheckoutClient -> nút Cần hỗ trợ?/Need help? (type=button) -> sự kiện mở chat phía trình duyệt -> FloatingChat hiện có`. Nút nằm cạnh xác nhận đặt hàng, bị khóa trong lúc gửi đơn; không submit form, không tải lại trang và không thay đổi API checkout/chat. Đóng panel trả focus về nút đã mở nó. Giỏ hàng và các trang xác nhận/tra cứu/lịch sử đơn tiếp tục dùng launcher nổi.

`widget + pageContext -> ownership/idempotency -> local safety + clarity/fast-path -> short transaction -> nếu cần AI: atomic reserve 1 slot daily -> Gemini 3.7 Flash -> verified tool calls/guard -> short transaction lưu final -> response/stream progress`

Một logical turn tối đa bốn provider calls trong 65 giây. Timeout/quá tải/`429`/`5xx`/network/payload không hợp lệ chỉ thử lại chính Gemini 3.7 Flash. Không có model fallback; thất bại cuối trả lời lịch sự và mở các kênh liên hệ trực tiếp Hotline/Zalo/Messenger. Retry không giữ quota lần hai; fast-path/clarification/an toàn không giữ quota.

`AI response -> direct contact card`. Khách không tạo handoff, hàng chờ hoặc tin nhắn nhân viên; bấm Hotline/Zalo/Messenger chỉ mở thẻ liên hệ và không gọi API. Trần 40 lượt mở hội thoại nối tiếp. REST history là nguồn đọc chuẩn; không còn luồng STOMP cho chat khách.

`mở khung chat -> tạo visitor token session-only -> history/reconnect trong cùng tab -> optional login merge current session -> own-history delete`. Định danh chỉ sinh khi khách mở khung chat, không sinh lúc tải trang, và mất khi đóng trình duyệt. Không fingerprint/IP, lead form, proactive, feedback hoặc proof gắn đơn.

`product card -> live variant revalidate -> cart thường -> checkout`. Chat không ghi nguồn đơn hay doanh thu; backend vẫn hậu kiểm giá/tồn/biến thể như mọi lần thêm giỏ.

`multipart upload -> ownership + AI service availability + 1/turn,3/thread,20/day -> MIME/decode/re-encode (JPEG/PNG/WebP, decoder dùng chung cho ảnh khách và ảnh catalog) -> private MinIO -> PENDING/ATTACHED -> Gemini 3.7 Flash phân loại intent -> verified catalog fingerprint matching -> wording “trông giống” -> **nếu khách có gõ câu hỏi: tiếp tục chính fast-path/AI của chat chữ, ghép thành một câu trả lời** -> response`. Mục đích ảnh do chính tấm ảnh quyết định; lời nhắn không tự chuyển hướng sang tra đơn hay từ chối đoán size (owner decision 2026-09-07). Ảnh tài liệu thanh toán được xử lý như tài liệu chung, không tạo thông báo và không gọi endpoint thanh toán; ảnh sản phẩm, ảnh đầu/người, hàng hỏng, ảnh ngoài phạm vi và ảnh bị chặn vẫn theo các nhánh hiện có. Hai chặng provider chia chung ngân sách thời gian của lượt (dưới 75s của SSE). Xóa history/retention xóa object trước metadata; không có nhánh chuyển ảnh cho nhân viên.

Status: `OWNER_CONFIRMED_2026-08-29`

## COD-only checkout — owner decision 2026-09-09

Checkout → revalidate cart → create COD order and payment snapshot → normal confirmation. No transfer step, public bank settings lookup or receipt endpoint. Historical order reads continue to expose the stored method and read-only payment details.


### Video ngắn trong chat — 08/09/2026

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


`FloatingChat -> chọn ảnh hoặc video -> POST /chat/videos -> nhận videoId -> POST /chat/messages hoặc /chat/stream với videoIds -> kiểm ownership/giới hạn -> xem toàn bộ video + nghe âm thanh -> trả lời câu gõ/câu nói bằng dữ liệu shop -> một tin trợ lý`. Các chặng cùng hạn 60 giây kể từ nhận xong tệp. Không lời hỏi: quay sản phẩm thì tìm mẫu cùng nhóm/trông giống; quay thao tác thì mô tả điều thấy và hỏi rõ mục đích. Quá giờ mời gửi ảnh. Web/admin đọc video bằng đường nội dung riêng tư, không qua kho media công khai; transcript giữ dấu hết hạn sau bảy ngày. Thông báo lỗi và công bố ở Chính sách bảo mật đủ Việt/Anh (`CHAT_RULE_062`–`065`).

### Image flow — 2026-09-08

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


Website giữ một requestId cho mỗi upload và một requestId cho tin nhắn; truyền imageIds có thứ tự. Image analysis → verified image evidence → catalog filter/text advisor/response guard → conversation context. Stats thêm quota ảnh cho Settings và Hội thoại. Ảnh tài liệu không tạo thông báo hoặc gọi endpoint thanh toán; luồng ảnh sản phẩm vẫn giữ nguyên. CLI chuyển kho/dựng chỉ mục là luồng vận hành riêng, owner chạy sau triển khai.

## GMC đợt 2 — dự phòng trang sản phẩm (09/11/2026)

Trang product VI/EN → đọc chi tiết mới có timeout 5s → lưu snapshot công khai theo slug/locale. Chỉ mạng/5xx được dùng snapshot ≤1h; 4xx không fallback, 404/410 xóa bản lưu. Webhook product/products xóa snapshot. Trang fallback khóa mua tới khi kiểm giá/Còn-Hết sau mount thành công; kiểm lại lỗi thì khóa tiếp. Feed XML/TSV vẫn đọc mới hoàn toàn, trả 503 nếu thiếu nguồn; không dùng snapshot trang sản phẩm. Taxonomy chờ shop duyệt; identifier_exists/brand không suy diễn. Căn cứ GMC_RULE_007–009.
