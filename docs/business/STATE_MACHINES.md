# BigBike State Machines

## 1. Document Purpose

File này mô tả vòng đời trạng thái của các entity quan trọng trong BigBike. Mục tiêu là giúp business user, PM, BA, tester, developer mới và AI agent hiểu entity nào có trạng thái, trạng thái nào được phép chuyển, transition nào bị cấm, actor nào được chuyển, side effect sau transition là gì, và backend có enforce hay chưa.

File này dùng để tránh các lỗi kiểu:

- Product `DRAFT` hiển thị public.
- Order `COMPLETED` quay lại `PENDING` như chưa có chuyện gì xảy ra.
- Payment `PAID` được chuyển lại `UNPAID` tùy hứng.
- Admin tự deactivate hoặc tự hạ quyền Super Admin cuối cùng.

State transition ảnh hưởng dữ liệu, trạng thái, inventory, payment, permission hoặc public visibility phải được backend enforce. Frontend chỉ được hỗ trợ UX bằng badge/button/hide/disable action, không được là nguồn enforce cuối cùng.

Giới hạn:

- Không phải API contract.
- Không phải database schema.
- Không phải permission matrix chi tiết.
- Không nhồi request/response API.
- Không nhồi full entity/model fields.
- Không chứa secret, token, password, private key hoặc env value nhạy cảm.
- Không khẳng định production-ready nếu chưa có build/test/runtime evidence hiện tại.

File này liên quan trực tiếp đến:

- `BUSINESS_RULES.md`
- `ACCEPTANCE_CRITERIA.md`
- `TESTING_GUIDE.md`
- `TRACEABILITY_MATRIX.md`
- `PERMISSION_MATRIX.md`

## 2. State Machine Status Labels

| Label | Meaning |
|---|---|
| `CONFIRMED_BACKEND_ENFORCED` | Backend/service/validation enforce transition rõ. |
| `CONFIRMED_BY_TEST` | Có test kiểm tra transition. |
| `STATUS_ONLY` | Chỉ thấy status/enum/schema, chưa thấy transition logic rõ. |
| `FRONTEND_ONLY` | Chỉ thấy UI hide/disable/action theo status, chưa thấy backend enforce. |
| `DOCUMENTED_NOT_ENFORCED` | Docs có nói nhưng code chưa thấy enforce. |
| `INFERRED_FROM_STRUCTURE` | Suy luận từ route/folder/API/status enum nhưng chưa đủ evidence. |
| `NEEDS_VERIFICATION` | Cần kiểm tra thêm bằng code review sâu hơn, build/test/runtime hoặc business confirmation. |
| `NOT_FOUND_IN_REPO` | Chưa thấy trong repo hiện tại. |
| `CONFLICTING_EVIDENCE` | Code/docs có dấu hiệu mâu thuẫn. |
| `MISSING_TEST_COVERAGE` | Có transition/rule code evidence nhưng chưa thấy test trực tiếp trong audit này. |

## 3. Entity State Machine Summary

| Entity | State Field | States Found | Main Transitions | Enforcement | Status | Evidence |
|---|---|---|---|---|---|---|
| Product | `publishStatus` | `DRAFT`, `PUBLISHED`, `TRASH` | Controlled publish transitions (DRAFT ↔ PUBLISHED allowed both directions); soft-delete sequences `PUBLISHED → DRAFT → TRASH` in one request; restore `TRASH -> DRAFT`. Legacy values `HIDDEN`, `ARCHIVED`, `PENDING`, `PRIVATE` all migrated to `DRAFT` (V324). | Backend validator | `CONFIRMED_BACKEND_ENFORCED` | `PublishStatus.java`, `AdminMutationValidators.java`, `ProductMutationService.java`, `CatalogReadService.java` |
| Category | `deleted` + `isVisible` | `deleted`: `false`, `true`; `isVisible`: `true`, `false` | `deleted` is the independent Trash lifecycle; `isVisible` independently controls storefront display. Soft-delete/restore cascade the tree; hiding is rejected when a direct child remains visible. | Backend service | `CONFIRMED_BACKEND_ENFORCED` | `CategoryMutationService.java`, `CatalogReadService.java` |
| Brand | `visible` | `true`, `false` | Delete sets visible false; public only visible. | Backend service | `CONFIRMED_BACKEND_ENFORCED` for visibility; no full transition map | `BrandMutationService.java`, `CatalogReadService.java` |
| Order | `status` | `PENDING`, `PROCESSING`, `COMPLETED`, `CANCELLED` | Một state machine duy nhất; không còn shipment-tracking metadata (đã gỡ bỏ 2026-07-23). | Backend service | `CONFIRMED_BACKEND_ENFORCED` | `AdminOrderService.java`, `CheckoutService.java` |
| Payment record | `status` on Payment | `PENDING`, `SUCCEEDED`, `FAILED`, `CANCELLED` | New checkout creates COD snapshots and exposes no receipt action. The same vocabulary and method names remain readable on historical payment records. | Backend service + DB constraint | `STATUS_ONLY` | `CheckoutService.java`, `WordPressOrderMapper.java`, payment persistence |
| Inventory / Stock | `stockState`, availability flag | `IN_STOCK`, `OUT_OF_STOCK` | `stockState` mirrors the boolean availability toggle (V261). New variants default available; a new no-variant product defaults `IN_STOCK` unless admin marks it Hết. Selling/cancelling does not change availability. | Backend policy/service | `CONFIRMED_BACKEND_ENFORCED` | `ProductStockState.java`, `InventoryPolicyService.java`, `ProductMutationService.java`, `CheckoutService.java`, `BUSINESS_RULES.md` STOCK_RULE_001–009 |
| Admin User | `status`, `role` | Status: `INVITED`, `ACTIVE`, `DISABLED`, `SUSPENDED`; Roles: `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `SHOP_MANAGER` (built-in, V211) + custom roles. New users start `INVITED` (no password) and become `ACTIVE` on accepting an email invite. | Status/role update validation; self-deactivation and Super Admin demotion guardrails; invite token lifecycle. | Backend service | `CONFIRMED_BACKEND_ENFORCED` | `AdminAdminUsersService.java`, `AdminInviteService.java`, `SecurityConfig.java` |
| Content Article | `publishStatus` | Same `PublishStatus` enum; active values: `DRAFT`, `PUBLISHED`, `TRASH`; legacy `HIDDEN`/`ARCHIVED`/`PENDING`/`PRIVATE` all migrated to `DRAFT` (V324). | Publish transitions enforced on update (DRAFT ↔ PUBLISHED both directions); delete sequences `PUBLISHED → DRAFT → TRASH` in one request (soft-delete, restore `TRASH` → `DRAFT`). | Backend service | `CONFIRMED_BACKEND_ENFORCED`; public filtering `CONFIRMED_FROM_CODE` (2026-08-06) | `AdminContentController.java`, `AdminContentMutationService.java`, `AdminMutationValidators.java` |
| Media | `status` | `ACTIVE`, `INACTIVE`, `DELETED` | Upload creates `ACTIVE`; update validates allowed statuses; soft-delete sets `DELETED`; restore sets `ACTIVE`; hard-delete removes row/object. | Backend service | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java` |
| Review | `status` | `PENDING`, `APPROVED`, `SPAM`, `TRASH` | New public review starts `PENDING`; moderation follows the controlled graph in §15A; `TRASH` is restorable and permanent deletion is a separate Super Admin action. An automatic moderator may additionally drive `PENDING → SPAM\|TRASH` (never `APPROVED`) — §15A "Automatic moderation actor". | Backend service + optimistic version | `OWNER_CONFIRMED_2026-08-08` | `BUSINESS_RULES.md` `REVIEW_RULE_009`/`010`/`012`, `AdminReviewService.java` |
| Notification | `admin_notification_reads.lastReadAt` per admin | Shared notification backlog + per-admin read/unread state. Response `isRead` and exact `unreadCount` are derived for the caller; legacy shared `admin_notifications.is_read` is removed. | `mark-all-read` advances only the caller's high-water mark; the daily retention job removes only rows older than six months and never changes read markers. | Backend service + scheduled retention | `CONFIRMED_FROM_CODE` | `AdminNotificationService.java`, `AdminNotificationRetentionCleanupService.java`, `AdminNotificationController.java`, `V339__admin_notification_per_admin_read_state.sql`, `V1067__admin_notification_retention_and_remove_legacy_read_state.sql`, `AdminNotificationServiceTest.java` |
| Chat customer contact | `chat_conversations.status` / direct-contact actions | `AI_ACTIVE`, `CLOSED` | Khách nhận tư vấn AI; khi cần tự mở Hotline/Zalo/Messenger. Không tạo hàng chờ, không có trạng thái nhân viên. | Backend action allowlist + conversation ownership | `OWNER_CONFIRMED_2026-08-30` | `CHAT_RULE_008`, `011`, `040`, `045`–`047`, V1070 |
| Settings | No lifecycle state confirmed | Public/private behavior exists in docs/controllers; no state machine confirmed. | N/A | `STATUS_ONLY` / `NEEDS_VERIFICATION` | `AdminSettingsController`, `PublicSettingsController`, `PHASE_1J...` |

## 4. Product State Machine

### Purpose

Product state machine kiểm soát vòng đời public/internal của sản phẩm: từ draft, publish, hide/archive/trash và khả năng hiển thị ngoài public web.

### Trạng thái ngừng bán (orthogonal flag, 2026-08-13)

`discontinued` **không phải** một giá trị mới của `publishStatus` và không tạo
transition mới trong đồ thị bên dưới. Đây là cờ độc lập, mặc định `false`;
chỉ sản phẩm `PUBLISHED` có thể được giữ công khai với `discontinued = true`.
Sản phẩm ngừng bán vẫn mở được tại URL lịch sử `/sp/{slug}.html` để phục vụ
SEO và thông tin tham khảo, nhưng bị loại khỏi catalog/search/facet/sitemap/feed,
không được checkout và không render nút mua. `PUBLISHED + discontinued = true`
không được tạo URL `/product/` canonical mới. Đặt lại `discontinued = false`
không tự thay đổi `publishStatus`.

Trang lịch sử này là một trạng thái trình bày độc lập của web, không phải một
trạng thái mới trong database: registry giữ tên cũ và bản dịch, nhãn “ngừng bán”,
canonical chính URL `/sp/`, cùng 4–8 gợi ý đang bán khi nguồn hàng phù hợp có đủ.
Từ quyết định owner ngày 18/08/2026, gợi ý được xếp ưu tiên theo thương hiệu
trùng, sau đó theo kiểu hàng suy ra từ tên (ví dụ áo với áo, quần với quần,
găng với găng), rồi mới bổ sung hàng khác trong nhóm; nếu nhóm không còn hàng
đang bán thì dùng nhóm cha hoặc thứ tự bán chạy hiện hành. Trang có thể bỏ khung
ảnh hoàn toàn khi không có ảnh, giữ breadcrumb đủ cây nhóm hàng, link thương hiệu/
nhóm hàng, dải cam kết, nút Zalo và cảnh báo an toàn ở cuối trang. Theo quyết định
owner ngày 20/08/2026, trang không còn ô tìm kiếm cuối trang.
Đây là quyết định hiển thị mới, không phải khôi phục bố cục lịch sử cũ.
Nếu registry không có bản ghi tương ứng, sản phẩm vẫn tuân thủ đường đọc
`PUBLISHED`/`TRASH` thông thường; không được tự dựng tên hoặc đích mới.

