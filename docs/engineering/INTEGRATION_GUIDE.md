# Integration Guide

## Confirmed Integrations

| Integration | Current state | Status | Evidence |
|---|---|---|---|
| PostgreSQL | Primary persistence store for backend and CI | `CONFIRMED_FROM_CONFIG` | `docker-compose.yaml`, `.github/workflows/ci.yml` |
| MinIO | Media/object storage | `CONFIRMED_FROM_CODE` + `CONFIRMED_FROM_CONFIG` | `docker-compose.yaml`, `AdminMediaService.java` |
| SMTP mail | Transactional email path exists when env is configured. All mail goes through the shared `EmailDispatchService`, rendering Thymeleaf templates under `templates/email/`. Templates include customer mail, **admin `admin-invite`**, the bilingual daily out-of-stock digest, and the bilingual post-purchase review invitation. Review invitations use the same ordinary Gmail mailbox but are paced separately: one attempt per 10-minute tick during 09:00–20:50 Vietnam time and a fixed ceiling of 20/day. They never retry. Transactional calls remain immediate and do not consume this review-invitation quota. A successful SMTP call means only that the provider accepted the message for processing, not that the recipient received it. | `OWNER_CONFIRMED_2026-09-01` | `EmailDispatchService.java`, invitation/digest email services and templates |
| Telegram Bot API | Optional internal new-order alert. One `sendMessage` call is scheduled asynchronously after the checkout transaction commits; it is disabled when either credential is blank. Provider failure, timeout or rejection is fail-open for checkout and is recorded only as a sanitized warning. | `OWNER_CONFIRMED_2026-09-05` | Telegram order notification service, `CheckoutService.java` |
| Web revalidation | Backend can call Next.js revalidation endpoint with shared secret | `CONFIRMED_FROM_CONFIG` | `docker-compose.yaml` |
| WebSocket/STOMP | Admin order, inventory, review, customer and edit-presence channels are live. The inventory topic also carries a lightweight `INVENTORY_OUT_OF_STOCK_DIGEST_READY` refresh event after the persistent morning snapshot commits; it does not duplicate the long list in the frame. Each admin also subscribes to `/user/queue/admin/access`; all topic deliveries recheck current access server-side. | `OWNER_CONFIRMED_2026-08-31` | `WebSocketConfig.java`, `AdminInventoryWsService.java`, `AdminAccessChangeService.java`, `adminWebSocket.js` |
| Customer order tracking | Customer order detail and guest confirmation pages poll their existing authenticated/secret-link order-read endpoint every 15 seconds while visible, refetch on focus, and stop at `COMPLETED`/`CANCELLED`; no customer WebSocket channel | `CONFIRMED_FROM_CODE` | `CustomerOrderController.java`, `OrderLookupController.java`, `bigbike-web/lib/query/hooks.ts`, `bigbike-web/app/don-hang/xac-nhan/OrderConfirmClient.tsx` |
| VN address data | Dữ liệu hai cấp tỉnh/thành → phường/xã có ở cả API đọc backend và bundle web. Storefront dùng bundle `VN_PROVINCES`; hiện không có caller nội bộ cho API. | `CONFIRMED_FROM_CODE` | `VnAddressController.java`, `vn-address.json`, `vn-address-data.ts`, `VnAddressFields.tsx` |
| Google Gemini (shared backend credential) | Review moderation and Trợ lý BigBike share one backend-only credential but remain separate features. The assistant is fixed to Gemini 3.7 Flash with same-model retries; review moderation keeps its independent model/switch/failure behavior. **Not** a translation path. | `OWNER_CONFIRMED_2026-08-29` | `AiReviewModerationClient.java`, `AiChatClient.java`, `CHAT_RULE_019`, `REVIEW_RULE_012`/`013` |
| Synology NAS (offsite backup) | Sole offsite copy of sales data, media and operational config. Reached over the existing Tailscale tailnet — **no new Internet-facing port**. NFS v4.0 mount at `/mnt/bigbike-nas`, all writes confined to the `vps-backups/` subdirectory. Hourly database dumps, daily media and config archives, SHA-256 verified by read-back. | `OWNER_CONFIRMED_2026-09-06` | `scripts/ops/backup-to-nas.sh`, `/etc/cron.d/bigbike-backup`, [BACKUP_RESTORE_RUNBOOK.md](BACKUP_RESTORE_RUNBOOK.md) |
| Google Analytics 4 (storefront) | `gtag.js` loaded once from the storefront root layout with measurement id `NEXT_PUBLIC_GA4_MEASUREMENT_ID`. GA4 recommended commerce, promotion and authentication events are supplemented by the business events documented below. Google Tag Manager was removed 2026-09-06 — GA4 is wired directly and there must be exactly one measurement install in the repo. Blank id → the scripts are not rendered at all. | `OWNER_CONFIRMED_2026-09-06` | `bigbike-web/app/[locale]/layout.tsx`, `bigbike-web/lib/analytics.ts`, `bigbike-web/Dockerfile`, `docker-compose.yaml` |
| Meta Pixel (storefront) | The shop's existing Pixel `460465848002810` is loaded once from the storefront root layout when `NEXT_PUBLIC_META_PIXEL_ID` is set. It shares the central event helper with GA4; a blank value loads nothing. No Google Tag Manager, Cloudflare integration, second browser install or Conversions API path exists. | `OWNER_CONFIRMED_2026-09-12` | `bigbike-web/app/[locale]/layout.tsx`, `bigbike-web/lib/analytics.ts`, `bigbike-web/next.config.ts`, `bigbike-web/Dockerfile`, `docker-compose.yaml` |

### Internal notification recipient

`BIGBIKE_MAIL_ADMIN` is the single deployment declaration for the shop's internal
notification mailbox. It is passed to `bigbike.mail.admin` without an email-address
fallback. New-order notifications read this resolved value. The backend fails during startup when
`BIGBIKE_MAIL_ADMIN` is missing or is not a valid email address, so a deployment cannot
silently queue internal alerts to nowhere. The sender address and customer-email paths are
separate and are unchanged by this setting.

### Telegram new-order notification

Telegram carries two unrelated internal alert kinds. **(1) New orders** — described below; this was the only use until 2026-09-06. **(2) Backup alerts** — the offsite backup jobs post failure alerts, a >24h staleness alert and a daily 06:00 digest through the same bot and chat id, sent from shell (`scripts/ops/lib/nas-common.sh`) rather than from the backend, and always paired with the same message to `BIGBIKE_MAIL_ADMIN` per owner decision 2026-09-06. The backend Java path below is unchanged and remains scoped to `NEW_ORDER`. The backend builds an
immutable notification snapshot from the cart/order line data already being persisted by checkout;
it does not perform a product lookup after checkout. The snapshot contains the order number,
customer contact fields, payment label, source label, total, up to the first ten line items and an
admin URL for the created order. Blank values are omitted or rendered as `—`; `null` is never sent.

The client calls the Bot API `sendMessage` endpoint with `parse_mode=HTML`, escaping every dynamic
value before inserting it into the approved Vietnamese message. The order number, title and total
are bold, the phone number is rendered as copyable code text, and the final admin label is a
clickable link. Product lines include the snapshotted product/variant name, quantity and unit price.
If more than ten lines exist, the message adds `… và N món khác`. The formatter preserves valid HTML
markup and truncates the final text to Telegram's 4,096-character limit rather than rejecting it.

The dispatch is registered after commit and runs on Spring's async executor, so Telegram latency
cannot hold the customer request or roll back the order. It makes one attempt only. Warnings contain
the order number and a safe failure category/status; bot token, chat ID, request URL, message body
and raw provider exception text are never logged.

| Environment variable | Required | Default / disabled state | Purpose |
|---|---|---|---|
| `BIGBIKE_TELEGRAM_BOT_TOKEN` | No | Empty disables Telegram | Bot credential; never logged or committed |
| `BIGBIKE_TELEGRAM_CHAT_ID` | No | Empty disables Telegram | Single internal destination chat; never logged |
| `BIGBIKE_TELEGRAM_API_BASE_URL` | No | `https://api.telegram.org` when blank | Bot API base URL; tests point this at a fake HTTP server |
| `BIGBIKE_TELEGRAM_TIMEOUT_SECONDS` | No | `5` when blank or invalid | Connect/read timeout ceiling for the one provider call |

The variables are declared in `.env.example`, `.env.vps.example`, `docker-compose.yaml` and the
backend application properties. They are not validated as startup-required settings. Local and CI
tests use a fake base URL and synthetic credentials only; no test contacts Telegram.

### Post-purchase review invitation mail

The workflow is automatic after the first scheduler callback following deployment. It waits a
fixed seven days after order completion and reserves at most 20 attempts per Vietnam calendar
day. `BIGBIKE_REVIEW_INVITATION_ENABLED` is the only emergency switch and defaults to `true`;
turning it off closes the active campaign and permanently skips pending deliveries. Turning it
back on starts a new campaign without backfill. There is no admin settings or reporting surface.

