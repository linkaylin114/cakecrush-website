# CAKE CRUSH — WEBSITE UI/UX & FUNCTIONAL SPEC v0.3

**Định hướng:** Modern Minimal Bakery  
**Ngày:** 19/11/2026
**Cập nhật trọng tâm:** Website tiếp nhận yêu cầu đặt bánh và bàn giao sang chat cho sale kiểm tra, báo giá cuối cùng, xác nhận với khách. Không chốt đơn hoặc thanh toán trực tiếp trên website.  
**Trạng thái:** Spec để dựng UI tương tác (UI-first), chưa phải tài liệu cam kết triển khai production  
**Đầu vào:** Tổng hợp logic giá bánh, Review Spec Website Cake Crush, các quyết định trong hội thoại, màu thương hiệu và nội dung Hero do người dùng chốt.

## 0. Mục tiêu & nguyên tắc

Thiết kế website đặt bánh Cake Crush theo hướng **tối giản, hiện đại, rõ thông tin, product-first**, giúp khách hàng (1) tìm và chọn mẫu bánh thông dụng; (2) tự cấu hình bánh ở mức cho phép; (3) xem giá tham khảo và gửi yêu cầu để sale xác nhận qua chat. Ưu tiên mobile-first, hình ảnh bánh nổi bật; hạn chế chi tiết trang trí, hiệu ứng, banner gây nhiễu.

**Phạm vi bản UI demo:** đầy đủ hành trình duyệt danh mục → xem bánh → cấu hình → giá tham khảo → giỏ yêu cầu → gửi yêu cầu → tạo mã → mở chat với sale, dùng dữ liệu mẫu có kiểm soát. **Không xây dựng thanh toán hoặc chốt đơn trực tiếp trên website.** Không mặc định tích hợp KiotViet, AI nhận diện ảnh hay tự xác nhận năng lực sản xuất.

**Phân biệt 3 cấp độ quyết định:**
- **Đã chốt:** branding màu; Hero Option A; 2 hành trình chọn mẫu/tự thiết kế; Mousse & Tiramisu gom theo dòng rồi chọn ổ/ly; bánh cưới/sự kiện cần sale tư vấn; bánh lễ chưa vào danh mục thường trực.
- **Đề xuất để dựng UI:** cấu trúc section, nguyên tắc CTA, trường checkout, trạng thái hiển thị, API contract sơ bộ, quy tắc UX.
- **Chờ xác minh:** danh sách/nhãn đầy đủ 18 danh mục từ Master Pricing gốc, giá bán thật theo từng SKU/cấu hình, năng lực và thời gian sản xuất theo chi nhánh, kênh chat chính thức và cách gắn định danh chat với mã yêu cầu, quy trình sale và phương thức thu tiền ngoài website, logo chuẩn và bản quyền hình ảnh.

## 1. Brand & Visual Design System

### 1.1. Color tokens (đã chốt)

| Token | HEX | Vai trò |
|---|---|---|
| `brand.blue` | `#000F7F` | Dark Imperial Blue — tiêu đề, navigation, nút primary, links quan trọng |
| `brand.pink` | `#F0547A` | Brink Pink — điểm nhấn có chọn lọc, selected indicator, icon nhỏ |
| `brand.pinkSoft` | `#FFE6EC` | Piggy Pink — nền panel/section nhẹ, không dùng làm màu chữ thông thường |
| `surface.white` | `#FFFFFF` | Nền chính |
| `surface.soft` | `#FFF9FB` | Nền hồng cực nhạt **đề xuất**, không phải màu brand được xác nhận |
| `text.body` | `#25253D` | Màu chữ nội dung **đề xuất**, cần kiểm tra accessibility |
| `border.subtle` | `#E9E6EB` | Viền mảnh **đề xuất** |

**Usage:** khoảng 75–85% bề mặt nền trắng/sáng; xanh để định hướng và hành động chính; hồng để nhấn nhỏ. Tỷ lệ là định hướng thiết kế, không phải quy chuẩn brand chính thức.