Với `PUBLISHED + discontinued = true`, `/sp/{slug}.html` giữ nguyên URL lịch sử
nhưng render toàn bộ nội dung PDP hiện có (gallery, mô tả, thông số, FAQ, video,
đánh giá và các phần nội dung khác). Chỉ vùng giá/mua được thay bằng khối trạng
thái ở đầu trang; cả thanh mua hàng dính đáy và mọi đường thêm giỏ đều không được
render. Quyết định này của owner ngày 18/08/2026 không tạo URL mới và không sửa
dữ liệu sản phẩm.

### State Field

`publishStatus`

### States

Active states (dùng trong admin):

- `DRAFT`
- `PUBLISHED`
- `TRASH`

Legacy values (còn trong enum cho backward compat với dữ liệu cũ, không được phép set qua admin API — bị chặn với `RESERVED_PUBLISH_STATUS` khi dùng làm transition target):

- `HIDDEN` → đã migrate sang `DRAFT` (V324, 2026-07-07). Trước đó `HIDDEN` từng là active state, và trước nữa là đích migrate của `ARCHIVED` (V87) — nay đơn giản hoá về đúng 1 đích.
- `ARCHIVED` → đã migrate sang `DRAFT` (trước V324 từng migrate sang `HIDDEN`)
- `PENDING` → đã migrate sang `DRAFT`
- `PRIVATE` → đã migrate sang `DRAFT`

### Initial State

- `POST /api/v1/admin/products` chỉ tạo `DRAFT`. Payload không được dùng để
  xuất bản ngay.
- Xuất bản là thao tác riêng với lưu nội dung, được kích hoạt từ Product List
  hoặc Product Detail qua `PATCH /api/v1/admin/products/{id}/publish`.

### Terminal States

- `TRASH`: soft-delete state.

Không khẳng định terminal tuyệt đối vì code cho phép `TRASH -> DRAFT`.

### Live preview (không đổi state)

Admin live preview (`POST /api/v1/admin/products/preview`) render nội dung nháp đang nhập bằng template storefront thật, nhưng **không** đổi `publishStatus`, **không** lưu, và **không** expose sản phẩm ra public. Preview đi qua phiên đăng nhập admin (`products.update`) — không qua public read path; public vẫn chỉ trả `PUBLISHED`. Đây là cách hợp lệ để xem một bản `DRAFT` mà vẫn giữ đúng anti-goal "Product `DRAFT` hiển thị public" ở đầu file.

### Allowed Transitions

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| `DRAFT` | `PUBLISHED` | Admin / role có `products.update` | Chỉ qua endpoint `/publish`; sản phẩm đạt publish-readiness, gồm danh mục/thương hiệu thật thay vì placeholder. | Product có thể public nếu public read filter trả `PUBLISHED`. | `CONFIRMED_BACKEND_ENFORCED` | `PRODUCT_RULE_005`, `PRODUCT_RULE_009`, `PRODUCT_RULE_010`, `AdminMutationValidators.java`, `ProductMutationService.java` |
| `DRAFT` | `TRASH` | Admin / role có `products.update` | Product exists. | Soft-delete. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java`, `ProductMutationService.java` |
| `PUBLISHED` | `DRAFT` | Admin / role có `products.update` | Chỉ qua endpoint `/publish`. | Product bị loại khỏi public vì public chỉ trả `PUBLISHED`. Cho phép trực tiếp từ 2026-07-07 (trước đó phải qua `HIDDEN`). | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java`, `CatalogReadService.java` |
| `PUBLISHED` | `TRASH` | Admin / role có `products.update` | Product exists. | Soft-delete: service tự sequence `PUBLISHED → DRAFT → TRASH` trong cùng transaction/request — admin chỉ thấy 1 click, không có bước trung gian hiển thị. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java`, `ProductMutationService.java` |
| `TRASH` | `DRAFT` | Admin / role có `products.update` | Product in trash. | Restore into draft. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java` |
| `HIDDEN` / `ARCHIVED` / `PENDING` / `PRIVATE` (legacy source) | `DRAFT` | Admin / role có `products.update` | Product exists (residual pre-migration record). | Escape path duy nhất về active state. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java` |
| `HIDDEN` / `ARCHIVED` / `PENDING` / `PRIVATE` (legacy source) | `TRASH` | Admin / role có `products.update` | Product exists (residual pre-migration record). | Soft-delete vẫn hoạt động bất kể trạng thái legacy hiện tại. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java` |

### Forbidden Transitions

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| `DRAFT` | `PUBLISHED` qua `POST`/`PATCH` upsert | Upsert chỉ lưu nội dung; xuất bản phải qua endpoint `/publish`, dù action được kích hoạt từ Product List hay Product Detail. | Backend rejects. | `PRODUCT_RULE_005`, `AdminMutationValidators.java`, `ProductMutationService.java` |
| `DRAFT` | `DRAFT` qua update | Lưu nội dung, không phải transition. | Backend giữ nguyên `DRAFT`. | `ProductMutationService.java` |
| `PUBLISHED` | `PUBLISHED` qua update | Lưu nội dung đã xuất bản, không phải transition. | Backend giữ nguyên `PUBLISHED`. | `ProductMutationService.java` |
| any | `HIDDEN` / `ARCHIVED` / `PENDING` / `PRIVATE` | Legacy values, không được set qua admin API (kể cả `HIDDEN`, từ 2026-07-07). | Backend rejects với `RESERVED_PUBLISH_STATUS`. | `AdminMutationValidators.java` |
| `TRASH` | anything except `DRAFT` | Restore từ trash chỉ được về DRAFT. | Backend rejects. | `AdminMutationValidators.java` |
| any state | same state | No-op; không phải transition. | Backend không báo lỗi. | `AdminMutationValidators.java` |

### Frontend Behavior

- Product Detail vẫn có nút Lưu chỉ để lưu nội dung, đồng thời có action riêng
  để chuyển `DRAFT ↔ PUBLISHED` qua endpoint `/publish`; action không xuất hiện
  cho `TRASH`.
- Product List và Product Detail dùng chung `getPublishReadiness` và
  `PublishChecklistModal` cho `DRAFT → PUBLISHED`. Còn blocker bắt buộc thì
  không được publish.
- `PUBLISHED → DRAFT` trên Product Detail phải có xác nhận rõ ràng và không cần
  checklist.
- Product Detail khóa action đổi trạng thái khi form còn dirty; người dùng phải
  lưu nội dung trước. Sau thành công, badge/action cập nhật tại chỗ, không điều
  hướng và không tải lại toàn trang.
- Người chỉ có `products.read` xem được danh sách/chi tiết nhưng không thấy
  mutation controls.
- Public web visibility is backend-enforced by `CatalogReadService`, not just UI.

### Backend Enforcement

- Transition validation is centralized in `AdminMutationValidators.validatePublishTransition`.
- Product create/update/publish-status methods call the validator through `ProductMutationService`.
- Public product read filters `PUBLISHED` in `CatalogReadService`; public list/search/facet
  additionally filters `discontinued = false`. Direct detail reads may return a
  discontinued `PUBLISHED` product only for the legacy `/sp/{slug}.html` page.

### Test Coverage

- Backend transition tests cover create/update status retention, publish and
  unpublish through the dedicated action, reserved-state rejection, trash and
  restore.
- Product List/Detail screen tests cover cả hai nơi kích hoạt publish action,
  checklist blocker, xác nhận unpublish, dirty-form guard, cập nhật badge tại
  chỗ và read-only behavior.
- Status: `CONFIRMED_TEST_COVERAGE`.

### Needs Verification

- DB constraints still accept some removed legacy enum values; runtime validation
  rejects them. Tightening those constraints requires a dedicated data migration
  audit.

## 5. Category / Brand State Machine

### Purpose

Category and Brand control their visibility and deletion lifecycles via boolean state flags: `deleted` (Category) and `isVisible` (Brand). Both support a soft-delete (Trash) mechanism, restore capability, and permanent hard-deletion.

### State Field

- Category: `deleted` (boolean, `true` is in Trash) and `isVisible` (boolean, controls storefront display)
- Brand: `isVisible` (boolean, `false` means in Trash)

### States

Category:
- `deleted = false` (Active/Normal)
- `deleted = true` (Trash)

Brand:
- `isVisible = true` (Active/Normal)
- `isVisible = false` (Trash / Hidden)

### Initial State

- Category: `deleted = false`
- Brand: `isVisible = true`

### Brand homepage attribute (not a state)

Brand `showOnHomepage` is an independent boolean attribute, defaulting to `true`. It controls only placement in the homepage brand carousel. Setting it to `false` does not move the Brand to Trash and does not affect the Brand list/detail page, catalog facets, or embedded product brand. It is not an allowed transition in this state machine and does not change the `isVisible` soft-delete/restore transitions above.

Evidence: `BrandEntity.showOnHomepage`, migration `V349__add_brand_show_on_homepage.sql`, `CatalogReadService.listBrands`, `CatalogController`, and `bigbike-web/app/page.tsx`.

### Category homepage attribute (not a state)

Category `showOnHomepage` is an independent boolean placement attribute. It defaults to `false` for a new Category and does not alter `isVisible`, `deleted`, the parent tree, or product relations. The create form omits this field while it remains at the default; an explicit enabled value is persisted. It is not a lifecycle transition.

Evidence: `CategoryEntity.showOnHomepage`, `UpsertCategoryRequest.showOnHomepage`, `CategoryMutationService.applyCategoryPatch`, and `BUSINESS_RULES.md` `CATEGORY_RULE_007`.

### Allowed Transitions

| Entity | From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|---|
| Category | `deleted = false` | `deleted = true` | Admin / role có `catalog.update` | Category exists; is not "Chưa phân loại" system category. | Category and all its descendants are marked `deleted = true` (Trash). Products in it are NOT reassigned yet. | `CONFIRMED_BACKEND_ENFORCED` | `CategoryMutationService.java` |
| Category | `deleted = true` | `deleted = false` | Admin / role có `catalog.update` | Category exists and is not the system Category `uncategorized`. | Category and all its descendants are restored to `deleted = false` (Active). | `CONFIRMED_BACKEND_ENFORCED` | `CategoryMutationService.java` |
| Category | `deleted = true` | `DELETED` (physical) | Admin / role có `catalog.update` | Category is in Trash (`deleted = true`); is not "Chưa phân loại". | Category and descendants are physically deleted; only their product links are removed. Products with no remaining category receive `uncategorized`. | `CONFIRMED_BACKEND_ENFORCED` | `CategoryMutationService.java` |
| Brand | `isVisible = true` | `isVisible = false` | Admin / role có `catalog.update` | Brand exists. | Brand is soft-deleted (sent to Trash). Storefront hides it. | `CONFIRMED_BACKEND_ENFORCED` | `BrandMutationService.java` |
| Brand | `isVisible = false` | `isVisible = true` | Admin / role có `catalog.update` | Brand exists. | Brand is restored. Storefront shows it. | `CONFIRMED_BACKEND_ENFORCED` | `BrandMutationService.java` |
| Brand | `isVisible = false` | `DELETED` (physical) | Admin / role có `catalog.update` | Brand is in Trash (`isVisible = false`) and is not the system Brand `uncategorized-brand`. | Brand is physically deleted. All linked products are reassigned to the system Brand `uncategorized-brand`; the API returns `reassignedProductCount`. | `CONFIRMED_BACKEND_ENFORCED` | `BrandMutationService.java`, `ProductJpaRepository.java` |