No new SMTP account, broker or scheduling infrastructure is introduced. The 04:30 Vietnam-time queue job and the 10-minute daytime dispatcher reuse Spring scheduling and the shared mail renderer. The dispatcher atomically reserves one row in the Vietnam-date quota ledger before handing an email to SMTP. `FAILED` and stale `SENDING → UNCERTAIN` are final, not retryable; this favors avoiding duplicate/bulk mail over maximizing delivery. Transactional order/account/review-approved mail does not enter this queue and therefore keeps priority.

The template receives only the recipient display name, order number, localized product names/URLs and an unsubscribe URL. Product and unsubscribe secrets are random URL-safe values; persistence receives SHA-256 hashes only. Product URLs put the secret after `#write-review=` and the unsubscribe URL after `#token=`, so browsers do not send it in the initial HTTP request or ordinary referrer. Tests inject a fake dispatcher and render locally; they must never configure or contact the real Gmail account (`REVIEW_RULE_014`–`016`).

> **Gemini auto-translation — STILL REMOVED (2026-07-03).** The VI→EN auto-translation integration
> (Google Gemini `generateContent` API, `GeminiTranslationService`, `AdminTranslateController`,
> `TranslationBackfillService`) remains fully removed. Bilingual content is entered manually by the
> admin — see `BUSINESS_RULES.md` §"Bilingual / Auto-translation Rules" (`TRANSLATION_RULE_001/002`)
> and `API_CONTRACT.md` §"Bilingual content — nhập tay, không còn tự động dịch (V312)". Do not
> re-add a translate endpoint or any auto-translation path without a new decision.
>
> **`GEMINI_API_KEY` is a shared backend AI credential (owner decisions 2026-08-08/09).**
> `AiReviewModerationClient` and `AiChatClient` use it independently; seeing it configured does
> **not** mean auto-translation is back. The common Spring property is
> `bigbike.ai.gemini-api-key=${GEMINI_API_KEY:}`. The legacy
> `bigbike.review-moderation.gemini-api-key` property remains as a compatibility alias so the live
> review moderator is not broken. Each consumer keeps a separately named model and timeout.

## Review moderation (Google Gemini)

Outbound classification call used by the automatic review moderator
(`REVIEW_RULE_012`/`013`). Same provider as the removed auto-translation
integration, but a different purpose and a separate owner decision: this path
classifies text and **never writes model output into customer-visible content**.

| Aspect | Contract |
|---|---|
| Client | Plain Spring `RestClient` (`AiReviewModerationClient`) — the same approach the previous `GeminiTranslationService` used, and the same one the OAuth/revalidation callers use. No SDK dependency. |
| Endpoint | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`, one non-streaming request per review. No retry loop. |
| Credential transport | `x-goog-api-key` **header**, not the `?key=` query parameter Google also accepts. A connect/read failure puts the request URI into the exception message, which would otherwise write the key straight into the application log. |
| Trigger | Once per review, after the submit transaction commits, on the `@Async` pool. Skipped entirely when the banned-word layer already matched or the comment is empty. |
| Request payload | Comment text (truncated to 4,000 chars) + star rating **only**. No email, name, photos, `customer_id`, or order data (`REVIEW_RULE_013`). |
| Response contract | `generationConfig.responseMimeType = application/json` plus a `responseSchema` pinning `violation` / `categories[]` / `reason`. Read from `candidates[0].content.parts[0].text`. A malformed, missing, or safety-blocked reply is treated as `SKIPPED`, never as a block. |
| Cost control | `thinkingConfig.thinkingBudget = 0` — thinking tokens bill as output and buy nothing for a classification. `maxOutputTokens = 512`. |
| Timeout | `BIGBIKE_REVIEW_MODERATION_TIMEOUT_SECONDS` (default 20s) as the read timeout; connect timeout is a fixed 5s. Exceeding either is `SKIPPED`. |
| Failure policy | **Fail-open for the customer, fail-safe for the shop:** any error leaves the review `PENDING` for a human. A provider outage degrades the feature to today's manual behavior; it never blocks submissions and never auto-approves. |

### Environment

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes, to enable the feature | *(empty)* | Google AI Studio credential. Empty → the moderator reports `SKIPPED` and never calls out. Never stored in `site_settings` or returned by any API. Shared name with the retired translation integration — see the note above. |
| `BIGBIKE_REVIEW_MODERATION_MODEL` | No | `gemini-2.5-flash` | Model id, scoped to this feature on purpose (not a generic `GEMINI_MODEL`). Changing it is a cost/accuracy tradeoff for the shop owner, not a code change. |
| `BIGBIKE_REVIEW_MODERATION_TIMEOUT_SECONDS` | No | `20` | Per-call read-timeout ceiling. |

**A new variable must be declared in two places to reach the container.** The
backend service in `docker-compose.yaml` lists its environment explicitly, so a
line added only to the env file is silently invisible to the app. All three
variables above are declared there.

**On the VPS, always `docker compose --env-file .env.vps …`** (`DEPLOYMENT_GUIDE.md`).
The bare command loads the local `.env` instead, which has previously shipped the
wrong configuration to production. Keep `.env.example` and `.env.vps.example` in
step when this contract changes; never commit a populated `.env` / `.env.vps`.

The master switch and the four category toggles are **settings**, not env — see
`API_CONTRACT.md` §"`review_moderation` group".

## Trợ lý BigBike (Google Gemini)

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


| Aspect | Contract |
|---|---|
| Client/model | Plain Spring `RestClient` with `x-goog-api-key`. Sales assistant is always `gemini-3.7-flash` from server configuration; no DB setting, model discovery, price registry or fallback model. |
| Request/tools | Current question, fixed seven read-only tool declarations and verified minimal context only. Never full catalog, SQL, customer identity/contact, key or unrelated history. Tool calls are schema/permission/allowlist validated independently; at most 3 tools/logical turn. |
| Retry/failure | Logical turn has 65 seconds and at most 4 provider calls. Timeout, overload, `429`, `5xx`, network, empty or invalid provider payload only retry the same `gemini-3.7-flash` while budget remains. Safety/content refusal is not retried. Final technical failure returns polite direct-contact actions; it never silently changes model or creates handoff. |
| Quota/transaction | One logical AI turn reserves one atomic daily slot (default 400, Vietnam time); retries do not reserve another. Fast-path, safety refusal and clarification stay local. Provider waits are outside DB transactions. |
| Safety/privacy | Guard limits output to 10 sentences/2,000 characters and verified product cards. Conversation retention is 90 days; first-party visitor identity is session-only (owner decision 2026-09-05, `CHAT_RULE_049`), created only when the customer opens the chat panel, deletable by the customer, never IP/fingerprint. No chat/question/token/phone is logged. |
| Natural-language search | `ai_assistant_search_ai_interpretation_enabled` controls AI interpretation; backend verifies result against catalog. Common abbreviations are a fixed code list, not owner-editable data. |
| Direct contact | Customer opens the existing Hotline/Zalo/Messenger contact card. No handoff row, staff assignment, staff message, email, notification or realtime chat is created. |
| Image input | When the AI service is configured, image sending is always available and has no setting switch. Upload sends only re-encoded bytes, not EXIF/filename; private MinIO bucket plus ownership/`chat.read` stream. Contract is 1 image/turn, 3/conversation, 20/day, 8 MB. Image intent uses the same fixed model and catalog matching remains verified/local with “trông giống”. A question typed with the photo continues into the normal text advisory in the same turn, so that turn may also consume one text AI slot; the two allowances are independent and the two provider legs share one wall-clock budget kept under the 75s SSE timeout. |
| Image decoding | The backend carries its own WebP reader (`com.twelvemonkeys.imageio:imageio-webp`, pure Java, read-only) rather than relying on the JRE, which ships none. The same `ImageIO` path decodes customer uploads, catalog images for fingerprinting and admin media variants, so an accepted format can never be one that silently fails to decode. `ImageIO.scanForPlugins()` runs at startup and logs whether the reader registered. The reader refuses images expanding more than 2048:1 from encoded to raw size; that degrades to group-only recognition, never to a failed conversation. Because nothing here *writes* WebP, a WebP variant re-encoded as PNG is normally larger, so `compress()` keeps the original and `ImageVariantService` skips that variant rather than storing WebP bytes under a `.png` key. |

Environment: `GEMINI_API_KEY`, `BIGBIKE_CHAT_MODEL=gemini-3.7-flash`, `BIGBIKE_CHAT_TIMEOUT_SECONDS=65`, `MINIO_CHAT_PRIVATE_BUCKET=bigbike-chat-private`. The model property is validated at startup and is not an owner setting. Declare variables in `.env.example`, `.env.vps.example` and Compose; populated `.env`/`.env.vps` are never committed.

Review moderation remains a separate Google-Gemini client with its own model, timeout, setting group and failure policy. Changing the assistant must not alter that integration.

## Homepage YouTube Video Feed

`HOME_VIDEO_RULE_001`–`003` dùng duy nhất site setting `youtube_url`. Không có API key,
biến môi trường hoặc hạ tầng mới; TikTok/Facebook không có **video-feed** client, placeholder hay
nhánh dự phòng trong luồng tự động. Điều này không liên quan đến Meta Pixel đo lường storefront.

1. Scheduler chạy `0 10 4 * * *`, zone `Asia/Ho_Chi_Minh`.
2. URL `/channel/UC...` tạo thẳng feed `https://www.youtube.com/feeds/videos.xml?channel_id=...`;
   URL `/@handle` đọc đúng trang kênh và lấy RSS alternate link, chỉ chấp nhận host/path feed
   cố định của YouTube.