**Accessibility:** primary button nền `#000F7F`, chữ trắng; không sử dụng chữ trắng nhỏ trên `#F0547A` nếu chưa kiểm tra độ tương phản; tránh dùng màu đơn độc để truyền đạt trạng thái lỗi/chờ duyệt.

### 1.2. Typography

- Headline: kiểu chữ có cá tính, hiện đại nhưng dễ đọc tiếng Việt; đề xuất thử **Be Vietnam Pro** hoặc **Plus Jakarta Sans** (font thực tế cần xác nhận quyền sử dụng và logo).
- Body & form: **Be Vietnam Pro** hoặc **Inter**, độ đọc tốt ở mobile.
- H1 desktop 48–64 px, mobile 32–40 px; H2 desktop 30–40 px, mobile 24–30 px; body 14–16 px; line-height thoáng.
- Không dùng quá 2 font families, không viết toàn bộ heading bằng uppercase.

### 1.3. Layout / components

- Content max-width khoảng 1200–1280 px; desktop 12-column grid; mobile 4-column grid; spacing nhất quán theo thang 4/8 px.
- Card sản phẩm: ảnh tỷ lệ thống nhất (ưu tiên 4:5 hoặc 1:1), tên, giá/giá từ, 1 hành động chính; không chèn sticker, icon trang trí dày.
- Button: primary xanh, secondary outline xanh hoặc text link; border-radius 8–12 px, không gradient/glow.
- Form: label phía trên, lựa chọn bằng radio/tile/chip rõ ràng; validation gần trường nhập.
- Icons: outline nhất quán. Chuyển động nhẹ 150–250 ms; tránh slider hero tự chạy, parallax, confetti.
- Ảnh sản phẩm: ưu tiên ảnh Cake Crush thật, tone ánh sáng sạch; có quy định crop desktop/mobile; ảnh minh họa phải được đánh dấu là mock trong demo.
- Logo: dùng asset logo gốc từ Google Drive, không tự dựng lại bằng text hay thay màu tùy tiện; cần xác nhận phiên bản ngang/đứng và khoảng trống an toàn.

### 1.4. Responsive & accessibility

- Mobile-first từ 360 px; desktop từ 1024 px. Tap target tối thiểu 44×44 px.
- Header gọn, có search và cart; sticky CTA dưới trên PDP/customizer mobile nhưng không che nội dung hoặc các trường form.
- Có focus state, label đủ nghĩa, alt ảnh, loading/skeleton, empty/error states; hỗ trợ điều hướng bằng bàn phím ở bước chọn cấu hình.

## 2. Information Architecture (sitemap)

- `/` — Homepage
- `/banh` — Product Catalog
- `/banh/:slug` — Product Detail
- `/tu-thiet-ke` — Chọn dòng bánh để custom
- `/tu-thiet-ke/:category` — Cake Customizer
- `/gio-hang` — Cart
- `/gui-yeu-cau` — Request Submission / thông tin khách và nhận bánh (không phải trang thanh toán)
- `/yeu-cau/:orderCode` — Request Receipt / trạng thái chờ sale xác nhận; nút mở chat gắn mã yêu cầu
- `/chinh-sach-dat-banh`, `/lien-he` — thông tin hỗ trợ

**Không tạo danh mục web tự phục vụ cho bánh cưới/khai trương/sự kiện, bánh tầng sự kiện hoặc bánh lễ ở giai đoạn này.** Có thể đặt liên kết nhẹ “Bánh sự kiện? Liên hệ tư vấn” trong footer/help, nhưng không cho checkout tự động nếu chưa có rule và xác nhận.

## 3. Homepage

### 3.1. Header

Logo chính thức bên trái; menu desktop: `Sản phẩm` · `Tự thiết kế` · `Hướng dẫn đặt bánh` (nếu nội dung đã sẵn) · Search icon · Cart icon. Mobile: logo, search, cart, menu. Header sticky nhẹ, nền trắng.