### Forbidden Transitions

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| Category parentId | self/circular parent | Would corrupt tree. | Backend validation rejects. | `CategoryMutationService.java` |
| "Chưa phân loại" | `deleted = true` | System category cannot be soft-deleted. | Backend rejects (409). | `CategoryMutationService.java` |
| "Chưa phân loại" | `deleted = false` via restore | System category cannot be restored or otherwise written. | Backend rejects (409). | `CategoryMutationService.java` |
| "Chưa phân loại" | `DELETED` (physical) | System category cannot be physically deleted. | Backend rejects (409). | `CategoryMutationService.java` |
| Category `deleted = false` | `DELETED` (physical) | Cannot permanently delete active category; must soft-delete first. | Backend rejects (409). | `CategoryMutationService.java` |
| Brand `isVisible = true` | `DELETED` (physical) | Cannot permanently delete active brand; must soft-delete first. | Backend rejects (409). | `BrandMutationService.java` |
| Brand `slug = uncategorized-brand` | Any mutation or deletion transition | System Brand is locked, permanently hidden, and excluded from the Brand admin list. | Backend rejects (409). | `BrandMutationService.java`, `AdminCatalogReadService.java` |

### Frontend Behavior

- Admin UI list views support a "Thùng rác" filter and present appropriate soft-delete, restore, and permanent delete buttons based on active tab state.

### Backend Enforcement

- Public reads in `CatalogReadService` filter out `deleted = true` categories and `isVisible = false` brands.
- Mutation service validates system locks and trash states before allowing mutations.

### Test Coverage

- Status: `MISSING_TEST_COVERAGE`.

### Needs Verification

- Automated tests coverage of the new soft-delete/restore/hard-delete lifecycle transitions.

## 6. Order State Machine

### Purpose

Order state machine kiểm soát vòng đời duy nhất của đơn hàng sau checkout: `PENDING → PROCESSING → COMPLETED`, với nhánh `CANCELLED` từ `PENDING` hoặc `PROCESSING`.

### State Field

`OrderEntity.status`

### States

From `AdminOrderService.ALLOWED_ORDER_STATUSES`:

- `PENDING`
- `PROCESSING`
- `COMPLETED`
- `CANCELLED`

(`ON_HOLD` is migrated to `PROCESSING`; old `FAILED`/`REFUNDED`/`SHIPPING` rows remain mapped to `CANCELLED`/`COMPLETED` respectively — see migration `V350`. There is no shipment-tracking metadata or second state axis.)

### Initial State

From checkout behavior:

- New checkout orders start at `PENDING` and use `COD` only. COD has no payment-status UI or receipt action; historical payment records remain readable.
- `PROCESSING → COMPLETED` is the shop's direct confirmation of successful delivery, including COD collection. There is no intermediate shipment hand-off step.

### Terminal States

- `CANCELLED`

`COMPLETED` is terminal in `ALLOWED_TRANSITIONS`.

### Allowed Transitions

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| `PENDING` | `PROCESSING` | Admin / `orders.write` | Order exists. | Audit log, status email, websocket event. | `CONFIRMED_BACKEND_ENFORCED` | `AdminOrderService.java` |
| `PROCESSING` | `COMPLETED` | Admin / `orders.write` | Delivery confirmed by the shop. | Sets `completedAt`, audit, notification, websocket. | `CONFIRMED_BACKEND_ENFORCED` | `AdminOrderService.java` |
| `PENDING` | `CANCELLED` | Admin / `orders.write` | Order exists, has not been processed, and request includes non-blank `cancelReason`. | Set `cancelledAt`, store `cancel_reason`, audit, notification, websocket. (No stock restore — availability is a manual boolean.) | `CONFIRMED_BACKEND_ENFORCED` | `AdminOrderService.java` |
| `PROCESSING` | `CANCELLED` | Admin / `orders.write` | Order exists, has not been completed, and request includes non-blank `cancelReason`. | Set `cancelledAt`, store `cancel_reason`, audit, notification, websocket. (No stock restore — availability is a manual boolean.) | `CONFIRMED_BACKEND_ENFORCED` | `AdminOrderService.java` |

### Forbidden Transitions

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| `COMPLETED` | any other status | `COMPLETED` is terminal in `ALLOWED_TRANSITIONS`. | Backend throws conflict. | `AdminOrderService.java` |
| `CANCELLED` | any other status | Terminal state, no outgoing transitions. | Backend throws conflict. | `AdminOrderService.java` |
| any status | unknown status | Not in `ALLOWED_ORDER_STATUSES`. | Backend validation error. | `AdminOrderService.java` |
| same status | same status | Idempotent no-op; returns current detail. | Backend no write. | `AdminOrderService.java` |
| active historical classification | any status mutation | Historical classification is an independent audit scope, not a new order status; owner requires the imported order snapshot to stay unchanged. | Backend throws `409 HISTORICAL_ORDER_READ_ONLY` before audit/email/notification/WebSocket writes. | `ORDER_RULE_013`, `ORDER_RULE_014` |

### Related Payment / Inventory / Shipping Impact

| Impact | Evidence | Status |
|---|---|---|
| ~~`CANCELLED` triggers stock restore.~~ **Removed (V261):** availability is a manual boolean, so cancelling an order no longer restores any quantity. Other side-effects (audit, notification, websocket) are unchanged. | `AdminOrderService.java` | `CONFIRMED_FROM_CODE` |
| `COMPLETED` sets `completedAt` if missing. | `AdminOrderService.java` | `CONFIRMED_BACKEND_ENFORCED` |
| `CANCELLED` sets `cancelledAt` if missing and stores required admin `cancelReason` in `orders.cancel_reason`. | `AdminOrderService.java` | `CONFIRMED_BACKEND_ENFORCED` |
| `PROCESSING → COMPLETED` is the shop's single direct delivery-confirmation transition; there is no shipment-tracking metadata to record. | `AdminOrderService.java` | `CONFIRMED_BACKEND_ENFORCED` |
| `listAllowedTransitions` returns only the next order-status actions. | `AdminOrderService.java` | `CONFIRMED_BACKEND_ENFORCED` |

### Frontend Behavior

- Admin service has `listAllowedTransitions` for UI to hide invalid transition buttons.
- An actively classified historical order returns no allowed transitions; admin shows the classification label/reason and a read-only banner in both list and detail.

### Backend Enforcement

- `ALLOWED_TRANSITIONS` map enforces transitions in `updateOrderStatus`.
- Active membership in an order-history batch is checked before same-status or normal transition handling, so historical rows cannot be changed through an idempotent-looking request.
- Unknown status is rejected.
- Same status is idempotent no-op.

### Test Coverage

- `Phase1HAdminOrderApiTest.processingAllowedTransitionsAreCancelledAndCompleted` and `.processingCanBeCancelledAndTerminalTransitionsStayBlocked` cover the allowed `PENDING -> PROCESSING -> COMPLETED` and `PENDING -> PROCESSING -> CANCELLED` paths, `cancelledAt`, audit logging, and terminal guards for both `CANCELLED` and `COMPLETED`.
- Historical-order regression covers empty allowed transitions plus `409 HISTORICAL_ORDER_READ_ONLY` with unchanged status, content and monetary fields.
- ~~Stock restore on cancel.~~ No longer applicable (V261) — availability is a manual boolean; cancel does not touch inventory.
- Status: `CONFIRMED_TEST_COVERAGE` for the order transition map and terminal-state guards; restore-impact covered by `QaBug2StockRestoreTest`.

### Needs Verification

- Fresh tests for every allowed and forbidden transition.
- Migration verification against the production order snapshot before applying V350.

## 7. Historical payment records — owner decision 2026-09-09

New orders do not enter a bank-transfer state machine. Existing payment rows keep the technical
status vocabulary `PENDING`, `SUCCEEDED`, `FAILED`, `CANCELLED` and remain read-only in order
history. The cutover changes only the two explicitly identified unconfirmed orders from
`BANK_TRANSFER` to `COD`; it does not mark them paid or rewrite any other order.

## 8. Shipping / Fulfillment State Machine — Removed

Shipping and fulfillment no longer have an independent state machine, and no longer have shipment-tracking metadata either. The `SHIPPING` order status and the `trackingNumber`, `shippingCarrier` and `shippedAt` fields were removed entirely from `OrderEntity` (owner decision 2026-07-23, migration `V350`). Delivery is tracked only as the order reaching `COMPLETED` — there is no separate metadata to capture a carrier hand-off.

## 9. Inventory / Stock State Machine

> **Serial-number tracking was removed (2026-06-23, V259).** There is no serial lifecycle state machine.
>
> **Inventory is a BOOLEAN availability toggle (2026-06-23, V261).** There is no tracked quantity. `stockState` is a two-state badge (`IN_STOCK` / `OUT_OF_STOCK`) that mirrors a per-variant / per-product availability flag the admin sets by hand. `LOW_STOCK` was removed from the enum (V279).

### Purpose

Availability is a boolean the admin sets by hand in the **product form**: a per-variant Còn/Hết switch (`product_variants.is_available`) and, for a no-variant product, a per-product Còn/Hết switch (persisted via `products.available`, renamed from `force_out_of_stock` in V342). `products.stock_state` / `product_variants.stock_state` are **derived** badges, re-computed on every save (`InventoryPolicyService.recomputeProductState`): a variant mirrors its own `is_available`; a product-with-variants is `IN_STOCK` when ANY variant is available; a no-variant product mirrors its product-level switch. No on-hand count is kept.

### State Field

- `stockState` (`IN_STOCK` / `OUT_OF_STOCK`).
- `product_variants.is_available` — the per-variant gate.
- Quantity columns (`quantity_on_hand` / `stock_quantity`) are **dormant** — not read for availability. The `stock_movements` ledger is no longer written for sales/restores.

### States

From `ProductStockState.java`:

- `IN_STOCK`
- `OUT_OF_STOCK`

### Initial State

- A new variant defaults to `is_available = true` (Còn hàng) in the product form; a new no-variant product defaults to `IN_STOCK` unless the admin flips its product-level switch to Hết. `stockState` is re-derived to match on save.
- The **product form** is the writer (`ProductMutationService` → `InventoryPolicyService.recomputeProductState`): per-variant switch for products with variants, per-product switch for no-variant products. The form never sends a `stockState` picker — the badge is always derived. The standalone availability endpoints were removed; no separate inventory write permission remains.