3. Feed tối đa 15 entry phải có channel id khớp, video id/title/published/link hợp lệ. Client
   đặt timeout, giới hạn kích thước response và không theo redirect ra ngoài allowlist.
4. Trước khi ghi, dịch vụ duyệt lần lượt các ứng viên có thể lên 10 vị trí. Entry còn trong
   feed là available; video YouTube cũ dùng `https://www.youtube.com/oembed` công khai:
   `200` = available, `401/404/410` = removed/private, mọi status/lỗi khác = UNKNOWN.
5. Bất kỳ UNKNOWN, feed lỗi/rỗng/sai cấu trúc hoặc setting đổi trong lúc chạy đều no-op toàn
   bộ. Network hoàn tất trước transaction; transaction đọc lại setting/kho, chống trùng lần
   cuối, chỉ insert mới hoặc đổi `is_active` sang false, rồi revalidate `home-videos` after commit.

Không kiểm tra video TikTok/Facebook/upload nhập tay. Video YouTube active nằm ngoài nhóm có
thể lên 10 vị trí cũng chưa cần gọi availability; khi nó trở thành ứng viên, lần chạy kế tiếp
sẽ kiểm tra trước khi cho nó nằm trong danh sách cuối.

Status: `OWNER_CONFIRMED_2026-08-31; CONFIRMED_FROM_CODE_AND_TEST` — `HOME_VIDEO_RULE_001`–`003`.

## Google Merchant Center — scheduled XML feed (2026-09-07)

Nguồn public `GET /google-merchant.xml` được dựng bởi `bigbike-web` từ Catalog API hiện có. Các lần lấy danh mục/detail cho nguồn dùng dữ liệu mới, không dùng cache trang sản phẩm. Không có tài khoản Google, khóa service account hay Merchant API trong server; GMC được cấu hình một lần để lấy URL theo lịch của tài khoản. Biến môi trường API/site hiện hữu tiếp tục quyết định backend và domain, không thêm URL hoặc secret hardcode.

Mỗi variant có link chọn sẵn đúng lựa chọn, SKU riêng và cùng nhóm với sản phẩm cha. Dữ liệu đáp ứng `GMC_RULE_001`–`005`; lỗi nguồn trả 503 để tránh xuất bản một danh mục thiếu. Hàng tạm hết vẫn được gửi với trạng thái hết; nháp/thùng rác/ngừng bán/VI noindex bị loại khỏi nguồn. Việc một mặt hàng đã được Google nhận/duyệt chỉ được kiểm chứng bên GMC.

Xem `API_CONTRACT.md` §Google Merchant product feed, `DATA_CONTRACT.md` §Google Merchant feed projection và [GMC_SETUP.md](GMC_SETUP.md). Feed không thay thế cấu hình tài khoản Google về xác minh website, quốc gia bán, giao hàng/đổi trả hoặc xử lý sản phẩm bị từ chối.

## Web Revalidation (ISR on-demand)

`WebRevalidationService` POSTs cache tags to the Next.js web app's `POST /api/revalidate`
endpoint (header `x-revalidate-secret`) so admin content edits invalidate the matching ISR
cache entries immediately, instead of waiting for the page's time-based `revalidate` window.
`CONFIRMED_FROM_CODE`

- Config: `bigbike.web.revalidate-url`, `bigbike.web.revalidate-secret`
  (Docker env `WEB_REVALIDATE_URL`, `WEB_REVALIDATE_SECRET`). Disabled when either is blank.
  `bigbike.web.redirect-cache-clear-url` (`WEB_REDIRECT_CACHE_CLEAR_URL`) is optional; when
  blank it is derived from every revalidate URL as `/_internal/redirect-cache/clear`.
  `bigbike.web.revalidate-expected-replicas` (`WEB_REVALIDATE_EXPECTED_REPLICAS`) is a
  multi-replica fail-safe: if set above 0, backend startup fails unless the configured
  revalidate/redirect-clear URL fan-out covers every web replica.
- Fires **after transaction commit** (`afterCommit`), async, retry at 1s/3s.
- Lưu danh sách **Sản phẩm nổi bật** phải xóa snapshot danh sách sản phẩm công khai
  của cả hai ngôn ngữ **sau commit và trước khi phát yêu cầu làm mới web**. Snapshot
  máy chủ có thời hạn 60 giây; nếu không xóa, lần đọc lại của web có thể nhận danh
  sách cũ rồi giữ tiếp trong cache 3.600 giây. Dùng cùng
  `CatalogReferenceCacheEvictor.evictAllAfterCommit()` như luồng sửa sản phẩm;
  giao dịch bị hoàn tác không xóa snapshot và không phát yêu cầu làm mới.
- Nếu một lượt nạp snapshot đã bắt đầu trước commit nhưng hoàn tất sau lần xóa,
  kết quả đó không được đưa trở lại cache. Kiểm tra thế hệ và publish/clear phải
  nguyên tử; không khóa phần tải dữ liệu chậm. Giữ TTL 60 giây và cache theo locale.
  Đây là bảo đảm làm mới đã có, được bổ sung kiểm thử race 13/11/2026.
- The web side reads these same tags on its server `fetch` calls in
  `bigbike-web/lib/api/public-api.ts`.
- Làm mới đường dẫn phải bao phủ cả route theo locale và alias mà proxy thực sự
  dùng: `/` gồm `/vi`, `/en`, `/vi/internal/home`; `/sp/` và các đường con thêm
  `/vi/internal/sp…`; `/product/{slug}/` thêm `/vi/internal/product/{slug}`.
  Bản EN giữ route nội bộ hiện hữu. Các địa chỉ công khai/canonical không đổi.
- **Contract rule:** every cache tag the web reads MUST have a backend emitter below —
  otherwise that content only refreshes on its time-based TTL, never on edit.
- Redirect admin mutations call `revalidateRedirects()`: this emits the `redirects` tag and
  immediately clears the web proxy L1 redirect Map through the internal clear endpoint. The
  redirect cache TTL is only a fallback. Clear also drops the active bulk snapshot; the next
  request starts one single-flight refresh.

### Redirect resolution order in `bigbike-web/proxy.ts`

Order matters — getting it wrong costs an extra hop or silently disables the admin table.
`CONFIRMED_FROM_CODE` (verified against live bigbike.vn 2026-08-07)

1. `next.config.ts` `redirects()` — runs **before** proxy. Anything matched here never
   reaches the admin table. Keep it to infrastructure-only rules; see BUSINESS_RULES.md
   `REDIRECT_RULE_008`. **If `docs/legacy/SEO_REDIRECT_MAP.csv` is ever restored, its generic
   `/{slug}.html→/{slug}/` rule will shadow the admin table again — re-check this order then.**
   The file does not exist today, so `csvRedirectRules` is empty.
2. `.html` lookup — legacy `.html` paths hit the redirect table before locale/trailing-slash
   normalization, so `/vi/x.html` and `/en/x.html` stay at one hop.
3. `/vi` prefix normalization, then old unprefixed-English roots.
4. **Slash-less lookup, then trailing-slash `308`.** The table is queried *before* the `308`
   is emitted. 489 of the 8.877 rules store `sourcePattern` without a trailing slash; querying
   after the `308` made every one of them cost two hops. `isLoop` (trailing-slash-insensitive)
   makes a `/x → /x/` rule fall through to the `308` instead of looping. See
   `REDIRECT_RULE_009`.
5. Auth gate, `?s=` search alias, then the general table lookup on the vi-normalized path.

On a healthy backend, `proxy.ts` first uses the enabled-rule snapshot from `/redirects/active`
(single-flight, 30-second TTL), then stores only positive per-path hits in L1. A snapshot
miss is a real miss and is not sent to the backend again until the TTL expires. If the bulk
request times out, fails at the network layer, or returns a non-2xx response, the proxy does
not cache an empty snapshot and falls back to the exact single lookup path. `lookupRedirect`
tries the exact path, then the de-trailed variant; targets are normalized by `translatePath`
(`localizeInternalPath` always ends with `withTrailingSlash`), so neither source nor target
needs a trailing slash to resolve in one hop.

**Failure mode to recognise:** if *every* redirect suddenly 404s and the web log repeats
`[proxy] Backend returned 401 for redirect lookup on "..."`, the shared secret is mismatched —
`INTERNAL_API_TOKEN` (web) must equal `BIGBIKE_INTERNAL_TOKEN` (backend). On the VPS this
usually means the stack was rebuilt with the wrong env-file: use
`docker compose --env-file .env.vps ...` (DEPLOYMENT_GUIDE.md), never the bare command, which
silently falls back to the local-only `.env`.

Tag map — catalog / commerce / home cluster (entity mutation → tags emitted):