### 3.2. Hero — đã chốt nội dung

- **H1:** `Made for your moments.`
- **Subheading:** `Những chiếc bánh dành riêng cho khoảnh khắc của bạn.`
- **Primary CTA:** `Khám phá bánh` → `/banh`
- **Secondary CTA:** `Tự thiết kế bánh` → `/tu-thiet-ke`
- Visual: một ảnh bánh chủ đạo của thương hiệu, bố cục editorial, nhiều khoảng trắng.
- Desktop: đề xuất split layout text/image hoặc ảnh trên text nếu image asset phù hợp; mobile: text và CTA hiển thị sớm, ảnh crop riêng, tránh hero quá cao.
- Không chèn nhiều nhãn, quảng cáo, vòng carousel hoặc CTA thứ ba.

### 3.3. Các section tiếp theo (thứ tự đề xuất)

1. **Explore Categories:** 4–6 dòng nổi bật, link “Xem tất cả”; không trưng toàn bộ 18 dòng ở trang chủ.
2. **Featured Cakes:** 4–8 mẫu bánh đẹp, có tên, giá/giá từ (nếu xác minh), link xem chi tiết.
3. **Make It Yours:** giới thiệu ngắn tính năng tùy chỉnh, 1 CTA đến `/tu-thiet-ke`.
4. **How To Order:** chỉ 3 bước: Chọn bánh → Gửi yêu cầu → Sale xác nhận qua chat; không hứa đã xác nhận sản xuất nếu đơn còn chờ duyệt.
5. **Footer:** chính sách, kênh liên hệ, thông tin cửa hàng đã xác minh.

## 4. Product Catalog

- Có các danh mục gốc được quản trị bởi Master Pricing Data. **Giữ 18 danh mục đã chốt ở tầng dữ liệu**, nhưng **không gán bừa tên toàn bộ 18 danh mục** khi chưa có danh sách nguồn đầy đủ.
- Lọc theo dòng bánh, nhu cầu (nếu có dữ liệu), dạng bánh, khoảng giá (nếu giá đủ tin cậy); sắp xếp đề xuất / mới nhất / giá khi dữ liệu hợp lệ.
- Mousse và Tiramisu hiển thị là **dòng bánh**; khách chọn `Ổ` / `Ly` trong trang dòng hoặc chi tiết sản phẩm, không tách tràn lan thành các menu ngang cấp.
- Card có ảnh, tên, mô tả cực ngắn, giá `Từ ...` khi có điều kiện pricing rõ; nếu chưa có giá chuẩn thì `Liên hệ để nhận giá`/`Cần tư vấn`, không thay bằng giá giả không gắn nhãn.
- Search theo tên/mẫu; empty state hướng dẫn đổi bộ lọc.

## 5. Product Detail Page (PDP)

**Left/top:** gallery ảnh 3–6 ảnh, zoom; thông tin ảnh mô phỏng nếu demo. **Right/below:** tên bánh, mô tả, giá/giá từ hoặc trạng thái tư vấn, size/khẩu phần, vị, dạng bánh (nếu có), trang trí có sẵn, thời gian chuẩn bị dự kiến (chỉ khi có rule), chính sách đổi yêu cầu.

- Chỉ cho custom thuộc tính được đánh dấu `editable` bởi sản phẩm/dòng bánh.
- Khách có thể thay đổi thuộc tính → pricing refresh; thay đổi nào vượt rule sẽ chuyển báo giá cần tư vấn.
- CTA `Thêm vào giỏ` với hàng có cấu hình đủ điều kiện; `Gửi yêu cầu tư vấn` cho yêu cầu không thể báo giá tự động.
- Không đồng nhất “đã thêm giỏ” và “đã được duyệt sản xuất”.

## 6. Cake Customizer

### 6.1. Entry

Chọn **dòng bánh** trước; hiện các trường hợp lệ theo dòng. Không bắt khách chọn “bánh tầng” như loại bánh phổ thông. Các yêu cầu cưới/khai trương/sự kiện phức tạp → tư vấn riêng.