### Allowed Transitions

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| `OUT_OF_STOCK` | `IN_STOCK` | Admin / `products.update` | Save product form with the Còn/Hết switch ON (variant `is_available = true`, or no-variant product not forced out). | `stock_state` re-derived to `IN_STOCK`; product-with-variants re-aggregates from variants. | `CONFIRMED_BACKEND_ENFORCED` | `ProductMutationService.java`, `InventoryPolicyService.java` |
| `IN_STOCK` | `OUT_OF_STOCK` | Admin / `products.update` | Save product form with the Còn/Hết switch OFF (variant `is_available = false`, or no-variant product forced out). | `stock_state` re-derived to `OUT_OF_STOCK`; product-with-variants re-aggregates. | `CONFIRMED_BACKEND_ENFORCED` | `ProductMutationService.java`, `InventoryPolicyService.java` |

**No automatic transitions:** a sale or cancel does **not** change availability. There is no quantity decrement or restore.

### Forbidden Transitions / States

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| `OUT_OF_STOCK` variant | add-to-cart / checkout | Cannot buy an unavailable variant. | Backend rejects checkout (`isAvailable` gate). | `CheckoutService.java` |

> **No oversell guard by quantity.** Because availability is boolean and selling never decrements anything, the storefront keeps accepting orders for an available item even after it physically sells out. The admin must manually toggle it to "Hết hàng".

### Frontend Behavior

- The admin product form shows a "Còn hàng / Hết hàng" switch per variant, and a single product-level switch for no-variant products; the public buy-box badge shows the two states only.

### Backend Enforcement

- Availability flag is the gate; checkout validates `isAvailable` per variant before order creation.
- No stock recompute from quantity; no restore on cancel.

### Test Coverage

- Per-variant `isAvailable` checkout gate covered by checkout API tests.
- Availability-toggle transitions through the product form: `MISSING_TEST_COVERAGE` (targeted search). The former standalone inventory availability endpoints were removed and have no endpoint tests.

### Needs Verification

- Targeted end-to-end coverage for saving `available` / `variants[].isAvailable` through `products.update`.

## 10. Return / Refund State Machine

> **REMOVED (2026-06-23).** The Return (RMA) and Refund feature was deleted platform-wide: customer returns, the admin returns module, per-item inspection (V104), RMA stock-restore, and every refund flow no longer exist. The `returns` / `return_items` / `return_history` tables and the `REFUNDED` order/payment status were dropped; old `REFUNDED` orders were migrated to `CANCELLED`. There is no system-tracked return lifecycle. (Customer-facing return/exchange **policy text** is kept as a manual commitment — see `BUSINESS_RULES.md` "Returns And Refunds".)
>

## 11. User / Admin User State Machine

### Purpose

Admin user state machine kiểm soát internal account lifecycle và role safety guardrails.

### State Fields

- `AdminUserEntity.status`
- `AdminUserEntity.role`
- `AdminUserEntity.accessVersion` (security session epoch; not a business-facing role)

### States

From `AdminAdminUsersService.VALID_STATUSES`:

- `INVITED` — created via email invite, no password set yet, **cannot log in** until the invite is accepted.
- `ACTIVE`
- `DISABLED`
- `SUSPENDED`

Built-in system roles (2, after `V361__retain_two_system_roles.sql`):

- `SUPER_ADMIN`
- `ADMIN`

Custom role support exists through role repository/controller. Historical `EDITOR` and `SHOP_MANAGER` role records, when present, are custom roles and keep their assigned users and permissions.

### Initial State

- New admin user is created with `status = INVITED` and **no password** (an email invite with a set-password link is sent). Accepting the invite (setting a password) transitions the account to `ACTIVE`. Login is blocked for any non-`ACTIVE` account and for any account without a password hash.

### Terminal States

- No terminal status confirmed. `DISABLED` and `SUSPENDED` can likely be changed back through update if allowed, but exact transition restrictions are minimal.

### Allowed Transitions

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| N/A | `INVITED` | Admin / `admin-users.write` | Valid email, displayName, role. No password supplied. | Admin user created without password; invite token generated; invite email sent. | `CONFIRMED_BACKEND_ENFORCED` | `AdminAdminUsersService.java`, `AdminInviteService.java` |
| `INVITED` | `ACTIVE` | Invitee (public, token-gated) | Valid non-expired, unused invite token; password >= 8. | Password set; status → `ACTIVE`; invite token consumed. | `CONFIRMED_BACKEND_ENFORCED` | `AdminInviteService.acceptInvite` |
| `ACTIVE` | `DISABLED` | Admin / `admin-users.write` | Target is not actor themself. | Status updated; audit log; after commit revoke that account's refresh sessions, increment `accessVersion`, and notify active tabs/devices to sign in again. | `OWNER_CONFIRMED_2026-07-31` | `AdminAdminUsersService.java`, `AdminAccessChangeService.java` |
| `ACTIVE` | `SUSPENDED` | Admin / `admin-users.write` | Target is not actor themself. | Status updated; audit log; after commit revoke that account's refresh sessions, increment `accessVersion`, and notify active tabs/devices to sign in again. | `OWNER_CONFIRMED_2026-07-31` | `AdminAdminUsersService.java`, `AdminAccessChangeService.java` |
| `DISABLED` | `ACTIVE` | Admin / `admin-users.write` | Valid target user. | Status updated; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminAdminUsersService.java` |
| `SUSPENDED` | `ACTIVE` | Admin / `admin-users.write` | Valid target user. | Status updated; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminAdminUsersService.java` |
| any valid role | another valid role | Admin / `admin-users.write` | New role built-in or custom; Super Admin guardrails pass. | Role updated; audit log; after commit notify every active session to reload its current profile/permissions without logging out. | `OWNER_CONFIRMED_2026-07-31` | `AdminAdminUsersService.java`, `AdminAccessChangeService.java` |

### Access synchronization side effects

Changing permissions of a role has the same after-commit profile-refresh effect for every admin
assigned to that role. A browser must refresh its profile after receiving the signal and immediately
remove unavailable navigation/actions; if it no longer has read access to the current module it moves
to an allowed module (or a no-access state). If write access is removed while a form is open, controls
become unavailable before the next submission. The backend independently checks every later request,
so an old tab, cache or token never grants an action by itself. Password reset is the same forced
sign-in security transition as disabling/suspending, even when account status remains `ACTIVE`.

### Forbidden Transitions

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| actor own account | `DISABLED` / `SUSPENDED` | Prevent self-lockout. | Backend rejects. | `AdminAdminUsersService.java` |
| `SUPER_ADMIN` self role | not `SUPER_ADMIN` | Prevent self-demotion. | Backend rejects. | `AdminAdminUsersService.java` |
| last active `SUPER_ADMIN` | not `SUPER_ADMIN` | Prevent losing final Super Admin. | Backend rejects. | `AdminAdminUsersService.java` |
| any status | unknown status | Must be `INVITED`, `ACTIVE`, `DISABLED`, or `SUSPENDED`. | Backend rejects. | `AdminAdminUsersService.java` |
| any status | `INVITED` through admin PATCH | `INVITED` is created only by the invite flow; setting it manually would lock an account without issuing a usable invite. | Backend rejects. | `AdminAdminUsersService.java` |
| `INVITED` | any status through admin PATCH | Activation must consume a valid invite token and set a password atomically; admin PATCH cannot bypass that flow. | Backend rejects. | `AdminAdminUsersService.java` |
| `INVITED` | login | Account has no password until invite accepted. | Login rejected (no password hash). | `AdminAuthService.login` |
| any role | invalid role | Must be built-in or custom role existing in role repository. | Backend rejects. | `AdminAdminUsersService.java` |

### Frontend Behavior

- Admin users/roles modules exist; UI guard and confirmation behavior need audit.

### Backend Enforcement

- Admin user service validates statuses/roles and guardrails.
- Permission controller/service access belongs in `PERMISSION_MATRIX.md`.

### Test Coverage

- Direct tests not found by targeted search.
- Status: `MISSING_TEST_COVERAGE`.

### Needs Verification

- Login behavior for `DISABLED`/`SUSPENDED` users.
- Production admin auth readiness.
- UI confirmation for dangerous role/status actions.

## 12. Content / SEO State Machine

### Purpose

Content state machine quản lý publish lifecycle của articles (bài viết / Tin tức) và ảnh hưởng public content/SEO. (Trước 2026-06-24 áp dụng cho cả static CMS pages — module pages đã gỡ, trang thông tin nay tĩnh ở web nên chỉ còn bài viết có lifecycle này.)

### State Field

`publishStatus`

### States

- Shared `PublishStatus` enum giữ nguyên 7 values cho backward compat với dữ liệu cũ, nhưng admin API chỉ chấp nhận: `DRAFT`, `PUBLISHED`, `TRASH`.
- Legacy values `HIDDEN`, `ARCHIVED`, `PENDING`, `PRIVATE` đều bị block bởi `AdminMutationValidators` khi dùng làm transition target (`RESERVED_PUBLISH_STATUS`).
- Content delete (article) sequences `PUBLISHED → DRAFT → TRASH` trong cùng 1 request khi bài đang `PUBLISHED`; nếu không thì set thẳng `TRASH` — nhất quán với product soft-delete.

### Initial State

- Create article requires `publishStatus` in request.
- Patch logic fallback is `DRAFT` when create and request is null, but create validation requires publishStatus.

### Terminal States

- `TRASH` is the delete target for content delete (soft-delete).
- Not strictly terminal because the validator allows `TRASH -> DRAFT` (restore). Legacy `HIDDEN`/`ARCHIVED`/`PENDING`/`PRIVATE` -> `DRAFT` còn được giữ như escape path duy nhất cho dữ liệu cũ còn sót (V324 đã backfill hết `HIDDEN` sang `DRAFT` — không còn bản ghi sống ở trạng thái này).

### Live preview (không đổi state)

Admin live preview bài viết (`POST /api/v1/admin/content/articles/preview`) render nội dung nháp bằng template blog detail thật, nhưng **không** đổi `publishStatus`, **không** lưu, và **không** expose bài viết ra public. Preview đi qua phiên admin (`content.update`) — không qua public read path; public vẫn chỉ trả `PUBLISHED`. Song song với product preview (xem §4).

### Allowed Transitions