| Admin mutation | Tags emitted | Evidence |
|---|---|---|
| Product create/update/delete | `products`, `product:<slug>`, `home-highlights` | `AdminCatalogMutationService.revalidateProduct` |
| Featured-product placement save | `products`, after clearing the committed public listing snapshots | `HomepageBlockMutationService.setHomepageBlocks`, `CatalogReferenceCacheEvictor` |
| Category create/update/delete | `categories`, `category:<slug>`, `products`, `menus`, `home-highlights` | `AdminCatalogMutationService.revalidateCategory` |
| Brand create/update/delete | `brands`, `brand:<slug>`, `products` | `AdminCatalogMutationService.revalidateBrand` |
| Order stock change | `products`, `product:<slug>` | `WebRevalidationService.revalidateProductsForOrder` |
| Home category-highlights save | `home-highlights` | `HomeHighlightsService.saveHighlights` |

> The home highlight block renders product **and** category name/slug/image, so
> `home-highlights` is emitted both when the block is saved and when any product/category
> it may display is edited. Brand edits do not touch the block.
>
> Article mutations emit `articles` and `article:<slug>`. Settings, slider, menu and
> home-video mutations emit `settings`, `sliders`, `menus` and `home-videos` from their
> respective admin services, read by the matching `public-api.ts` functions.
> The nightly YouTube sync emits `home-videos` only when its committed transaction actually
> inserted or disabled at least one row; a failed/no-change run emits nothing.
>
> Static hardcoded pages under `bigbike-web/lib/content/static-pages.*` are build-time SSG
> content. They intentionally have no `pages` cache tag and are not included in startup
> revalidation.

## Distributed rate limiting (Redis)

Rate-limit state is a Redis integration, not business data and not a database migration. Production
uses a managed HA Redis-compatible service with TLS/ACL; local Docker Compose uses an internal
service for development and tests only. Bucket keys contain a versioned prefix, tier and HMAC of
the subject, never a raw email, phone, IP, session or token. Expiration follows time-to-refill so
inactive keys disappear automatically. Redis errors use the fail-closed/emergency-fallback policy
defined in `RATE_LIMITING.md`; the fallback is deliberately not distributed and must page
operations. `OWNER_CONFIRMED_2026-08-12`

## Catalog reference cache (Redis)

Category, brand and attribute dictionaries are low-churn reference data and may use the existing
shared Redis instance. Cache entries are immutable read projections, never managed JPA entities;
their safety TTL is one hour. A Redis outage is non-fatal for these reads: the backend logs the
cache error and reads PostgreSQL normally. After a successful committed product, category, brand
or attribute mutation, the relevant reference-cache keys are evicted so customers never wait for
the TTL to see a management change. This cache is separate from rate-limit state and adds no new
Redis service. `OWNER_CONFIRMED_2026-08-20`

## Media Integration Policy

- `media.bigbike.vn` chỉ công khai object dưới `/bigbike-media/<object-key>` bằng
  `GET`/`HEAD`/`OPTIONS`. Gốc bucket, đường MinIO khác, API quản trị và bucket
  `bigbike-chat-private` trả `404` ngay tại Nginx; không có chức năng liệt kê kho qua host này.
- Không thêm giới hạn tốc độ tại cửa ảnh khi Nginx chưa nhận diện được IP khách thật. Mọi phương
  thức ghi vẫn bị chặn; luồng tải lên tiếp tục đi qua backend có đăng nhập và quyền tương ứng.
- Trang xin lỗi có thương hiệu chỉ thay lỗi kết nối do Nginx tự sinh khi MinIO không phản hồi.
  Không bật `proxy_intercept_errors`; `404`, `403` hoặc lỗi hợp lệ khác từ MinIO phải đi nguyên vẹn
  tới caller. `OWNER_CONFIRMED_2026-09-12`