### 6.2. Wizard (đề xuất 4 bước)

1. **Chọn bánh:** dòng bánh và dạng (ổ/ly khi áp dụng).
2. **Thông số:** size, khẩu phần, vị/cốt/kem (nếu áp dụng, theo rule).
3. **Trang trí:** màu sắc, mức decor, chữ trên bánh, hoa/trái cây/hình vẽ/phụ kiện theo allowlist; ảnh tham khảo chỉ là đính kèm yêu cầu, không tự nhận diện/tính giá AI trong bản đầu.
4. **Kiểm tra:** ảnh tham khảo, cấu hình, giá tham khảo chi tiết/giá từ/trạng thái cần tư vấn, ghi chú, thêm giỏ hoặc gửi tư vấn.

- Progress bar rõ bước; nút Back/Next; autosave local UI state trong phiên demo nếu có.
- Hiện các trường có liên quan, không phô tất cả custom options cho mọi dòng.
- Khi thay đổi ảnh/vẽ phức tạp → `Cần Cake Crush xác nhận`.
- Mock preview không được mô tả là ảnh bánh sẽ giao chính xác.

## 7. Pricing & Validation

### 7.1. Nguồn dữ liệu

Master Pricing Data v0.1 được tóm tắt có 18 danh mục, 94 cấu hình giá nền, 526 dòng giá theo cấp decor, 35 quy tắc custom, 215 mục giá sản phẩm/set và 26 vấn đề cần rà soát. **Số liệu này là metadata được ghi trong tài liệu tổng hợp**, không phải xác nhận đã kiểm định trực tiếp từng hàng dữ liệu. Giá thật chưa được Cake Crush phê duyệt để auto-sell.

### 7.2. Quy trình pricing (đề xuất)

`category/product + variant + size + flavors + decor tier + additions + effective price version` → `base_price + valid surcharges - valid discount` → `pricing_status`.

**3 trạng thái:**
- `priced`: đủ rule để tính **giá dự kiến trên web**, hiện tổng và các phụ phí; **chưa phải giá sale đã chốt**.
- `from_price`: chỉ có giá tối thiểu/cấu hình khởi điểm, hiển thị `Từ ...`; không cam kết đây là tổng giá.
- `consultation_required`: rule thiếu, yêu cầu vượt điều kiện, ảnh phức tạp hoặc dữ liệu chưa xác minh; hiển thị `Cần tư vấn để xác nhận giá` và điều hướng gửi yêu cầu.

**Không được:** tự ước lượng giá dựa trên hình ảnh, tự cộng phụ phí tùy ý, dùng giá có anomaly làm giá live, đưa giá dự kiến thành giá cuối cùng hoặc coi yêu cầu web là đơn đã chốt khi còn missing rule.

### 7.3. Dự thảo validation

- Kiểm tra required fields, option dependency, size/decoration compatibility, quantity, branch-specific availability, cutoff date/time trước khi cho gửi đơn.
- Ngày nhận và lead time **chưa có rule chính thức** → UI demo dùng dữ liệu mô phỏng rõ trạng thái, backend thật cần policy theo chi nhánh.
- Cảnh báo khi khách chuyển cấu hình làm thay đổi giá; luôn cập nhật tổng tiền.

## 8. Giỏ yêu cầu, gửi yêu cầu & bàn giao qua chat (đã chốt định hướng)

### 8.1. Nguyên tắc kinh doanh

Website là kênh **tư vấn trước bán hàng / thu thập yêu cầu**, không phải kênh giao dịch tự chốt. Website không thu tiền, không yêu cầu đặt cọc, không xác nhận giá cuối, không xác nhận năng lực nhận sản xuất. **Sale là người kiểm tra đơn, chốt lại giá, xác nhận chi tiết lần cuối và hướng dẫn khách hoàn tất đặt hàng trong chat.**