Same as Product publish transition validator for update operations:

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| `DRAFT` | `PUBLISHED` | Admin / Editor / Author with `content.update` | Content exists. | Set `publishedAt`; revalidate web tags. | `CONFIRMED_BACKEND_ENFORCED` | `AdminContentMutationService.java`, `AdminMutationValidators.java` |
| `DRAFT` | `TRASH` | Admin / Editor / Author with `content.update` | Content exists. | Soft-delete. | `CONFIRMED_BACKEND_ENFORCED` | `AdminContentMutationService.java`, `AdminMutationValidators.java` |
| `PUBLISHED` | `DRAFT` | Admin / Editor / Author with `content.update` | Content exists. | Clear `publishedAt`; revalidate. Direct từ 2026-07-07 (trước đó phải qua `HIDDEN`). | `CONFIRMED_BACKEND_ENFORCED` | `AdminContentMutationService.java`, `AdminMutationValidators.java` |
| `PUBLISHED` | `TRASH` | Admin / Editor / Author with `content.update` | Content exists. | Soft-delete: service tự sequence `PUBLISHED → DRAFT → TRASH` trong cùng request. | `CONFIRMED_BACKEND_ENFORCED` | `AdminContentMutationService.java`, `AdminMutationValidators.java` |
| `TRASH` | `DRAFT` | Admin / Editor / Author with `content.update` | Content exists. | Restore to draft. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMutationValidators.java`, `AdminContentMutationService.java` |
| `HIDDEN` / `ARCHIVED` / `PENDING` / `PRIVATE` (legacy source) | `DRAFT` / `TRASH` | Admin / Editor / Author with `content.update` | Content exists (residual pre-migration record); status accepted by DTO. | Escape path duy nhất (`DRAFT`) hoặc soft-delete (`TRASH`). | `CONFIRMED_BACKEND_ENFORCED` trong shared validator | `AdminMutationValidators.java` |

### Forbidden Transitions

Same forbidden publish transition rules as product, enforced by shared validator.

### Frontend Behavior

- Admin content routes and API client exist.
- Specific status action visibility needs UI audit.

### Backend Enforcement

- Update article calls `validatePublishTransition`.
- Delete article sequences `PUBLISHED → DRAFT → TRASH` in one request when currently `PUBLISHED`, else sets `publishStatus = TRASH` directly (nhất quán với product soft-delete).
- Public content visibility filtering: đã audit 2026-08-06 — `ContentReadService.java:45-49`
  lọc `PublishStatus.PUBLISHED` ở detail, `JpaContentReadRepository.java:110-112` lọc ở list.
  Xem bảng "Public Read Filtering" bên dưới.

### Test Coverage

- Direct tests not found by targeted search.
- Status: `MISSING_TEST_COVERAGE`.

### Public Read Filtering — `CONFIRMED_FROM_CODE` (xác minh 2026-08-06)

Nội dung chưa xuất bản **không** lọt ra API công khai. Lớp lọc khác nhau theo entity:

| Entity | Lọc ở đâu | Evidence |
|---|---|---|
| Product (list + search) | Repository, trong Specification | `JpaCatalogReadRepository.java:160-172` (`cb.equal(root.get("publishStatus"), PublishStatus.PUBLISHED)`), `:228-230` |
| Product (detail) | Service | `CatalogReadService.java:163-165` |
| Product (related/accessory) | Repository | `JpaCatalogReadRepository.java:1030, :1045` |
| Article (list) | Repository | `JpaContentReadRepository.java:71, :110-112` (`findPublishedArticleIds`) |
| Article (detail) | Service | `ContentReadService.java:45-49` |
| Category / Brand | Service, lọc in-memory `isVisible()` | `CatalogReadService.java:206, :215-218, :234, :243-246, :295` |

Kiểm chứng runtime cùng ngày: sản phẩm `DRAFT`/`TRASH`, bài viết chưa đăng và danh mục
ẩn đều trả trang không-tìm-thấy kèm thẻ noindex — không có bản nháp nào lọt ra.

**SEO route behavior cho nội dung đã ẩn/xoá** — cũng đã xác minh:
- Sản phẩm `TRASH` → backend trả `410 Gone` (`CatalogReadService.java:163-176`); web trả
  404 vì Next.js không có hàm phát 410. Xem `BUSINESS_RULES.md` rule `SEO_RULE_005`.
- Bài viết / danh mục / thương hiệu ẩn → `404 Not Found`.

### Needs Verification

- DTO enum acceptance for `PENDING`, `PRIVATE`, `TRASH` on content.
- `HIDDEN` as a mutation target is now uniformly rejected (`RESERVED_PUBLISH_STATUS`) regardless of DTO-level acceptance — no longer needs verification for that question specifically; whether the DTO layer itself still deserializes the legacy enum values (vs rejecting at JSON-parse time) remains `NEEDS_VERIFICATION`.

## 13. Media State Machine

### Purpose

Media state machine quản lý lifecycle của uploaded assets trong media library.

### State Field

`MediaEntity.status`

### States

From `AdminMediaService.ALLOWED_STATUSES`:

- `ACTIVE`
- `INACTIVE`
- `DELETED`

### Initial State

- Upload creates media with `status = ACTIVE`.

### Terminal States

- `DELETED` is soft-delete state, not terminal because restore is allowed.
- Hard-delete removes object/row and exits state machine.

### Allowed Transitions

| From | To | Actor / Role | Preconditions | Side Effects | Enforcement | Evidence |
|---|---|---|---|---|---|---|
| N/A | `ACTIVE` | Admin / role có `media.write` | MIME allowed; file không rỗng; size <= 200 MB; storage upload succeeds. | Object uploaded to MinIO; media record created; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java`, `application.properties` |
| any existing status | `ACTIVE` | Admin / role có `media.write` | Media exists; update or restore action. | Metadata/status updated; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java` |
| any existing status | `INACTIVE` | Admin / role có `media.write` | Media exists. | Metadata/status updated; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java` |
| any existing status | `DELETED` | Admin / role có `media.write` | Media exists; soft-delete action or update status. | Media excluded by default from list; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java` |
| `DELETED` | `ACTIVE` | Admin / role có `media.write` | Media exists. | Restored; audit log. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaService.java` |
| `DELETED` | hard-deleted / removed | `SUPER_ADMIN` có wildcard `*` | Media exists; không còn tham chiếu; xóa object gốc khỏi storage thành công. | Remove variants best-effort; audit log; DB row deleted. | `CONFIRMED_BACKEND_ENFORCED` | `AdminMediaController.java`, `AdminMediaService.java`, `PERMISSION_MATRIX.md` |

### Forbidden Transitions

| From | To | Reason | Enforcement | Evidence |
|---|---|---|---|---|
| any | unknown status | Only `ACTIVE`, `INACTIVE`, `DELETED` allowed. | Backend validation error. | `AdminMediaService.java` |
| upload | unsupported MIME | Only `image/jpeg`, `image/png`, `image/webp` and `video/mp4` are accepted for new Admin Media uploads. Declared MIME must match content detection. | Backend validation error. | `AdminMediaService.java` |
| upload | GIF/SVG content or renamed GIF/SVG | Actual file content is detected; file extension is not trusted. | Backend validation error. | `AdminMediaService.java` |
| upload | > 200 MB | Upload limit (Spring multipart request cap is 210 MB). | Backend validation error. | `AdminMediaService.java`, `application.properties` |

> Owner decision 2026-08-28: the Admin Media Library and shared admin image picker reject GIF and SVG at both the UI and server layers. Existing legacy media is not bulk-converted or removed by this rule.

### Frontend Behavior

- Thư viện mặc định chỉ hiển thị `ACTIVE`; nút **Thùng rác** chuyển sang danh sách `DELETED`. Giao diện tinh gọn không có dropdown trạng thái và không tạo transition tới `INACTIVE`; giá trị này chỉ còn để đọc/tương thích dữ liệu hoặc gọi API quản trị trực tiếp.
- `media.read` cho phép xem, lọc, mở chi tiết và sao chép URL. Thiếu `media.write` thì hiện trạng thái chỉ đọc và không render upload/sửa/chuyển thư mục/xóa mềm/khôi phục.
- Xóa vĩnh viễn chỉ xuất hiện trong bảng chi tiết của item `DELETED` khi có wildcard `*`; giao diện phải kiểm tra tham chiếu trước và máy chủ luôn kiểm tra lại trước khi xóa.
- Upload ở màn Thư viện và các picker dùng cùng allowlist/giới hạn 200 MB với backend. Picker theo vị trí có thể chặn **tỉ lệ** theo `DATA_CONTRACT.md`; kích thước pixel chỉ là khuyến nghị.

### Backend Enforcement

- Upload status and status updates are backend-enforced.
- Default media list excludes `DELETED` unless explicit status filter.

### Test Coverage

- Direct tests not found by targeted search.
- Status: `MISSING_TEST_COVERAGE`.

### Needs Verification

- Whether `INACTIVE` media is prevented from public rendering.
- Whether product/content references to deleted media are blocked.
- Magic-byte validation, because MIME header alone is weak.

## 14. Notification State Machine

### Purpose

Order events are persisted in a shared admin notification backlog so staff who were offline can catch up. Read/unread is resolved **per admin**; one admin opening the bell must not clear another admin's unread state.

### State Field

`admin_notification_reads.last_read_at` high-water mark keyed by `admin_id` (V339). The legacy shared `admin_notifications.is_read` column is removed by the follow-up retention migration; it is not part of the read model.

### States

| State | Description |
|---|---|
| Unread for admin A | Notification `createdAt` is later than A's `lastReadAt`, or A has no marker yet. |
| Read for admin A | Notification `createdAt` is at/before A's `lastReadAt`. API returns this derived value as `isRead`. |

### Transition

`POST /api/v1/admin/notifications/mark-all-read` advances only the caller's `lastReadAt` to the current time. Shared `admin_notifications` rows are not mutated by this action, so the recent backlog (up to 50 items) remains visible and every other admin keeps their own unread count. A separate daily retention job removes rows older than six months; it does not touch `admin_notification_reads`. The old mark-by-IDs endpoint was removed because it had no caller.

### Status

`CONFIRMED_FROM_CODE`

### Evidence

- `V102__create_admin_notifications_table.sql` — persistent shared `admin_notifications` backlog.
- `V339__admin_notification_per_admin_read_state.sql` — per-admin high-water mark; legacy shared flag is retired by the follow-up migration.
- `AdminNotificationRetentionCleanupService.java` and `V1067__admin_notification_retention_and_remove_legacy_read_state.sql` — six-month batch retention and removal of the legacy shared column/index.
- `AdminNotificationController.java` — `GET /api/v1/admin/notifications`, `POST /mark-all-read` (both require `orders.read`; the retired chat notification feed is no longer a permission path).
- `AdminNotificationService.java` — `inboxFor(adminId)`, `markAllReadFor(adminId)`.
- `AdminNotificationServiceTest.java` — per-admin isolation, backlog retention, and payload coverage.
- WS push via `AdminOrderWsService` supplements persistent store; admin offline will not miss events.

### Notes

- Archive state is not part of the current notification contract; expiry is age-based retention only.
- Email delivery status not tracked in repo.

## 15. Customer Account Status State Machine

### 15.1 Stored states

| State | Meaning | Authentication/session behavior |
|---|---|---|
| `ACTIVE` | Account may operate normally. | Login and an otherwise-valid active session are allowed. |
| `DISABLED` | Account disabled by an admin. | Login is rejected; all active sessions are revoked when the status is set. |
| `PENDING` | Registration/verification is not complete. | Login is rejected; all active sessions are revoked when the status is set. |
| `BLOCKED` | Account blocked by an admin. | Login is rejected; all active sessions are revoked when the status is set. |

`INACTIVE` is not a stored state. It is only a computed customer segment label for a customer with no qualifying orders.

### 15.2 Admin transition contract

For a non-synthetic customer, `PATCH /api/v1/admin/customers/{customerId}/status` may set any current state to any one of the four stored states above. An unknown or blank status returns `400 VALIDATION_ERROR`; the backend never persists it. Setting any non-`ACTIVE` target revokes all active customer sessions immediately.

A synthetic customer imported from guest-order data cannot transition to a different stored status; such an attempt returns `409 CONFLICT`. Correcting its `displayName` or `phone` does not change this restriction.

The optional `reason` is limited to 1000 characters and is written only to the `CUSTOMER_STATUS_UPDATED` audit entry together with the before/after status. It is not a customer-row field.