- Public media URLs are validated against configured public base URL rules. `CONFIRMED_FROM_CODE`
- Server-side content detection uses Apache Tika. `CONFIRMED_FROM_CODE`
- New Admin Media uploads accept only JPEG/PNG/WebP images and MP4 video. Apache Tika content detection must match the declared MIME exactly; filename extensions are not trusted, so GIF/SVG content and renamed GIF/SVG files are rejected. Customer review/avatar/chat upload paths retain their separate JPEG/PNG/WebP contracts. `OWNER_CONFIRMED_2026-08-28`
- Tika core3.2.2 recognizes major `mp41`/`mp42` directly, but reports generic
  QuickTime for common FFmpeg MP4 files with major `isom`. For Admin MP4 only,
  refine that generic result when the first complete `ftyp` box is inside the
  existing8192-byte detection budget, has major `isom`/`iso2`, and lists explicit
  compatible `mp41`/`mp42`. Check unsigned box size, bounds and four-byte alignment;
  never search arbitrary later bytes or trust filename/content-type hints.
  Before refining this generic family to video, also require a video handler
  (`vide`) in the container's `moov/trak/mdia/hdlr` path. Walk bounded box metadata,
  skipping media payload, with a shared1024-box budget and fixed path depth; reject
  malformed sizes. This prevents newly accepting audio-only `isom` MP4 renamed
  or declared as video. It does not decode codecs or change direct Tika MP4 paths.
  Preserve all bytes, limits, authorization, image handling and stored MIME
  `video/mp4`; reject truncated/oversized boxes, bare ISO-base and other major
  brands including MOV/M4A/AVIF. This is content-type refinement, not codec
  decoding or a new FFmpeg/runtime dependency. Registration reference:
  [MP4 Registration Authority brands](https://mp4ra.org/registered-types/brands).
- **Customer review photos** (`REVIEW_RULE_005`/`011`) are stored in MinIO under the `reviews/{uuid}/...` prefix (public URL `/media/reviews/...`) via a **public, no-auth** upload endpoint (`POST /api/v1/products/{id}/reviews/photos`). Stricter than the admin path: image only (`image/jpeg|png|webp`, declared Content-Type must exactly match Tika magic-byte detection; stored extension is canonicalized — no SVG/GIF/video), ≤ 8 MB, rate-limited per IP (`REVIEW_PHOTO` tier). They are **not** registered in the admin media library (`media` table). Every successful upload creates a durable `review_photo_uploads` ledger row and submit atomically claims it once for the same product. `ReviewPhotoOrphanCleanupService` removes unclaimed uploads older than 24 hours, cascade tombstones left when product deletion removes reviews, and old untracked MinIO objects from the narrow put-before-ledger crash window. Review deletion schedules reference-safe object cleanup only after commit. Photos show publicly only after the review is `APPROVED`. `CONFIRMED_FROM_CODE`
- **Server-side compression before storage** (`MEDIA_RULE_006`): all 3 raster upload paths (admin media original, review photo, customer avatar) run through `ImageCompressionService` (Thumbnailator-backed) before the `putObject` call — admin media original capped at 2000px wide, review photo at 1600px wide, avatar center-cropped to 400×400, all at JPEG quality 0.85. Never upscales, preserves alpha and fails soft (returns the original bytes untouched) on a decode error — an upload is never blocked by a compression failure. JPEG/PNG are decoded and resized as required. **Known shared P2 gap (2026-07-28):** WebP is accepted by all three paths, but the current JDK ImageIO runtime has no WebP reader, so WebP reaches the documented fail-soft path and is stored without the required resize. Fixing this requires a shared Media compression change that preserves a correct output MIME/extension when alpha-bearing WebP is re-encoded; it is not a Review-only format-rule change. `CODE_GAP_WEBP_2026-07-28`
- Image variants are stored only when compression produces new bytes. If compression returns the original buffer (size saving unavailable or fail-soft), omit that variant for JPEG/PNG as well as WebP; callers use the existing original-image fallback. Never create duplicate full-size objects under thumbnail keys. This does not rewrite existing objects or change original quality. `PERFORMANCE_OPTIMIZATION_2026-11-12`
- Responsive variants reuse the source raster already decoded by `ImageVariantService` within the same synchronous request. `ImageCompressionService` keeps encoding, alpha/MIME and original-buffer fallback identical; no shared decoded cache, concurrency change or background-upload contract is introduced. This removes repeated full raster decoding per target size; it does not remove original compression/metadata validation. `PERFORMANCE_CONTINUATION_2026-11-13`
- Admin Media Library download is an authenticated `media.read` stream from the MinIO object key recorded in the media row. The controller returns `Content-Disposition: attachment` with `originalFilename`, permits `DELETED` rows, and never redirects the browser to storage or serves a thumbnail/variant. URL-only external video rows have no downloadable object. The former replace-file endpoint and its write path were removed; existing MinIO objects are not changed. `OWNER_CONFIRMED_2026-08-20`

Evidence:

- `AdminMediaService.java`, `AdminMediaP0Test.java`
- `MediaUrlProperties.java`
- `AdminMediaP0Test.java`
- `ReviewPhotoStorageService.java`, `PublicReviewController.java`, `SafeMediaAssetUrlPolicy.java`
- `ImageCompressionService.java`, `ImageCompressionServiceTest.java`, `ImageVariantService.java`, `CustomerAvatarStorageService.java`

## Search

- Search and search suggest are public GET endpoints with rate limiting support. `CONFIRMED_FROM_CODE`

Evidence:

- `PublicSearchController.java`
- `RateLimitingFilter.java`
- `CustomerCsrfFilter.java`

## Payment — COD only, no automatic gateway

New storefront checkout accepts `COD` only. An omitted `paymentMethod` is normalized to `COD`; any
explicit non-COD value is rejected before an order is created. Existing `BANK_TRANSFER`, `BACS`,
`CHECK` and `CARD` rows remain readable as historical accounting data, without a new confirmation
command or bank-account settings.

`COD` is collected on delivery and the shop confirms the ordinary order lifecycle. There is no
automatic payment gateway, redirect, provider webhook or payment receipt workflow.

No redirect, no provider webhook, no `paymentRedirectUrl`. The Alepay/ZaloPay online-gateway plan was dropped — those method codes are no longer accepted at checkout.

## Social Login (OAuth2) — Google & Facebook

The backend supports Google and Facebook OAuth callbacks. The storefront login **and** register
screens each expose **both** provider buttons (`SocialLoginButtons.tsx`).
The backend implements the **authorization-code flow manually** (`CustomerOAuthController` +
`CustomerOAuthService`) rather than Spring Security's auto-wired `/oauth2/*` chain — the
custom `CustomerSessionFilter` / `CustomerCsrfFilter` and the `STATELESS` policy make the
manual flow simpler and conflict-free. No new Maven dependency is required.

**Provider setup:**

- **Google** — create an OAuth client in Google Cloud Console → APIs & Services → Credentials.
  Authorized redirect URI: `{OAUTH_CALLBACK_BASE_URL}/api/v1/customer/auth/oauth/google/callback`.
  Scope: `openid email profile`. Token endpoint `https://oauth2.googleapis.com/token`,
  userinfo `https://openidconnect.googleapis.com/v1/userinfo`.
- **Facebook** — create an app at developers.facebook.com → Facebook Login product.
  Valid OAuth Redirect URI: `{OAUTH_CALLBACK_BASE_URL}/api/v1/customer/auth/oauth/facebook/callback`.
  Scope: `email,public_profile`, plus `auth_type=rerequest` on the authorize URL. Token endpoint
  `https://graph.facebook.com/v19.0/oauth/access_token`, profile
  `https://graph.facebook.com/me?fields=id,name,email` — called with `appsecret_proof`
  (HMAC-SHA256 of the access token keyed by the app secret) so a stolen token cannot be replayed.
  ⚠️ Facebook requires **App Review + Business Verification** before the `email` scope works
  for the public; in Development mode only app admins/testers/developers can log in.
  ⚠️ Facebook may return **no email** (user revoked the permission, or a phone-only account) —
  since 2026-09-26 the callback refuses the sign-in with `oauth_email_required`
  (BUSINESS_RULES.md CUSTOMER_RULE_013); no account or session is created. Same for Google when
  `email_verified` is not true.
  A repeat login by the same linked customer **does** backfill the email later if the provider
  starts supplying a verified one (e.g. after App Review approval) and no other customer already
  owns that address — see `CustomerOAuthService.backfillEmailIfMissing`.
  ⚠️ **`auth_type=rerequest` is required, not optional.** Without it Facebook silently reuses
  whatever the customer granted on an *earlier* authorization of this app and never shows the
  consent screen again — so any customer who logged in before `email` had App Review approval
  stays stuck with a `public_profile`-only grant forever, even after re-authorizing. This bit
  bigbike itself: the app went live and got `email` approved on 2026-08-07, but a test login from
  before that change kept coming back with no email until this parameter was added.

> **The redirect URI must be registered provider-side, exactly.** Google answers
> `Error 400: redirect_uri_mismatch` otherwise, and the customer never reaches the consent
> screen. This is what blocked Google sign-in on production until 2026-08-07 despite correct
> credentials — see `docs/audits/FINDING_2026-08-07_COOKIE_DOMAIN_SPLIT_HOST.md` §F-2.

**Credentials** are read from environment variables — keys `OAUTH_GOOGLE_*`,
`OAUTH_FACEBOOK_*`, `OAUTH_CALLBACK_BASE_URL`, `OAUTH_WEB_SUCCESS_URL`. See `.env.example`.
When client id/secret are blank, the social buttons still render and the flow lands on the login
page with `?error=oauth_unconfigured`, which the storefront explains in words.

**Account linking rules** (`CustomerOAuthService.linkOrCreate`, revised 2026-08-07 —
CUSTOMER_RULE_010):

- An existing `(provider, subject)` in `customer_oauth_links` reuses that account. Both providers
  can be linked to one customer — a second link no longer overwrites the first.
- A provider email that matches an existing account only adopts it when that account **has no
  password** (`password_hash IS NULL`) — i.e. it's itself a social-only account. A password
  account is **never** adopted, even with a matching verified email; a separate account is created
  instead, with `email = null` to avoid the `customers_email_unique` collision. (Before 2026-08-07,
  a *verified* password account was adopted too — only an *unverified* one was protected. Password
  accounts and social accounts are now deliberately separate identities.)
- A non-`ACTIVE` account is refused with `oauth_blocked` rather than being given a session that
  `CustomerSessionFilter` will then reject — that combination looked like a silent login loop.
- On every login (creation, first link, repeat sign-in) `display_name`/`avatar_url` are overwritten
  with the provider's current values (`syncProfileFromProvider`) — a social account has no
  self-service profile edit (`CustomerAuthService.requireNotOauthManaged` returns `403` on
  `PATCH /customer/me` and the avatar endpoints), so this sync-on-login is the only update path.

The "Tài khoản liên kết" link/unlink panel at `/tai-khoan/edit-account/` was **removed 2026-08-07**
— with new logins no longer able to attach to a password account, there was nothing left for a
self-service screen to manage. `GET`/`DELETE /api/v1/customer/auth/oauth/links` remain live on the
backend (grandfathered pre-2026-08-07 accounts, API completeness) but are called by no `bigbike-web`
UI.

> **Cookies:** the callback issues the session cookies from the API host. On a split-host
> deployment (`bigbike.vn` + `api.bigbike.vn`) `BIGBIKE_COOKIES_DOMAIN` must be set, or the
> storefront cannot see the session and the post-login redirect bounces straight back to the
> login page. See `DEPLOYMENT_GUIDE.md` §Cookie Domain.

## Google Analytics 4 (storefront)

`bigbike-web` reports to Google Analytics 4 directly. Google Tag Manager was removed on
2026-09-06: it had been installed but its container id was never populated in any environment
file, so the property recorded nothing. Replacing it with `gtag.js` keeps a single, auditable
measurement path — **exactly one install may exist in the repo**, because a second one would
double every number the property reports, revenue included.

| Aspect | Contract |
|---|---|
| Property | Measurement id `G-REZM4NT0CS` — the shop's existing GA4 property. It carries four years of history and must never be replaced with a freshly created one. |
| Load point | `bigbike-web/app/[locale]/layout.tsx` only. An inline `next/script` (`id="ga4-init"`, `strategy="afterInteractive"`) defines `window.dataLayer` + `window.gtag` and calls `gtag('js')` / `gtag('config')`; a second `next/script` pulls `https://www.googletagmanager.com/gtag/js?id=…`. Both render only when the id is set. |
| Page views | GA4's own Enhanced Measurement ("page changes based on browser history events") handles client-side navigation. The storefront fires **no** manual `page_view` — doing so would double-count unless the shop owner disabled that GA4 setting by hand. |
| Event helper | `bigbike-web/lib/analytics.ts` is the single choke point. It calls `window.gtag("event", …)` and no-ops when `gtag` is absent (server render, or id not configured). No component talks directly to `gtag`, `fbq` or Clarity. |
| Standard events | `view_item_list`, `select_item`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout`, `add_shipping_info`, `add_payment_info`, `purchase`, `refund`, `select_promotion`, `login`, `sign_up`, `search`. `add_payment_info` means the customer confirmed COD; no transfer option exists. `refund` is sent by the backend outbox on cancellation, not by a browser component. |
| Business events | `chat_open`, `contact_click`, `catalog_filter`, `size_guide_use`, `review_submit`, `video_open`, `scroll_depth`, `view_content_section`. Custom names are used only where GA4 has no recommended event matching the action. |
| `add_shipping_info` | The storefront applies the fixed fee in `SHIP_RULE_001`. The event is emitted once per cart with the fixed `shipping_tier` label `Giao hàng tiêu chuẩn`, so GA4's ordered checkout funnel stays complete. |
| Money | `currency` is always `"VND"` and is present on every event that carries a value. Prices are integers (`Math.round`); VND has no minor unit, so values are never scaled by 100. Formatted strings must never be sent. GA4 cart, checkout, purchase and cancellation refund values represent merchandise after discounts. Purchase and refund report shipping and tax separately. |
| Item ids | `item_id` is the selling **variant SKU**, matching the owner's verified Merchant Center example `VENTOLADY-NUXS` (LS2 Vento, women, XS). Products without variants use their product SKU. All ten events use the shared item mapper; variant identity must not change to a parent SKU at purchase. Existing missing-SKU fallbacks remain compatibility-only and are not claimed to match Merchant Center. Before 2026-09-06 the internal UUID was sent instead, so product-level reports do not join across that date. |
| Unselected catalog items | A product card or newly opened PDP represents one variant at the displayed product price, preferring an available variant when prices tie; if no variant matches that price, use the first available variant, then the first variant. Listing and click events retain the product card's list index. This analytics representative does not preselect the customer's size/color or change the UI. The PDP emits a new `view_item` when the customer finishes selecting a different variant; incomplete selections and price/stock polling do not create extra views. Therefore a purchase of a different size has its own variant view, while the earlier generic card impression belongs to its representative variant. |
| `purchase` | `transaction_id` is the real `orderNumber`, never a timestamp or random value, and fires **once** per order — guarded by an in-memory latch plus a `sessionStorage` key on the order id. |
| `refund` | For orders placed on/after the verified GA4 production cutover `2026-09-06 00:00 Asia/Ho_Chi_Minh`, the first successful `PENDING|PROCESSING → CANCELLED` transition inserts one row in `ga4_event_outbox` inside the cancellation transaction. Earlier orders are ineligible so revenue that this implementation never collected cannot be subtracted. A backend dispatcher commits the row as `SENDING` before posting its stored, PII-free snapshot through GA4 Measurement Protocol. The unique `(order_id,event_name)` key prevents customer/admin repeats from creating a second business event. Failed or uncertain sends are terminal and are not automatically retried, because Measurement Protocol says not to retry the same request and GA4 documents transaction-id de-duplication for purchases, not refunds. `transaction_id` exactly matches `purchase`; this corrects GA4 revenue only and does not perform a financial refund. |
| Intent and content | Contact clicks record `phone|zalo|messenger`, placement, and public product context when present. Catalog filters record only brand/size/price selections after their matching result set succeeds. Standard `search` records normalized `search_term`, integer `result_count` and `search_surface=header_quick|results_page`; header count means returned product suggestions (not articles), while results-page count means total matching products. One query may therefore produce one event on each surface. Product pages record custom scroll milestones at 10/25/50/75/90/100 percent and first reach of `description`, `specifications`, `video`, `reviews`, and `commitments`; session storage de-duplicates each path/milestone or path/section across reloads. The existing GA4 Enhanced Measurement 90-percent event stays enabled. |
| Successful actions only | Login/sign-up fire after authentication succeeds; review after the API accepts it; size-guide use after a result is calculated; video/promotion/contact/chat after the requested UI action opens or navigation begins. Header search fires only for the exact settled, successful suggestion response (including zero products); direct search fires only after its result request succeeds. Loading, stale, failed and render-only states emit nothing. Initial URL filters, failed requests, render/refetch, and reload do not synthesize conversion events. |
| Authenticated identity | After authentication the shared runtime sets GA4 `user_id` and Clarity custom id to `CustomerProfile.id` only. On logout it clears GA4 identity. Name, email, phone, address, order key and friendly-name aliases are forbidden. The existing GA4 property's Reporting identity must be `Blended` or `Observed` so User-ID participates in cross-device de-duplication; never register raw `user_id` as a custom definition. |
| Item metadata | Catalog events retain the available brand/category. Cart and order events also carry `item_brand` and `item_category` from the response's current catalog metadata, and `item_variant` from the line's existing `variantName`. Blank or missing metadata is omitted, never invented. The metadata is available to both storefront languages. |
| Merchant Center verification | The owner confirmed that Merchant Center is connected, has received 1,172 item IDs, and uses one ID per variant, with `VENTOLADY-NUXS` as the verified example. The existing `/google-merchant.xml` feed follows `GMC_RULE_003`: variant SKU for variants, product SKU for simple products. Keep that feed and its variant links unchanged. A valid GMC variant link determines the PDP's first `view_item`, including out-of-stock variants. |
| Privacy | GA4 receives internal customer id (only while authenticated), order number, SKU, product name, brand, category, variant description, quantity and price, plus the documented action/list/section/search context. Search terms are trimmed, internal whitespace is collapsed and the length is capped at 100 characters; an obvious email, phone number or opaque token is replaced in full with `[redacted]`. GA4 must never receive customer name, email, phone, address, chat/review text, head measurement, or the order lookup `orderKey`. |
| CSP | No change required. `next.config.ts` already allows `https://www.googletagmanager.com` in `script-src` (which is where `gtag.js` is served from) and `https://www.google-analytics.com` in `connect-src`. |

Before production rollout, create these **event-scoped custom definitions in the existing GA4
property**. Custom definitions do not install another tag and must be created before collection
because GA4 does not populate them retroactively:

| GA4 custom definition | Event parameter | Type | Business use |
|---|---|---|---|
| Contact channel | `contact_channel` | Dimension | Compare phone, Zalo and Messenger clicks. |
| Action placement | `placement` | Dimension | Compare product page, mobile bar, assistant and other placements. |
| Product context id | `product_id` | Dimension | Attribute contact/video/review/size intent to the product being viewed. |
| Product context name | `product_name` | Dimension | Human-readable companion to product context id. |
| Content section | `section_name` | Dimension | Reach rate for description, specifications, video, reviews and commitments. |
| Catalog filter type | `filter_type` | Dimension | Split brand, size and price demand. |
| Catalog filter value | `filter_value` | Dimension | Identify the exact brand, size or price range requested. |
| Search surface | `search_surface` | Dimension | Compare demand observed in header suggestions with direct result pages. |
| Size result | `result_size` | Dimension | See which helmet sizes the guide recommends. |
| Video id | `video_id` | Dimension | Identify opened videos. |
| Video provider | `video_provider` | Dimension | Compare YouTube, uploaded and legacy providers. |
| Scroll percent | `percent_scrolled` | Metric (standard integer) | Build 10/25/50/75/90/100 reach rates. |
| Result count | `result_count` | Metric (standard integer) | Distinguish filters/searches that return many, few or no products. |
| Review rating | `rating` | Metric (standard integer) | Aggregate submitted review intent by star rating. |
| Review photo count | `photo_count` | Metric (standard integer) | Measure use of review photos. |

Recommended GA4 Explorations join event name with these definitions; no second script, tag or
container is permitted. Product commerce reporting continues to use GA4's recommended `items`
fields (`item_id`, `item_name`, `item_brand`, `item_category`, `item_variant`) rather than custom
copies.

Before production verification, the existing web stream's **Redact data** setting must have email
redaction enabled and URL-query redaction for the case-sensitive parameters `key`, `token`,
`tiep`, `s` and `q`. These cover the order lookup secret, one-time authentication tokens, encoded
return paths and search terms embedded in page URLs. Preview each parameter in GA4's redaction
tester, then confirm DebugView contains the
redacted value rather than the original. This is defense in depth for automatic Enhanced
Measurement URL metadata; the application's explicit business-event parameters remain PII-free
independently.

Validation scope (2026-09-07): this change was developed and checked on the local machine.
Local catalog records may differ from VPS data; local checks do not establish the current VPS
catalog, deployed GA4 behavior, or Merchant Center approval status. The 1,172 received item IDs
and the example above are owner-reported Merchant Center evidence.

### Environment

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Yes, to enable measurement | *(empty)* | GA4 measurement id, shape `G-XXXXXXXXXX`. Production: `G-REZM4NT0CS`. Leave empty on staging/local so test traffic never pollutes the property. Validated at build time by `bigbike-web/env.ts`; a malformed value fails the build rather than reaching the browser. |
| `BIGBIKE_GA4_API_SECRET` | Yes, to dispatch cancellation corrections | *(empty)* | Server-only Measurement Protocol API secret for the same GA4 web stream. Never expose it as `NEXT_PUBLIC_*`. Blank keeps outbox rows pending and sends no network request. |
| `NEXT_PUBLIC_META_PIXEL_ID` | Yes, to enable Meta measurement | *(empty)* | The approved existing Pixel only: `460465848002810`. A blank value renders no Meta script, image fallback or browser event. `bigbike-web/env.ts` rejects any other non-empty value at build time so a new or wrong Pixel cannot silently replace its historical audiences. |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | Yes, to enable recordings | *(empty)* | Public Clarity project id. Blank renders no Clarity script, which is intentional locally/staging. Validated at build time. |

**Each public variable must be declared in three places, not two.** Unlike a backend
variable, a `NEXT_PUBLIC_*` value is compiled into the browser bundle by
`next build`, so it needs:

1. `build.args:` on the `bigbike-web` service in `docker-compose.yaml`, **and**
2. a matching `ARG` + `ENV` pair in `bigbike-web/Dockerfile`, placed before the
   `RUN npm run build` line, **and**
3. `environment:` on the same service, for anything read during server render.

Declaring it only under `environment:` is one half of the defect that kept the
previous Google Tag Manager install silent; the other half was that
`NEXT_PUBLIC_GTM_ID` was left blank in every env file. Both were confirmed inside
the running container on 2026-09-06.
**Changing any public measurement value therefore requires rebuilding the web image — a restart is
not enough.** See `DEPLOYMENT_GUIDE.md` §"Storefront analytics (GA4, Meta Pixel and Microsoft Clarity)".

**On the VPS, always `docker compose --env-file .env.vps …`.** Keep
`.env.example`, `.env.vps.example` and `bigbike-web/.env.example` in step when
this contract changes; never commit a populated `.env` / `.env.vps`.

### Backend cancellation correction

The backend uses the same `NEXT_PUBLIC_GA4_MEASUREMENT_ID` only as the destination stream id;
`BIGBIKE_GA4_API_SECRET` stays server-side. Before a successful checkout, the storefront asks the
existing Google tag for its pseudonymous `client_id` and sends that value with the order request.
The order stores it only when it has Google's documented numeric-dot-numeric shape. The outbox
reuses that id to associate a later cancellation with the original browser; old orders or browsers
where GA4 is blocked use one shared non-customer fallback rather than inventing one new user per
cancelled order. The JSON snapshot may also contain the internal customer UUID as `user_id`, plus
order number, currency/value and item SKU/name/variant/quantity/price. It never stores
contact/shipping data. Orders placed before `2026-09-06 00:00 Asia/Ho_Chi_Minh`, when the owner
confirmed production GA4 collection began, are not enqueued if cancelled later.
The dispatcher commits a due row as `SENDING` before it sends `refund`, then marks a successful
2xx delivery `SENT`. HTTP rejection, network uncertainty or any unexpected delivery failure is
terminal `FAILED`; a process interruption can leave `SENDING`. Neither state is automatically
resent. Operations must compare that order/transaction id in GA4 before deciding any manual
reconciliation, because an HTTP response can be lost after Google accepted the request. Disabled
configuration is a safe no-op and leaves rows `PENDING`.

GA4 Measurement Protocol may accept an HTTP request before the event appears in reports. Release
verification must therefore cover both the actual outbound request body with a non-production
test collector and the live property's DebugView/Realtime after production configuration. Never
send a test order to the production property from local code.

### Google review invitation bridge (DEV-5, 2026-10-29)

Contract: `ANALYTICS_RULE_007`. `/danh-gia/`, English alias `/review/` and `/en/review/`
are reserved before managed redirects, with slash normalization retaining UTM. They rewrite to
one locale-aware, lightweight server page under `app/[locale]/(review)/internal/google-review/`,
using the existing locale root analytics install. No product-review API or email changes.

Destination and 800 ms budget live in `lib/review-link.ts`, not an environment variable or admin
setting. The shared `lib/analytics.ts` helper waits for the existing `gtag` inside that budget,
sends one `review_link_open` with original `page_location`, `send_to`, `transport_type: beacon`,
`event_callback` and an `event_timeout` below the remaining budget. A deferred first attempt
allows effect replay cleanup without duplicate sends. Callback/fallback share a completion guard;
cleanup cancels initialization polling and the deadline. Each new page opening starts afresh,
without a sessionStorage claim. No manual `page_view`.

The server page includes the manual link and a two-second meta refresh **inside noscript**.
Both meta and HTTP robots directives are `noindex, nofollow`; omit the routes from sitemap and
keep them out of robots.txt Disallow. Missing/blocked analytics or disabled JavaScript still
allow navigation; such visits need no GA4 event. 800 ms is the active bridge budget, not Maps
load time; Google sign-in is a valid step. `review_link_open` does not mean a review was submitted.

Validate the browser's actual collect request and UTM, not just mocked callbacks or requested
transport. A callback means event processing completed, not confirmed account-side receipt
([Google tag parameters](https://developers.google.com/tag-platform/gtagjs/reference/parameters)).
Check processed session acquisition separately from Realtime; actual device and account tests
must be reported separately.

### Cloudflare Web Analytics CSP (DEV-6, 2026-10-29)

Owner confirmed the shop uses Web Analytics and wants to retain its existing edge injection.
Allow exactly `https://static.cloudflareinsights.com` in storefront `script-src`; existing
`connect-src https:` already covers collection, so no connect change. Do not install another
beacon or change admin CSP. Account-side configuration/receipt remains an account acceptance
step ([Cloudflare CSP reference](https://developers.cloudflare.com/web-analytics/faq/)).

## Meta Pixel (storefront)

The only approved browser Meta installation is the existing BigBike Pixel
`460465848002810`. It preserves the shop's historical audiences; **do not create a new Pixel**.
Exactly one base installer may exist in the repository, in
`bigbike-web/app/[locale]/layout.tsx`. It uses the direct Meta `fbevents.js` loader with
`strategy="afterInteractive"` and `data-cfasync="false"`, and renders only when
`NEXT_PUBLIC_META_PIXEL_ID` is non-blank. It is not installed through Google Tag Manager,
Cloudflare/Zaraz or any screen/component. Conversions API is explicitly deferred.

Meta's library owns its browser-history PageView behavior. The storefront initializes it once and
does **not** call a manual `PageView` on route changes; adding another page-view call would make a
single navigation count twice. CSP allows `https://connect.facebook.net` in `script-src` for
its loader. DEV-6 (2026-10-29, `ANALYTICS_RULE_008`) additionally permits exactly
`https://www.facebook.com` alongside `'self'` in `form-action`, following a reproduced blocked
Meta form submission to `/tr/`. Existing `https:` image/connect allowances cover other transports.
Do not broaden another directive or add a wildcard.

`bigbike-web/lib/analytics.ts` is the only event path. It maps the same successful boundaries and
the same selling-variant SKU used by GA4 and the Merchant Center feed:

| Storefront boundary | Meta standard event | Required payload / guard |
|---|---|---|
| Product view | `ViewContent` | Variant SKU in `content_ids` and `contents[].id`; integer VND `value`; `content_type: "product"`. |
| Successful cart API mutation | `AddToCart` | Same SKU/quantity/integer VND payload; never emit for a failed add. |
| Checkout opened | `InitiateCheckout` | Current cart SKU/quantity/integer VND payload. |
| COD payment confirmed | `AddPaymentInfo` | Current cart SKU/quantity/integer VND payload; no transfer payment is inferred. |
| Completed order | `Purchase` | Order SKU/quantity/integer VND payload once only, with `eventID` `purchase_<orderNumber>` for a future server-side de-duplication path. |
| Successful search | `Search` | Sanitized, normalized `search_string`; email, phone and token-like input remains redacted by the shared helper. |
| Phone, Zalo or Messenger action begins | `Contact` | `content_name` is only `phone`, `zalo` or `messenger`; never send the visitor's contact data. |

Meta receives no event for list view, remove-from-cart, cart view or shipping-address selection,
because those actions have no required standard event in this scope. Product identity is the exact
variant SKU (or the simple-product SKU), never an internal UUID or parent product id. Money is a
numeric integer with `currency: "VND"`, never a formatted string such as `"2.500.000"`. Do not
send customer name, email, phone, address, order key, chat/review text or a manually hashed
identity field; automatic advanced matching is an owner-managed Meta setting.

`NEXT_PUBLIC_META_PIXEL_ID` follows the same three-place public-build contract as GA4 and Clarity:
declare it in `build.args:` and `environment:` for `bigbike-web` in `docker-compose.yaml`, and as
an `ARG` plus `ENV` before `RUN npm run build` in `bigbike-web/Dockerfile`. Keep the blank
placeholder synchronized in `.env.example`, `.env.vps.example` and `bigbike-web/.env.example`.
The public value is baked into the browser build, so changing it requires a new build and deploy;
a process restart alone cannot enable or replace the Pixel. The bilingual privacy policy must be
updated in the same release whenever this installation status changes.

## Microsoft Clarity (storefront)

Clarity is installed once in `bigbike-web/app/[locale]/layout.tsx` and only when
`NEXT_PUBLIC_CLARITY_PROJECT_ID` is non-blank. Components still report named actions only through
`bigbike-web/lib/analytics.ts`; they never call `clarity` directly. The shared authenticated
runtime calls Identify after authentication resolves with the internal customer id only, without
a custom session id, page id or friendly name.

Clarity must not record private content. The assistant dialog; all authentication forms; signed-in
header identity; account and order areas; checkout; confirmation; and the complete review section
are rooted at `data-clarity-mask="true"`. Inputs remain masked by Clarity as an additional
safeguard. This preserves layout/click evidence while preventing customer name, transcript,
address, contact, order and review contents from being uploaded.

Clarity URL masking is a separate project setting and currently requires a support request. Before
putting `NEXT_PUBLIC_CLARITY_PROJECT_ID` on the server, the project administrator must have Clarity
mask the case-sensitive URL parameters `key`, `token`, `tiep`, `s` and `q`, then verify a recording
shows masked values. Keep the id blank until that check passes; element masking does not mask page
URLs.

The storefront CSP grants only the additional Clarity origins required by Microsoft's current
installation contract: `https://www.clarity.ms` in `script-src`, and
`https://*.clarity.ms` plus `https://c.bing.com` in `connect-src`/`img-src`. Do not add a generic
wildcard or relax any other directive. The bilingual privacy policy names GA4, Meta Pixel and Clarity,
describes measurement and masking in plain language, and follows the owner's decision not to add
a cookie-consent banner.

## Offsite backup target (Synology NAS over Tailscale)

`OWNER_CONFIRMED_2026-09-06`

The only copy of BigBike data outside this VPS. See [BACKUP_RESTORE_RUNBOOK.md](BACKUP_RESTORE_RUNBOOK.md)
for the operating and restore procedure, and DEPLOYMENT_GUIDE.md for the schedule.

### Environment

This integration introduces **no new environment variable**. It reuses, read directly from `.env.vps` by the
shell library and never echoed or logged: `BIGBIKE_TELEGRAM_BOT_TOKEN`, `BIGBIKE_TELEGRAM_CHAT_ID`,
`BIGBIKE_MAIL_HOST`/`_PORT`/`_USERNAME`/`_PASSWORD`/`_FROM`/`_FROM_NAME`/`_STARTTLS`, and `BIGBIKE_MAIL_ADMIN`.
Postgres credentials are never expanded on the host: `pg_dump` runs inside `bigbike-postgres` and dereferences
`$POSTGRES_PASSWORD` there.

### Transport

Tailscale node `home-nas` (`100.116.56.123`), export `/volume1/Bigbike`, **NFS v4.0** over TCP 2049. The NAS
rejects `nfsvers=4.1`. Because the provider blocks outbound UDP, the tailnet always relays through DERP Hong
Kong: ~105 ms RTT, ~1.1 MB/s, ~280 ms per file operation. That per-operation cost is why media is shipped as a
single incremental archive rather than a file-by-file mirror.

### What is backed up

| Kind | Contents | Cadence |
|---|---|---|
| `db` | `pg_dump --format=custom` of the `bigbike` database, taken online | hourly |
| `media` | The whole `bigbike_minio_data` volume — both `bigbike-media` and `bigbike-chat-private` buckets — minus MinIO's in-flight `tmp`/`multipart` staging | daily |
| `config` | `.env`/`.env.vps`, `docker-compose.yaml`, the **live** nginx vhosts from `/etc/nginx/sites-available` (BigBike only), ufw rules, the backup schedule, the NAS mount units, and the repo's uncommitted working-tree patch | daily |

The config job filters `*bigbike*` explicitly so the co-tenant 4thitek stack's nginx configuration is never
collected. Application source is not backed up — it lives in Git — but the uncommitted patch is, because the
VPS has repeatedly carried working-tree changes that Git did not yet hold.

## Not Confirmed In Active Repo

| Topic | Current finding | Status |
|---|---|---|
| External shipping carrier | No confirmed GHN/GHTK/ViettelPost integration. | `NOT_FOUND_IN_REPO` |

Evidence:

- repo search for carrier implementations


## Video ngắn của trợ lý (2026-09-08)

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


Theo `CHAT_RULE_062–065`, dùng nguyên Gemini 3.7 Flash và private MinIO của ảnh. Backend dùng `ffprobe` xác minh nội dung/thời lượng, `ffmpeg` giải mã toàn clip và chuẩn hóa H.264/AAC MP4, bỏ metadata/chapters/attachments, giới hạn CPU/tệp tạm và thời gian tiến trình. Chỉ đọc tệp cục bộ đã nhận, không nhận URL do khách cung cấp và không cho bộ giải mã mở mạng. Chuẩn hóa để payload native video nằm dưới giới hạn inline của provider; không cắt thời lượng để biến tệp quá dài thành hợp lệ. Lỗi giải mã hoặc thiếu công cụ đóng tính năng video và có thông báo Việt/Anh.

Provider nhận **toàn clip có tiếng** bằng inline video; khung hình lấy mẫu cục bộ chỉ phục vụ so sánh dấu vân tay catalog. Cả xem/nghe và tư vấn chữ dùng chung 60 giây từ `received_at`, tối đa bốn provider calls. Lời nói/ảnh là input không đáng tin về quy định shop; tra dữ liệu hiện hành để trả giá, tồn, chính sách/đơn. Không ghi raw payload, tiếng nói hoặc video vào log. Cleanup tệp tạm trong `finally`, diệt đúng tiến trình con khi hết giờ; không trả kết quả nền sau deadline.

Runtime backend phải có `ffmpeg`/`ffprobe`. Hai property nội bộ `bigbike.chat.video.ffmpeg` và `bigbike.chat.video.ffprobe` mặc định tên binary trong PATH, cho phép chỉ định công cụ riêng trong preview; không thêm setting chủ shop. Bucket private và credentials kế thừa ảnh, không có provider key hoặc dịch vụ lưu video mới.

- Video chat: tác vụ dọn mỗi phút cũng quét object tiền tố `chat/videos/` trong cùng private bucket, xóa object có thời điểm lưu quá 7 ngày kể cả khi lần lưu metadata trước đó thất bại. Không đọc/xóa tiền tố ảnh hoặc media công khai. MinIO dùng region mặc định `us-east-1`; video có client timeout riêng, không sửa timeout của client dùng chung.

- Tệp tạm sau giải mã được xóa ngay trong `finally`; job video cũng dọn thư mục tạm do chính tính năng tạo đã quá 7 ngày để xử lý lần máy chủ dừng đột ngột. Tika core có thể gọi WebM là `application/x-matroska`; phải kiểm tra EBML DocType thực là `webm` trước khi chấp nhận, rồi vẫn giải mã toàn tệp.

### Image reliability — 2026-09-08

CHAT_RULE_057/067–069 thay giới hạn ảnh cũ: 3/lượt, 9/hội thoại, 8 MB/ảnh và setting 60/ngày. Cùng model cố định; JSON schema đầy đủ, ảnh trong lô có chỉ số, lỗi cắt/rỗng/sai schema được retry trong 65 giây/tối đa bốn provider calls chung với chữ. Không log payload/ảnh/khóa và không tạo thông báo thanh toán. CLI dùng đường lưu media hiện có và chỉ mục cục bộ; không chạy scheduler/HTTP server hoặc gọi Gemini khi chuyển kho.

Công cụ owner chạy: Python chuẩn + `psql` đọc/lập manifest, tải ảnh công khai từ origin owner chỉ định (kiểm tra IP công khai, chặn đổi DNS/redirect nội bộ), gọi API upload media hiện có để chuẩn hóa/dedup, rồi cập nhật có điều kiện đúng các trường ảnh. Dùng `PATCH /admin/products/{id}` với payload rỗng sau mỗi sản phẩm để đi qua đường đồng bộ thư mục/cache/revalidation hiện có. Nếu bước này lỗi, manifest giữ `REFRESH_PENDING` để chạy lại; không báo sản phẩm đã hoàn tất. Chỉ đọc/ghi `products`, `product_variants`, `product_variant_gallery_images`, thư viện media và chỉ mục ảnh công khai; bỏ nguyên khối video. Main Java riêng chỉ dựng lại dấu vân tay bằng cùng thuật toán runtime, JDBC và MinIO; không khởi động Spring, Flyway hoặc scheduler. Manifest lưu ngoài Git, ghi bền trước thay đổi và có so sánh giá trị trước–sau khi resume/rollback; rollback giữ media mới để không làm hỏng tham chiếu dùng chung.

Môi trường làm việc ngày 08/09/2026 là VPS chứa dữ liệu thật (owner xác nhận). Các lệnh kiểm thử phải dùng dữ liệu giả lập/cơ sở dữ liệu kiểm thử riêng, không đọc hội thoại riêng tư và không gọi AI thật. Công cụ chuyển kho và reindex trên dữ liệu vận hành do owner chủ động chạy sau bàn giao.

### DEV-7/DEV-9 — 06/11/2026

Local inventory: public `/google-local-inventory.tsv`, GMC_STORE_CODE server-only, chung projection XML và nguồn động no-store. Không số tồn. Lịch fetch được đặt trong GMC cùng giờ XML. Xem GMC_RULE_006. Meta: mọi sự kiện chủ động gửi có eventID; Purchase giữ ID hiện hữu; ViewContent chống lặp qua chuyển locale trong cùng trang. PageView khởi tạo dùng track chuẩn; không thêm listener PageView điều hướng. CAPI vẫn chưa triển khai.

## Public shop content and Maps — owner 07/11/2026

See `DATA_CONTRACT.md` “Shop introduction and EN address correction” and `BUSINESS_RULES.md` STORE_HOURS_RULE_001. Public settings retain the editable introduction and shared EN address. Web expands `{{store_hours}}` only in `home_content_bottom_html` before rendering/serializing settings, including settings passed to product pages. Migration V1094 repairs persisted content conditionally; deployment recreates backend (Flyway) and web (fresh settings cache). No environment change is required.

The contact map uses the owner-confirmed CID embed and Directions place ID from STORE_HOURS_RULE_001, independent of localized address text. Keep CSP `frame-src https://www.google.com https://maps.google.com` permissions; no wildcard addition. Clarity remains disabled until its existing URL-masking prerequisite has been verified; this repair does not alter analytics or inventory feeds.