Cần phân biệt rõ:
- `requestCode`: mã **yêu cầu đặt bánh**, dùng tra cứu và mở hồ sơ cho sale; không đồng nghĩa mã đơn đã được chốt/đã thanh toán.
- `estimatedPrice`: giá website tính dự kiến theo rule (nếu đủ dữ liệu), không phải giá cuối cùng.
- `finalQuote`: giá sale xác nhận sau khi kiểm tra.
- `confirmedOrderCode`: chỉ phát sinh nếu quy trình vận hành về sau có tạo đơn bán đã chốt; không dùng thay `requestCode`.

### 8.2. Luồng customer-to-sale

1. Khách chọn bánh / tùy chỉnh / cho vào **Giỏ yêu cầu**.
2. Web hiển thị tổng giá **dự kiến** nếu đủ rule, hoặc `Cần tư vấn`; đặt ghi chú `Giá và khả năng nhận bánh sẽ được Cake Crush xác nhận qua chat`.
3. Khách nhập tên, số điện thoại, kênh liên hệ/chat, ngày giờ nhận mong muốn, hình thức nhận, chi nhánh/địa chỉ nếu áp dụng và ghi chú.
4. Khách nhấn **`Gửi yêu cầu & trao đổi với Cake Crush`**. Backend lưu yêu cầu trước, tạo mã duy nhất và snapshot cấu hình, ảnh tham khảo, giá dự kiến, thời điểm gửi.
5. Backend tạo/đính kèm hồ sơ xử lý cho sale và liên kết mã yêu cầu với một cuộc chat; nếu chưa có tích hợp chat, có thể mở deep link kèm mẫu tin nhắn chứa mã và đường dẫn tra cứu (phải có trạng thái bàn giao rõ ràng).
6. Trang kết quả hiển thị `Đã ghi nhận yêu cầu #...` cùng trạng thái **`Chờ Cake Crush tư vấn và xác nhận`**, nút **`Mở chat với Cake Crush`** và nút **`Sao chép mã yêu cầu`**.
7. Sale mở từ chat vào **hồ sơ yêu cầu theo mã** → kiểm tra cấu hình/ảnh/giá, khả năng làm và lịch nhận → trao đổi, chỉnh sửa báo giá nếu cần → gửi thông tin cuối cùng cho khách xác nhận.
8. Chỉ sau khi khách và sale cùng xác nhận mới chuyển sang trạng thái `Đã chốt với sale`. Thanh toán/đặt cọc (nếu cần) được hướng dẫn **ngoài website**, theo quy trình Cake Crush.

**Điểm cần tránh:** Không được chỉ mở app chat rồi coi là gửi yêu cầu thành công. Phải lưu hồ sơ và requestCode trước; nếu không mở chat được, khách vẫn có mã, sale vẫn tra cứu được và có thể xử lý liên hệ từ số điện thoại (theo chính sách đồng ý liên hệ).

### 8.3. Giỏ yêu cầu

Mỗi item lưu ảnh, productId, số lượng, cấu hình và option snapshot, giá dự kiến/pricing status, ghi chú, tệp ảnh tham khảo (nếu có). Khách có thể sửa/xóa trước khi gửi. CTA không dùng `Thanh toán` hay `Chốt đơn` mà dùng `Tiếp tục gửi yêu cầu`.

### 8.4. Request Submission Form

- **Bắt buộc:** tên, số điện thoại, ngày giờ nhận mong muốn, ít nhất 1 sản phẩm/yêu cầu, đồng ý chính sách liên hệ và xử lý dữ liệu cần thiết.
- **Theo điều kiện:** hình thức nhận (tại cửa hàng / giao), chi nhánh, địa chỉ giao, kênh chat ưu tiên, ghi chú, ảnh tham khảo.
- **Tóm tắt bên cạnh form:** sản phẩm, cấu hình, số lượng, giá dự kiến (nếu có), dòng giải thích giá cần sale xác nhận.
- **Không có:** nhập thông tin thẻ, cổng thanh toán, nút `Đặt hàng và thanh toán`, thông báo `Đơn hàng được xác nhận`.