Status: `CONFIRMED_BACKEND_ENFORCED` for the four stored statuses, validation, audit-only reason, authentication rejection, and session revocation. The synthetic-customer no-transition guard is `CONFIRMED_FROM_OWNER_DECISION` (2026-07-28).

Evidence:

- `CUSTOMER_RULE_001`–`CUSTOMER_RULE_003`, `CUSTOMER_RULE_007`
- `CustomerStatus.java`
- `AdminCustomerService.updateCustomerStatus`
- `CustomerSessionFilter.java`
- `Phase1I1CustomerStatusLoginTest.java`

## 15A. Review Moderation State Machine

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


### State field and initial state

`reviews.status` accepts `PENDING`, `APPROVED`, `SPAM`, `TRASH`. A review
submitted through the public API always starts at `PENDING`.

### Allowed transitions

| From | To | Preconditions / actor | Side effects |
|---|---|---|---|
| `PENDING` | `APPROVED` | `reviews.write`; current `expectedVersion` | Makes the review public and recomputes the product rating. The first approval only sets the durable first-approval marker and queues one approval email after commit. |
| `PENDING` | `SPAM` | `reviews.write`; current `expectedVersion` — **or** the automatic moderator (see below) | Removes the review from the moderation queue; never public. |
| `PENDING` | `TRASH` | `reviews.write`; current `expectedVersion` — **or** the automatic moderator (see below) | Moves the review into the restorable trash. |
| `APPROVED` | `PENDING` | `reviews.write`; current `expectedVersion` | Hides the review and recomputes the product rating. |
| `SPAM` | `PENDING` | `reviews.write`; current `expectedVersion` | Restores the review to the moderation queue. |
| `TRASH` | `PENDING` | `reviews.write`; current `expectedVersion` | Restores the review to the moderation queue. |
| any | same state | `reviews.write`; current `expectedVersion` | No-op: no version/update timestamp/audit/recompute/revalidation/email change. |
| `TRASH` | physically deleted | Exact built-in role `SUPER_ADMIN` **and** `reviews.write`; current `expectedVersion` | Permanently deletes the row. Review-photo cleanup runs after commit and remains reference-safe for legacy shared URLs. |

Every other status edge is forbidden. In particular, `APPROVED`, `SPAM` and
`TRASH` cannot jump directly to each other; they must first return to `PENDING`.
Permanent deletion from `PENDING`, `APPROVED` or `SPAM` is forbidden.

### Automatic moderation actor (`REVIEW_RULE_012`)

A second actor may drive `PENDING → SPAM` and `PENDING → TRASH`: the automatic
moderator (banned-word list, then AI). It runs **once per review**, after the
submit transaction commits, and is constrained more tightly than a human:

| Constraint | Behavior |
|---|---|
| Reachable edges | `PENDING → SPAM` and `PENDING → TRASH` only. `PENDING → APPROVED` is **unreachable** — the automatic moderator can never publish. |
| Entry guard | Re-reads the row and acts only if the status is still `PENDING`. A human decision that landed first wins; the verdict is then recorded as an annotation without changing state. |
| Re-entry | Never re-runs. Restoring `SPAM`/`TRASH → PENDING` does **not** re-trigger it, so a human override is final. |
| Optimistic concurrency | Uses the row's own current `version`; it is a server-side actor with no stale client view to guard against. A concurrent human write makes the entry guard fail, which is the intended outcome. |
| Failure mode | Unconfigured, daily budget exhausted, timed out, or malformed AI response → **no transition**; the review stays `PENDING` and is marked `moderation_source = SKIPPED`. Never fails the customer's submit request. |
| Activation | Always active for all four categories, regardless of the five legacy boolean settings, including after restart/fresh installation (`REVIEW_RULE_013`, owner decision 2026-10-03). Stored banned words and daily budget remain effective. |
| Audit | `REVIEW_AUTO_MODERATED` with `actorType = SYSTEM`, `actorId = null` — distinct from the human `REVIEW_STATUS_CHANGED`. Payload carries safe metadata only (`REVIEW_RULE_011`). |
| Side effects | Identical to the human path: recompute + revalidate. Neither target status is `APPROVED`, so the published rating does not move. No email is ever sent. |

Status: `OWNER_CONFIRMED_2026-08-08`. Canonical rules: `BUSINESS_RULES.md`
`REVIEW_RULE_012` (lifecycle) and `REVIEW_RULE_013` (configuration, cost, data
sent to the AI provider).

### Concurrency and bulk behavior

List/detail responses expose `version`. Every single mutation and every bulk item
must echo it as `expectedVersion`; stale data returns `409
CONCURRENT_MODIFICATION`. Bulk is best-effort per item, deduplicates IDs, counts
only distinct successful changes in `affected`, and exposes deterministic
`skipped[]` reasons (`DUPLICATE_ID`, `NOT_FOUND`, `VERSION_CONFLICT`,
`INVALID_TRANSITION`, `NOT_IN_TRASH`, `NO_CHANGE`).

Status: `OWNER_CONFIRMED_2026-07-28`. Canonical rules:
`BUSINESS_RULES.md` `REVIEW_RULE_009` and `REVIEW_RULE_010`.

## 15A. Trợ lý BigBike — vòng hỏi lại khi chọn hàng (quyết định owner 2026-09-06)

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


Khi khách nói chung chung, trợ lý hỏi lại theo thứ tự cố định và mỗi câu đều kèm nút bấm.
Trạng thái nằm trong `chat_conversations.context_json`, sống theo hội thoại, không có dữ liệu cá nhân.

| Bước đang hỏi | Chuyển tiếp | Điều kiện |
|---|---|---|
| `GROUP` | `USE_CASE` | Khách chọn nhóm hàng. Bấm "Cứ cho em xem tất cả" ở bước này trả mẫu tiêu biểu trải đều các nhóm, không phải danh sách rẻ nhất toàn kho. |
| `USE_CASE` | `PRICE` | Khách chọn nhu cầu dùng. |
| `PRICE` | `TYPE` | Khách chọn tầm giá, hoặc câu hỏi đã có sẵn tầm giá. |
| `TYPE` | `SIZE` | Khách chọn kiểu hàng trong nhóm. |
| `SIZE` | `COLOR` | Khách chọn size đang còn hàng. |
| `COLOR` | kết thúc | Khách chọn màu đang còn hàng. |
| bất kỳ | kết thúc | Không còn tiêu chí nào thu hẹp được, hoặc số mẫu còn lại đã đủ ít. |

Bất biến bắt buộc:

- **Nhóm hàng bị khoá trong suốt vòng hỏi lại.** Nhãn nút là câu chữ do phần mềm viết ra;
  khi khách bấm nút, nhãn đó **không** được đọc lại như một yêu cầu tìm hàng mới.
  Chỉ tiêu chí đang hỏi được đổi bộ lọc. Khách đổi nhóm bằng cách tự nói rõ nhóm mới.
- Mỗi tiêu chí chỉ hỏi **một lần** trong hội thoại; đã hỏi rồi thì không quay lại.
- Câu hỏi chỉ xuất hiện khi tiêu chí đó thật sự còn ≥ 2 lựa chọn trong tập hàng còn lại.
- Vòng hỏi lại **không tốn lượt AI** và **không tính vào trần lượt tư vấn** (`CHAT_RULE_009`).
- Câu chốt nêu tên và giá vài mẫu tiêu biểu; còn tiêu chí thu hẹp được thì hỏi tiếp kèm nút bấm.

Status: `OWNER_CONFIRMED_2026-09-06`; `CHAT_RULE_017`, `CHAT_RULE_034`–`CHAT_RULE_039`, `CHAT_RULE_060`.

## 15B. Trợ lý BigBike — không còn giao người thật (quyết định owner 2026-08-30)

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


Từ quyết định của chủ shop ngày 2026-08-30, state machine giao người thật đã bị gỡ bỏ.
Không còn `chat_handoff_requests`, các trạng thái `WAITING|ACTIVE|RETURNED_TO_AI`,
claim, tin nhắn nhân viên, trả lại AI, đóng handoff, email hoặc thông báo cho handoff.
Hội thoại vẫn nhận câu hỏi AI và có thể mở hội thoại nối tiếp khi đạt trần 40 lượt; khách
tự mở thẻ liên hệ Hotline/Zalo/Messenger khi muốn liên hệ shop. Lịch sử trong quản trị là
chỉ đọc. Migration `V1070__remove_staff_chat_and_retired_assistant_settings.sql` có
assertion để không chạy khi dữ liệu handoff/tin nhắn nhân viên còn tồn tại.

Status: `OWNER_CONFIRMED_2026-08-30`; `CHAT_RULE_008`, `009`, `011`, `040`, `045`–`047`.

## 15C. Trợ lý BigBike — vòng đời ảnh khách gửi

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


| From | To | Guard / side effect |
|---|---|---|
| — | `PENDING` | Dịch vụ AI đã khai báo, ownership hợp lệ, JPG/PNG/WebP ≤8 MB và trong trần ba ảnh/thread. (owner decision 2026-09-06: khung chat không còn dòng công bố ảnh, nội dung công bố nằm ở trang Chính sách bảo mật — không còn là điều kiện chặn của bước này.) Object đã re-encode nằm trong private bucket. Nếu dịch vụ chưa khai báo, nút ảnh tự ẩn. |
| `PENDING` | `ATTACHED` | Cùng customer/visitor + request id gắn ảnh vào customer message; retry idempotent. |
| `ATTACHED` | `PROCESSING` | Atomic daily image slot còn; slot không hoàn lại sau provider call. |
| `PROCESSING` | `READY` | Intent/evidence server-owned đã lưu; outward answer vẫn đi qua anti-fabrication guard. |
| `PROCESSING` | `UNRECOGNIZED` | Không đủ evidence/threshold; không gắn một product cụ thể. |
| `PROCESSING` | `REJECTED_UNSAFE` | Provider safety/intent chặn; object bị xóa ngay, transcript chỉ giữ placeholder/reason. |
| `ATTACHED` | `LIMIT_SKIPPED` | Hết daily slot; ảnh vẫn chỉ người sở hữu/`chat.read` xem, chat chữ tiếp tục. |
| `PENDING|ATTACHED|READY|UNRECOGNIZED|LIMIT_SKIPPED` | `DELETING` | Customer xóa history, retention 90 ngày hoặc pending quá một giờ. |
| `DELETING` | `DELETED` | MinIO xác nhận object không còn rồi DB mới được xóa/cascade; lỗi storage giữ trạng thái để retry và không báo success giả. |

Forbidden: public bucket/URL; token trong query; reuse ảnh làm history provider ở lượt sau; lưu raw filename/EXIF/embedding khách; `UNRECOGNIZED → READY` không có customer upload mới hoặc calibration/evidence mới.

Trạng thái ảnh không quyết định việc lượt có kết thúc hay không (owner decision 2026-09-07). Khi
khách gõ câu hỏi kèm ảnh, `READY` (nhận ra mẫu hoặc nhận ra nhóm), `UNRECOGNIZED` và
`LIMIT_SKIPPED` đều **chạy tiếp** sang phần tư vấn bằng chữ và trả về một tin nhắn ghép. Chỉ các
nhánh chốt chặn mới dừng lượt: ảnh đúng là hoá đơn, ảnh đúng là đầu/người, hàng hỏng, ảnh ngoài
phạm vi và `REJECTED_UNSAFE`. Không có trạng thái mới và không có chuyển tiếp mới trong bảng trên.

Status: `OWNER_CONFIRMED_2026-08-30`; disclosure guard gỡ theo `owner decision 2026-09-06`;
nối tiếp tư vấn chữ theo `owner decision 2026-09-07`; `CHAT_RULE_057`–`059`.

## 15D. Review Invitation Delivery State Machine

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


State field: `review_invitation_deliveries.status`; initial state `PENDING`.

| From | To | Trigger / rule |
|---|---|---|
| `PENDING` | `SENDING` | Daytime dispatcher revalidates active campaign/order/email/opt-out/product eligibility, atomically reserves the Vietnam-day quota, stores token hashes and claims the row. |
| `PENDING` | `SKIPPED` | Feature/campaign closes through the server env switch, order is cancelled, recipient opts out, or no product remains eligible. |
| `SENDING` | `SENT` | Shared SMTP dispatcher accepts the message; `provider_accepted_at` is set. |
| `SENDING` | `FAILED` | Dispatcher returns a known failure; sanitized code/message are retained. |
| `SENDING` | `UNCERTAIN` | Still `SENDING` after 30 minutes, meaning the outcome cannot be proven. |

`SENT`, `FAILED`, `UNCERTAIN` and `SKIPPED` are terminal. There is no retry transition and no way back to `PENDING`. The first scheduler callback after deployment opens a campaign when the server env switch is enabled; disabling it transitions all current campaign `PENDING` rows to `SKIPPED(CAMPAIGN_CLOSED)`, and re-enabling creates a new campaign cutoff without backfill. `orders.status` remains authoritative: a later `CANCELLED` observation skips a pending delivery but this feature never changes the order state. There is no manual refunded transition; a refunded order remains eligible when the other rules pass. See `REVIEW_RULE_014`–`016`.

## 16. Cross-Entity State Dependencies

| Source Entity | Source State | Affected Entity | Required / Resulting State | Reason | Status |
|---|---|---|---|---|---|
| Product | `PUBLISHED` | Public Web | Product can be returned by public catalog. | Public catalog filters only `PUBLISHED`. | `CONFIRMED_BACKEND_ENFORCED` |
| Product | non-`PUBLISHED` | Checkout / Quick-buy | Quick-buy rejects product. | Prevent ordering unavailable product. | `CONFIRMED_BACKEND_ENFORCED` |
| Category | `visible = false` | Public Web | Category excluded or not found. | Public category read filters visible. | `CONFIRMED_BACKEND_ENFORCED` |
| Brand | `visible = false` | Public Web | Brand excluded or not found. | Public brand read filters visible. | `CONFIRMED_BACKEND_ENFORCED` |
| Order | `CANCELLED` | Inventory | No stock change (V261). | Availability is a manual boolean — cancelling does not restore quantity. | `CONFIRMED_FROM_CODE` |
| Order | `COMPLETED` | Order timestamps | `completedAt` set if null. | Record completion time. | `CONFIRMED_BACKEND_ENFORCED` |
| Order | `CANCELLED` | Order timestamps | `cancelledAt` set if null. | Record cancellation time. | `CONFIRMED_BACKEND_ENFORCED` |
| Payment record | `SUCCEEDED` | Payment snapshot | `paidAt` may be present for a successful historical/manual record. | Historical payment details remain readable; no new receipt action is available. | `STATUS_ONLY` |
| Content | `PUBLISHED` | Public Web / SEO | `publishedAt` set; web revalidation triggered. | Public content lifecycle. | `CONFIRMED_BACKEND_ENFORCED`; public filtering `CONFIRMED_FROM_CODE` (2026-08-06) |
| Media | `DELETED` | Media Library | Excluded by default from admin media list. | Avoid showing deleted media. | `CONFIRMED_BACKEND_ENFORCED` |
| Admin User | `DISABLED` / `SUSPENDED` | Auth/API | Blocks login (`AdminAuthService.login`) **and every subsequent authenticated request**, not just login. | Security — fixed 2026-07-06: `JwtAuthFilter` now re-checks the admin's current status/role from DB (cached, evicted on write) on every request instead of trusting the JWT claims alone, so a lock/suspend/demote takes effect on the admin's very next request instead of surviving up to the ~15min access-token TTL. | `CONFIRMED_BACKEND_ENFORCED` — `JwtAuthFilter.java`, `AdminAccountStatusService.java`, `AdminAdminUsersService.java` (evicts cache on status/role change) |
| ~~Shipping Method~~ | — | — | **REMOVED 2026-06-23** (`SHIP_RULE_001`): shipping-method management dropped (V264); checkout applies the fixed delivery fee without a shipping-method choice. | — | `REMOVED` |

## 17. Invalid Transition Policy

- Transition không nằm trong allowed transition map phải bị backend reject.
- Unknown status phải bị backend reject với validation error.
- Same-state update có thể là no-op nếu service code explicitly cho phép.
- Frontend chỉ được hide/disable action để UX tốt hơn, không thay thế backend validation.
- Negative tests nên cover transition bị cấm.
- API không được update status trực tiếp nếu thiếu service/domain validation.
- Durable side effects such as notifications/audit records must remain in the transactional service flow when they affect persisted data. Inventory has no sale/cancel restore side effect under the manual boolean model.
- **Audit log là best-effort, non-blocking:** ghi qua `AuditLogWriter` trong một giao dịch RIÊNG (`REQUIRES_NEW`) có bọc try/catch. Lỗi ghi nhật ký KHÔNG được rollback hay làm hỏng thao tác nghiệp vụ chính (`AuditLogWriter.java`, `AuditLogPersister.java`).

## 18. Backend Enforcement Requirements

| Requirement | Applies To | Current Evidence | Status |
|---|---|---|---|
| Transition validation nằm ở service/domain layer. | Product, content, order, payment, media, admin user. | Validators/services contain maps/guards. | `CONFIRMED_BACKEND_ENFORCED` |
| Controller/API không update status tùy ý nếu thiếu validation. | Admin mutation APIs. | Controllers delegate to services. | `CONFIRMED_BACKEND_ENFORCED` for audited controllers |
| Permission checked before transition. | Admin product/order/content/media/settings/users. | Controllers call `requirePermission` in audited modules. | `CONFIRMED_BACKEND_ENFORCED`; full matrix separate |
| Preconditions checked before transition. | Product/category/order/payment/media/admin user. | Validations and conflicts present. | `CONFIRMED_BACKEND_ENFORCED` for audited flows |
| Side effects atomic. | Order/payment/inventory/content/media. | Transactional annotations present on mutation methods. | `CONFIRMED_BACKEND_ENFORCED`; runtime DB transaction tests missing |
| Invalid transition error clear. | Product/order/payment/admin user/media. | Validation/conflict messages present. | `CONFIRMED_BACKEND_ENFORCED` |
| Positive/negative tests cover transitions. | All critical state machines. | Direct tests not found by targeted search. | `MISSING_TEST_COVERAGE` |

## 19. Test Coverage Requirements

| Entity | Transition | Positive Test | Negative Test | Status |
|---|---|---|---|---|
| Product | All `PublishStatus` allowed transitions | Needed | Needed | `MISSING_TEST_COVERAGE` |
| Product | Forbidden transitions such as `TRASH -> PUBLISHED` or any active state -> legacy reserved status | Needed | Needed | `MISSING_TEST_COVERAGE` |
| Category | Hide category without visible children | Needed | Needed for visible child conflict | `MISSING_TEST_COVERAGE` |
| Brand | Visible true/false public filtering | Needed | Needed | `MISSING_TEST_COVERAGE` |
| Order | Allowed order transitions map, including `PROCESSING -> COMPLETED` | `Phase1HAdminOrderApiTest` covers allowed transitions and `cancelledAt`/audit side effects | The same test covers `CANCELLED`/`COMPLETED` terminal guards | `CONFIRMED_TEST_COVERAGE` |
| Payment record | Canonical `PENDING`/`SUCCEEDED`/`FAILED`/`CANCELLED` persistence | Verify new checkout/import rows and legacy normalization | Reject non-canonical DB values; historical snapshots remain readable | `PARTIAL_TEST_COVERAGE` |
| Inventory | Availability boolean toggle | Per-variant `isAvailable` checkout gate covered by checkout API tests | Availability-toggle endpoint tests still needed (V261) | `PARTIAL_TEST_COVERAGE` |
| Admin User | `ACTIVE -> DISABLED/SUSPENDED`, restore to active | Needed | Needed for self-deactivation/Super Admin demotion | `MISSING_TEST_COVERAGE` |
| Content | Publish transitions and delete to archive | Needed | Needed for forbidden transitions | `MISSING_TEST_COVERAGE` |
| Media | Upload active, update inactive/deleted, restore active, hard delete | Needed | Needed for invalid status/MIME/size | `MISSING_TEST_COVERAGE` |
| Notification | Per-admin read/unread high-water mark + six-month retention | `markAllRead_isPerAdmin_doesNotClearUnreadForOtherAdmins`, `inbox_keepsBacklogVisibleAfterMarkAllRead`, `retentionDeletesExpiredRowsWithoutChangingPerAdminReadMarker`, `retiresSharedReadStateAndKeepsPerAdminReadTable` | Cross-admin marker preservation, batch cleanup and legacy-column/index removal | `CONFIRMED_TEST_COVERAGE` (`AdminNotificationServiceTest`, `AdminNotificationPostgresQueryTest`, `AdminNotificationRetentionMigrationPostgresTest`) |
| Customer | Real-customer changes among all four stored statuses; non-active session revocation | `Phase1IAdminManagementApiTest`, `Phase1I1CustomerStatusLoginTest` | Unknown status and synthetic status-change conflict covered by Customer Admin audit tests | `CONFIRMED_TEST_COVERAGE` |
| Review invitation delivery | `PENDING → SENDING|SKIPPED`; `SENDING → SENT|FAILED|UNCERTAIN`; final states terminal | Required focused scheduler/service/API tests | Required concurrency/quota/no-retry/env-switch tests | `REQUIRED_FOR_REVIEW_RULE_014_016` |

Notes:

- Targeted tests are cited above for fulfillment and per-admin notification state. This file is not evidence that the full backend suite is green; full-suite stale failures are tracked separately at AUD-046.
- Existing phase reports remain historical context, not a substitute for current targeted tests.

## 20. Missing / Not Confirmed State Machines