### 8.5. Màn hình đã gửi yêu cầu

- Headline: **`Cake Crush đã ghi nhận yêu cầu của bạn!`**
- Dòng phụ: `Mã yêu cầu: CC-...`.
- Trạng thái: `Chờ sale kiểm tra và xác nhận`.
- Mô tả: `Vui lòng trao đổi với Cake Crush qua chat để xác nhận mẫu bánh, giá cuối cùng và thời gian nhận.`
- Primary CTA: **`Mở chat với Cake Crush`** (phụ thuộc kênh chat thật được phê duyệt).
- Secondary CTA: `Sao chép mã yêu cầu`.
- Tertiary: `Xem lại yêu cầu` (chỉ xem dữ liệu không nhạy cảm qua link công khai; thông tin khách cần xác thực).

### 8.6. Bàn giao chat & sale workspace

- **Source of truth:** backend `OrderRequest`, không phải nội dung tin nhắn chat do khách tự sửa.
- Tin nhắn chat mẫu gồm mã yêu cầu, mô tả ngắn, link mở hồ sơ cho sale; **không chứa toàn bộ số điện thoại, địa chỉ, ghi chú nhạy cảm** trong URL.
- Sale view theo `requestCode`: tóm tắt khách và kênh liên hệ, ngày nhận, địa điểm, sản phẩm/cấu hình, ảnh, giá web dự kiến và lý do `consultation_required`, lịch sử sửa giá, trạng thái, người xử lý.
- Sale actions: nhận xử lý, yêu cầu bổ sung thông tin, ghi giá cuối và lý do điều chỉnh, gửi báo giá lại trong chat, đánh dấu khách đã xác nhận, từ chối/huỷ nếu không thể sản xuất.
- Quy tắc phân quyền: link hồ sơ sale yêu cầu đăng nhập; link/mã chỉ là định danh, **không là mật khẩu**; audit giá và trạng thái.
- Idempotency: submit lặp không tạo nhiều mã; chat chuyển thất bại vẫn bảo toàn request. Tách `request_saved`, `chat_handoff_pending`, `chat_handoff_sent` và `chat_handoff_failed` để vận hành kiểm tra.

### 8.7. Trạng thái nghiệp vụ (đề xuất)

`draft` → `submitted` → `awaiting_sales_review` → `in_consultation` → (`awaiting_customer_confirmation` / `needs_changes` / `declined`) → `confirmed_by_sales` → `in_production` → `ready` → `completed`.

Cho phép `cancelled`. Không đặt trạng thái `paid`/`confirmed` ngay sau hành động gửi yêu cầu trên web. `confirmed_by_sales` chỉ được set sau thao tác sale và ghi nhận khách đã đồng ý, không phải tự động.

### 8.8. Quyết định tích hợp còn mở

- **Chưa xác định:** chat cụ thể là Zalo OA, Messenger, widget chat web hay kênh nội bộ. Không hardcode nhà cung cấp hoặc khẳng định deep link tự đính kèm được hồ sơ.
- Cần chọn: chat gửi message tự động hay khách phải bấm gửi; sales inbox tập trung hay mỗi chi nhánh; lịch sử hội thoại được lưu ở đâu; chiến lược fallback khi khách không có app chat; người/nhóm sale nhận đơn; SLA trả lời.
- Đề xuất kiến trúc `ChatHandoffAdapter` với provider config, messageTemplate, requestCode, staffDashboardUrl và trạng thái gửi; dùng mock adapter khi dựng UI.

## 9. Data model & API contracts — draft

Các entity chính:

| Entity | Trường cốt lõi |
|---|---|
| `Category` | id, slug, name, displayOrder, active, modes |
| `Product` | id, categoryId, name, description, photos, availableVariants, editableOptions, pricingRef, status |
| `OptionGroup` | id, productOrCategoryId, label, type, required, values, constraints |
| `PriceRule` | id, effectiveAt, priceVersion, matchConditions, basePrice, surcharges, flags |
| `CartItem` | id, productId, configSnapshot, qty, priceSnapshot, pricingStatus |
| `OrderRequest` | requestCode, customer, contactChannel, fulfillment, items, estimatedPrice, pricingStatus, reviewStatus, assignedSaleId?, submittedAt |
| `SalesQuote` | requestCode, revision, finalPrice, adjustments, notes, quotedBy, quotedAt, customerAcknowledgedAt? |
| `ChatHandoff` | requestCode, provider, conversationId?, handoffStatus, deepLink?, lastAttemptAt, error? |

Endpoints dự kiến (không coi là API đã tồn tại):

- `GET /api/categories` / `GET /api/products?category=...`
- `GET /api/products/:id` / `GET /api/configuration-schema?productId=...`
- `POST /api/pricing/quote` → {status, total?, fromPrice?, breakdown?, warnings[]}
- `POST /api/order-requests` → {requestCode, status: "submitted", handoffStatus}
- `POST /api/order-requests/:requestCode/chat-handoff` → {status, chatUrl?} (idempotent, integration-specific)
- `GET /api/sales/order-requests/:requestCode` (staff auth bắt buộc)
- `PATCH /api/sales/order-requests/:requestCode/quote` (sale permission + audit log)
- `PATCH /api/sales/order-requests/:requestCode/status` (sale permission + valid transition)
- `GET /api/order-requests/:requestCode/public-summary` (hạn chế thông tin/ủy quyền phù hợp)

Frontend nên tách `mockData` và `pricingAdapter` để chuyển sang backend thật mà không viết lại UI.

## 10. UI States & Copywriting

- Loading, empty cart, no results, unavailable option, price unknown, quote required, invalid date, form submission success/failure, backend unavailable.
- Câu chữ rõ: `Giá dự kiến`, `Từ ...`, `Cần tư vấn`, `Chờ sale xác nhận` chỉ khi đúng ngữ nghĩa.
- Ngôn ngữ giao diện tiếng Việt; H1 Hero tiếng Anh theo branding; CTA ngắn, có động từ.
- Không dùng những lời khẳng định thiếu dữ liệu như `Giao trong 2 giờ`, `Đã có tại mọi chi nhánh`.

## 11. Priority & implementation phases

### Phase 1 — Clickable UI demo

- Design tokens + responsive components.
- Homepage, Catalog, PDP, Customizer, Giỏ yêu cầu, Gửi yêu cầu, Xác nhận đã ghi nhận, Chat handoff mock và màn hình tra cứu yêu cầu cho sale.
- Mock catalog & pricing statuses, không đưa giá không xác minh thành giá chính thức.
- Chuẩn bị data adapters, test các hành trình chính và các trạng thái lỗi.

### Phase 2 — Business rule alignment

- Import/clean Master Pricing thật, rà soát 26 vấn đề dữ liệu.
- Mapping ảnh mẫu → sản phẩm → giá/option; phê duyệt logic per category.
- Chốt lead time, cutoff, chi nhánh, fulfillment, quy trình sale xác nhận giá và hướng dẫn thanh toán ngoài website, cancellations.
- Triển khai sales workspace xem yêu cầu theo mã, sửa báo giá có lịch sử, chốt với khách qua chat.

### Phase 3 — Production integrations

- Pricing Engine chính thức; đồng bộ OMS/POS chỉ sau khi rõ ownership và data flow.
- Tích hợp nền tảng chat chính thức, thông báo tới sale và OMS/POS khi quy trình được xác nhận; **không thêm thanh toán web** trừ khi có quyết định nghiệp vụ mới.
- Analytics, SEO, performance, privacy, security review và QA.

## 12. Acceptance criteria — UI demo