| Entity / State Machine | Status | Gap |
|---|---|---|
| Payment Provider/Webhook lifecycle | `NOT_FOUND_IN_REPO` | No automatic payment gateway. New storefront orders use COD only; shop staff confirm by phone before operational processing. Historical payment methods remain readable. No payment redirect, provider webhook or public bank-account settings; the Alepay/ZaloPay plan was dropped. |
| Shipping Provider/Tracking automation | `NOT_FOUND_IN_REPO` | No carrier integration found; shipment-tracking metadata was removed entirely (2026-07-23). |
| Serial lifecycle | `REMOVED` | Serial-number tracking was removed platform-wide (2026-06-23, V259). There is no serial lifecycle. Inventory is manual boolean availability only. |
| Settings lifecycle | `STATUS_ONLY` / `NEEDS_VERIFICATION` | Settings APIs exist; no state machine confirmed. |
| Review moderation lifecycle | `CONFIRMED_OWNER_RULE` | Controlled graph, optimistic concurrency, trash restore and Super-Admin-only permanent deletion are specified in §15A and `REVIEW_RULE_009`/`010`. The automatic (banned-word + AI) moderator actor is specified in §15A "Automatic moderation actor" and `REVIEW_RULE_012`/`013`. |
| Review invitation delivery lifecycle | `CONFIRMED_OWNER_RULE` | One-way delivery graph and no-retry terminal outcomes are specified in §15D and `REVIEW_RULE_014`–`016`. |
| Admin role lifecycle | `STATUS_ONLY` / `NEEDS_VERIFICATION` | Custom role CRUD exists, but role active/inactive lifecycle not confirmed. |
| POS order lifecycle | `REMOVED` | POS (point of sale / walk-in / `IN_STORE`) was removed platform-wide (owner decision 2026-06-23, online-only). There is no longer a POS create-order path, no auto-complete-at-counter order, and no `IN_STORE` fulfillment branch. Every order now flows through the online order + delivery state machines above. |

## 21. Evidence Summary

| Entity | Evidence Path | What It Proves | Confidence |
|---|---|---|---|
| Product publish | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/domain/catalog/PublishStatus.java` | Actual publish statuses. | High |
| Product/content publish transitions | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminMutationValidators.java` | Allowed/forbidden publish transitions. | High |
| Product mutation | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/ProductMutationService.java` | Product create/update/publish/soft-delete uses transition validation. | High |
| Public product/category/brand visibility | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/catalog/CatalogReadService.java` | Product `PUBLISHED` and category/brand visible filters. | High |
| Order/payment transitions | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminOrderService.java` | Order/payment allowed transition maps, timestamps, audit, notification/websocket side effects. (No stock restore — availability is a manual boolean, V261.) | High |
| Checkout initial state | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/checkout/CheckoutService.java` | COD-only initial order state, payment-record snapshot, per-variant `isAvailable` gate, order creation. Historical payment methods remain read-compatible only. (No quantity decrement — V261.) | High |
| Customer account status | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminCustomerService.java`, `service/customer/CustomerSessionService.java`, `security/CustomerSessionFilter.java` | Four allowed stored statuses, validation, synthetic-customer transition guard, non-active session revocation, and authentication rejection. | High |
| Inventory states | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/domain/catalog/ProductStockState.java` | Product stock states. | High |
| Inventory availability | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/api/admin/AdminInventoryController.java` | Per-variant / per-product boolean availability toggle (V261); `stockState` mirrors it. | High |
| Content state | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/api/admin/AdminContentController.java` | Admin content accepted status filters and permission boundary. | Medium-High |
| Content transitions | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminContentMutationService.java` | Article create/update/delete, shared publish validator, publishedAt/revalidation side effects. | High |
| Media states | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminMediaService.java` | Media `ACTIVE/INACTIVE/DELETED`, upload active, delete/restore/hard delete behavior. | High |
| Admin user states | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/service/admin/AdminAdminUsersService.java` | Admin status values, user creation active, self-deactivation and Super Admin demotion guardrails. | High |
| Security/permissions | `bigbike-backend/src/main/java/com/bigbike/bigbike_backend/config/SecurityConfig.java`, admin controllers | Admin/customer/public access boundary and role protection. | High |
| Existing business rules | `docs/business/BUSINESS_RULES.md` | Rule baseline for state-machine extraction. | High |
| Existing workflow overview | `docs/business/WORKFLOW_OVERVIEW.md` | Workflow context and cross-entity side effects. | High |
| Review invitation lifecycle | `REVIEW_RULE_014`–`016`, invitation services/entities/tests | Campaign cutoff, delivery transitions, quota and permanent opt-out. | High |
| Existing role doc | `docs/business/USER_ROLES.md` | Actor/role context for transitions. | High |

## 22. Known Ambiguities / Needs Verification

1. Product/content both use shared `PublishStatus`; content admin controller status regex now exposes only `DRAFT`, `PUBLISHED`, `TRASH` for filters (`HIDDEN` removed 2026-07-07 — legacy-only, no live rows after V324). DTO acceptance for legacy `PENDING`, `PRIVATE`, `HIDDEN` as mutation targets is confirmed rejected via `RESERVED_PUBLISH_STATUS`.
2. Product public visibility is confirmed in `CatalogReadService`, but cache/revalidation/public UI behavior should be verified.
3. Content public visibility filtering needs deeper audit of public content read service.
4. Order transitions are backend-enforced. Shipment-tracking metadata was removed entirely (2026-07-23); external carrier automation was never present.
5. `PaymentEntity.status` full lifecycle is only partially observed through order service side effects; full enum/status source should be audited.
6. Inventory availability is a per-variant / per-product boolean toggle (V261); `stockState` mirrors it. Selling does not change availability — admin marks items "Hết hàng" by hand (oversell not auto-prevented). Serial tracking removed in V259.
7. Shipment tracking no longer exists in the order model (removed 2026-07-23); external carrier automation remains absent.
8. Admin user `DISABLED`/`SUSPENDED` status updates are backend-enforced, but login/API blocking behavior for those statuses needs auth-service audit.
9. Media `INACTIVE` status exists, but whether inactive media can be rendered by product/content public pages needs verification.
10. Notification read/unread is confirmed per admin via the V339 high-water mark and target tests. Retention deletes rows older than six months; there is no separate archive state.
11. Payment/shipping external provider state machines are not found.
12. Frontend hide/disable action behavior by status was not deeply audited in this task.
13. Targeted fulfillment and notification tests were run for the documented fixes; do not treat this file as full-suite green-build evidence (see AUD-046).

## 23. Relationship With Other Docs

| Document | Relationship |
|---|---|
| `PROJECT_OVERVIEW.md` | Tổng quan dự án: BigBike là gì. |
| `BUSINESS_PROCESS.md` | Process nghiệp vụ sử dụng state machines. |
| `MODULE_CATALOG.md` | Module và feature chứa entity/status. |
| `USER_ROLES.md` | Actor/role thực hiện transition. |
| `WORKFLOW_OVERVIEW.md` | Workflow end-to-end dùng state machine. |
| `BUSINESS_RULES.md` | Business rule chi phối transition. |
| `STATE_MACHINES.md` | File hiện tại: entity được phép chuyển trạng thái như thế nào. |
| `ACCEPTANCE_CRITERIA.md` | Nên định nghĩa pass/fail theo state/transition. |
| `API_CONTRACT.md` | API cập nhật state và error response chi tiết. |
| `DATA_CONTRACT.md` | Enum/status data shape. |
| `PERMISSION_MATRIX.md` | Role/permission được phép transition. |
| `TRACEABILITY_MATRIX.md` | Nối state machine với module/feature/API/DB/test. |

## Audit Notes

Documentation này được tạo bằng thao tác đọc/inspect repository qua GitHub connector. Không chạy migration, seed, deploy, refactor hoặc command có side effect. Không sửa business logic hoặc source code ứng dụng.

## Manual Maintenance State Machine — removed 2026-08-30

Chế độ khóa quản trị thủ công đã bị gỡ hoàn toàn theo quyết định ngày 30/08/2026. Vì vậy BigBike không còn state machine, trạng thái lưu trữ, transition, API hoặc quyền nào cho chức năng này. Migration mới `V1071` dọn bảng `maintenance_state`, dữ liệu cài đặt cũ và vai trò kỹ thuật; các migration lịch sử giữ nguyên.

Trang xin lỗi tự động do Nginx phục vụ khi upstream thật sự không phản hồi là fallback hạ tầng, không phải state machine nghiệp vụ và vẫn được giữ nguyên.


## 15D. Trợ lý BigBike — vòng đời video ngắn (08/09/2026)

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


| From | To | Điều kiện / tác động |
|---|---|---|
| — | `PENDING` | Chủ hội thoại hợp lệ; MP4/MOV/WebM đọc được, ≤15 giây/40 MB; dưới hai video/hội thoại, cùng lượt không có ảnh. Lưu bản chuẩn hóa riêng tư, giữ âm thanh, ghi mốc nhận xong và hạn trả lời +60 giây. |
| `PENDING` | `ATTACHED` | Gắn đúng một tin khách; retry giữ nguyên tệp và đồng hồ. |
| `ATTACHED` | `PROCESSING` | Giữ một slot video/ngày nguyên tử, không hoàn sau lỗi. |
| `PROCESSING` | `READY` / `UNRECOGNIZED` | Đã xem/nghe cả đoạn; đủ/chưa đủ căn cứ nhận diện. Câu trả lời qua cùng chốt dữ kiện/giọng văn như ảnh. |
| `PROCESSING` | `REJECTED_UNSAFE` | Chặn quyền đọc ngay, xóa object; lỗi xóa được tác vụ lịch thử lại. |
| `ATTACHED` | `LIMIT_SKIPPED` | Hết mười slot video của shop trong ngày. Thông báo song ngữ, không làm hỏng chat chữ. |
| `PENDING` / `ATTACHED` / `PROCESSING` | `TIMED_OUT` | Hết 60 giây tính từ nhận xong; xin lỗi và mời gửi ảnh, không trả kết quả muộn. |
| mọi trạng thái chưa xóa | `DELETING` → `DELETED` | Khách xóa lịch sử hoặc đủ bảy ngày: chặn đọc khi hết hạn, xóa object trước metadata; thử lại nếu kho tệp lỗi. |

Nguồn: `CHAT_RULE_062`–`065`. Không thêm trạng thái hội thoại hay quyền quản trị.

### Ảnh chat nhiều tệp — 2026-09-08

**Quyết định chủ shop 2026-10-02 — `CHAT_RULE_070`: đã gỡ toàn bộ Trợ lý BigBike.** Các mô tả trợ lý bên dưới chỉ là lịch sử, không còn là yêu cầu đang áp dụng. Web chỉ có nút liên hệ trực tiếp Hotline/Zalo/Messenger, không gọi API chat hoặc Gemini; quản trị không có hội thoại/cài đặt/quyền chat. Dữ liệu cũ không bị xóa hàng loạt; chỉ tiếp tục dọn dữ liệu đã hết hạn theo thời hạn có sẵn. Xem `BUSINESS_RULES.md` § Gỡ Trợ lý BigBike và khôi phục liên hệ trực tiếp.


PENDING → ATTACHED chỉ sau kiểm toàn bộ quyền/thứ tự ảnh. ATTACHED → PROCESSING khi giữ được lượt đọc; ảnh chưa đủ lượt → LIMIT_SKIPPED. PROCESSING → READY khi có kết quả hợp lệ, UNRECOGNIZED khi đã xem nhưng chưa rõ, ANALYSIS_FAILED khi hết thử do lỗi kỹ thuật; REJECTED_UNSAFE vẫn chặn đọc và xóa object như trước. Retry cùng logical turn dùng lại quota/deadline/kết quả đã lưu. Biên lai READY tạo thông báo tham chiếu tin nhắn, không tạo trạng thái chat nhân viên, đơn hàng hoặc thanh toán.