- Hai đường vào `Khám phá bánh` và `Tự thiết kế bánh` hoạt động xuyên suốt.
- Catalog lọc được; Mousse/Tiramisu có chọn ổ/ly bên trong; sự kiện và lễ không bị thêm thành danh mục tự phục vụ.
- PDP và Customizer chỉ hiển thị option phù hợp từng dòng.
- Trạng thái giá `priced` / `from_price` / `consultation_required` được biểu diễn đúng; thay đổi option cập nhật preview và quote mock.
- Giỏ cho sửa/xóa item; gửi yêu cầu validate và tạo mã giả lập; có CTA mở chat và fallback khi deep link thất bại.
- Trang xác nhận chỉ nói đã ghi nhận yêu cầu, hướng dẫn chat với sale; không có nút chốt đơn hay thanh toán. Sale mock view mở được yêu cầu bằng mã, ghi giá cuối và xác nhận với khách.
- Mọi màn hình usable trên 360 px, 768 px, 1280 px; sử dụng đúng brand tokens.

## 13. Build prompt — có thể copy vào công cụ vibe coding

> Build a responsive Vietnamese-first, minimal modern bakery e-commerce prototype for Cake Crush. Use the following official brand colors: Dark Imperial Blue #000F7F as primary headings/navigation/primary CTAs; Brink Pink #F0547A for restrained accents; Piggy Pink #FFE6EC for soft backgrounds; white as main background. Keep the interface clean, editorial, image-led and mobile-first. Use elegant readable typography, ample whitespace, consistent product grid, subtle borders and restrained transitions. Homepage hero H1: “Made for your moments.”, subtitle: “Những chiếc bánh dành riêng cho khoảnh khắc của bạn.”, primary CTA “Khám phá bánh” linking to product catalog, secondary CTA “Tự thiết kế bánh” linking to customizer. Build these functional views: homepage, catalog with categories/filter/search, product details, multi-step customizer, estimated live pricing mock, request cart, request submission form, request receipt with request code, chat handoff CTA, and a simple authenticated mock sales request view searchable by code. Use type-safe mock data and a replaceable pricing adapter. Never present fabricated numbers as real Cake Crush prices. Support pricing states priced, from_price, consultation_required. Mousse and Tiramisu are category-level lines where customers select whole cake or cup inside; do not list wedding/event/tiered event cakes or seasonal holiday cakes in the normal self-service catalog. Event cakes are consultation only. Build all normal purchasing content in Vietnamese. Website is a lead/request collection flow, NOT an online purchase flow: no checkout payment, no final order confirmation on web. On submit persist a request first, issue a unique request code, then hand off to chat; sales must open the request by code, review options and estimated price, send final quote and ask the customer to confirm in chat. Show explicit chat handoff failed/retry states, never lose the saved request. The receipt must say the request is received and pending sales review rather than production confirmed. Do not invent official logo art; provide a branded logo asset slot with a temporary text fallback clearly marked as placeholder. Include desktop/tablet/mobile layouts, empty/error/loading states, accessible forms and keyboard navigation. Do not integrate payments, KiotViet or actual AI photo pricing at this stage. Use a ChatHandoffAdapter mock without pretending to automatically send external messages or to have verified a real chat provider.

## 14. Open decisions (cần chốt trước production)

1. Bản danh sách 18 danh mục chính thức, mã category, thứ tự hiển thị.
2. Asset logo chính thức và ảnh sản phẩm có quyền sử dụng.
3. Bảng giá duyệt, rule decor và logic xử lý 26 vấn đề dữ liệu.
4. Khả năng nhận/giao, giờ cutoff, lịch nghỉ, chi nhánh, khu vực vận chuyển.
5. Thanh toán trước / đặt cọc / hoàn huỷ / xác nhận đơn.
6. Nguồn trạng thái đơn (website riêng, OMS, KiotViet, hoặc quy trình sale).

---

**Change log v0.1 → v0.2:** Chốt Hero A; chốt 3 màu thương hiệu; thêm visual tokens và quy chuẩn mobile-first; làm rõ Catalog/PDP/Customizer/Pricing/Checkout; phân biệt giá demo và giá phê duyệt; tách nhận yêu cầu và xác nhận sản xuất; bổ sung acceptance criteria & build prompt.
