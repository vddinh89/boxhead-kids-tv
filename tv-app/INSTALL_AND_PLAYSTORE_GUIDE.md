# Hướng Dẫn Cài Lên Smart TV & Đăng Ký Đưa Lên Google Play (2026)

Ứng dụng: **Chú Đầu Hộp & Bé Cún Vàng — Phiêu Lưu Tự Lập** (`com.chudauhop.tulap.tv`)  
File cài đặt sẵn: **`ChuDauHop-TuLap-TV-v1.0.0.apk`** (đã nhúng sẵn **Tập 1 HD 720p xem offline 100%**, bảng sưu tầm Ngôi Sao Tự Lập, hồ sơ bé, Cổng Phụ huynh toán học, hẹn giờ xem và danh sách 15 tập).

---

## Phần A — Thiết bị tương thích & 3 cách cài file APK lên TV

### ✅ Thiết bị hỗ trợ
- **Android TV / Google TV:** Sony, TCL, Casper, Xiaomi TV, Coocaa, Sharp, Philips chạy Android TV/Google TV.
- **TV Box / Stick:** Xiaomi Mi Box / TV Stick, FPT Play Box, Viettel TV360 Box (Android TV), Chromecast with Google TV, Amazon Fire TV Stick.
- **Máy tính bảng / điện thoại Android** (cài thử nhanh được vì `leanback` không bắt buộc).

> ⚠️ **Lưu ý:** TV **Samsung (Tizen)** và **LG (WebOS)** đời gốc **không chạy file `.apk` Android**. Nếu nhà dùng TV Samsung/LG, hãy gắn thêm **TV Box / Chromecast with Google TV** (~600k–1,2 triệu) hoặc dùng file web `tap-01-tuong-tac.html` qua trình duyệt TV.

### Cách 1 — Cài bằng USB (dễ & ổn định nhất)
1. Tải file `ChuDauHop-TuLap-TV-v1.0.0.apk` từ Google Drive vào máy tính, chép vào thư mục gốc của **USB** (định dạng FAT32/exFAT).
2. Cắm USB vào cổng USB sau lưng TV.
3. Trên TV, mở **CH Play (Google Play Store)** → cài app quản lý file như **FX File Explorer** hoặc **File Commander** hoặc **X-plore**.
4. Mở **Cài đặt TV** → **Ứng dụng** → **Bảo mật & hạn chế** (hoặc *Truy cập ứng dụng đặc biệt*) → **Cài đặt ứng dụng không xác định** → Bật **Cho phép** cho app quản lý file vừa cài.
5. Mở app quản lý file → vào USB → bấm chọn **`ChuDauHop-TuLap-TV-v1.0.0.apk`** → chọn **Cài đặt (Install)** → **Mở (Open)**!

### Cách 2 — Gửi không dây từ điện thoại sang TV (**Send Files to TV**)
1. Cài app **Send Files to TV** trên cả **điện thoại Android** và **Android TV** (cùng mạng Wi-Fi).
2. Trên điện thoại: tải file `.apk` về máy → mở *Send Files to TV* → chọn **Send** → chọn `ChuDauHop-TuLap-TV-v1.0.0.apk` → chọn tên TV.
3. Trên TV: mở *Send Files to TV* → chọn **Receive** → nhận xong bấm vào file → **Cài đặt** (nếu TV hỏi quyền, bật *Cho phép cài từ nguồn không xác định* cho *Send Files to TV*).

### Cách 3 — Tải trực tiếp trên TV bằng **Downloader by AFTVnews**
1. Trên TV, vào CH Play cài app **Downloader by AFTVnews** (logo màu cam).
2. Bật quyền *Cài đặt ứng dụng không xác định* cho Downloader.
3. Tạo link tải trực tiếp HTTPS cho file APK (ví dụ upload lên GitHub Releases công khai của repo hoặc máy chủ HTTPS) rồi nhập vào ô URL của Downloader → TV tự tải về và bật hộp thoại cài đặt.

### Điều khiển trên Remote TV
- **Trang chủ:** `◀ ▶` chọn tập · `▲` lên thanh menu (Hồ sơ bé / Sưu Tầm Sao / Phụ huynh) · `OK` xem ngay.
- **Khi đang xem đoạn mở đầu:** `OK` để tạm dừng / bỏ qua đến màn chọn A/B · `BACK` để về trang chủ.
- **Tại màn hình chọn A / B:** **`◀` (Trái) = Chọn A** · **`▶` (Phải) = Chọn B** · **`OK` = Xác nhận** (hỗ trợ cả phím số `1` / `2` nếu remote có bàn phím số).

---

## Phần B — Tự động cập nhật tập mới hằng ngày (không cần cài lại APK)

1. Mở app trên TV → chọn **`🔒 Phụ huynh`** → giải phép tính nhỏ (Parental Gate).
2. Tại ô **Đường dẫn catalog.json (HTTPS)**, nhập link HTTPS tới file `catalog.json` (mẫu chuẩn nằm trong `tv-app/store-assets/tv-catalog-template.json`).
3. Upload các file video `intro.mp4`, `branch_a.mp4`, `branch_b.mp4` của Tập 2, 3, ... lên host HTTPS (ví dụ **Cloudflare R2**, **Firebase Storage**, **AWS S3**, hoặc **GitHub Releases**) và cập nhật đường dẫn HTTPS trong `catalog.json`.
4. Bấm **`🔄 Lưu & Đồng bộ tập mới`** — mỗi lần mở app sau này, tập mới sẽ tự xuất hiện trên TV mà **không phải build hay nộp duyệt lại app**!

---

## Phần C — Đăng ký tài khoản & Đưa ứng dụng lên Google Play (Cập nhật quy định 2026)

### Bước 1: Đăng ký tài khoản Google Play Developer
1. Truy cập **https://play.google.com/console/signup** và đăng nhập bằng Gmail bạn muốn sở hữu app.
2. Nộp lệ phí đăng ký **$25 USD (một lần duy nhất)** bằng thẻ Visa/Mastercard quốc tế.
3. Chọn loại tài khoản:
   - **Tài khoản Cá nhân (Personal):** Chỉ cần CCCD/Hộ chiếu + xác minh địa chỉ. **Lưu ý quy định 2026:** tài khoản cá nhân tạo sau 13/11/2023 **bắt buộc chạy Closed Testing (Thử nghiệm kín) với ít nhất 12 người dùng (12 Gmail khác nhau) cài và giữ app liên tục trong 14 ngày** rồi mới được nộp đơn mở Production công khai.
   - **Tài khoản Tổ chức / Doanh nghiệp (Organization):** Cần giấy phép kinh doanh & mã **D-U-N-S** miễn phí từ Dun & Bradstreet (mất vài ngày–2 tuần), **được miễn** yêu cầu 12 tester / 14 ngày.

### Bước 2: Đóng gói file phát hành `.aab` bằng Android Studio
Google Play yêu cầu tải lên **`.aab` (Android App Bundle)** thay vì `.apk` cho ứng dụng mới:
1. Cài **Android Studio** trên máy tính Windows/Mac.
2. Kéo code nhánh `kids-series-engine`, mở thư mục **`tv-app/`** (đã có sẵn `settings.gradle`, `build.gradle`, `app/build.gradle` cấu hình **`targetSdk 36`** — đạt chuẩn 2026 cho cả Android TV lẫn điện thoại/máy tính bảng).
3. Sao chép các file media vào `tv-app/app/src/main/assets/` (chạy `python3 scripts/generate-tv-assets.py`).
4. Vào **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)** → tạo file **Upload Keystore** riêng (cất giữ an toàn, **KHÔNG** đẩy lên GitHub!) → bật **Play App Signing** khi tạo app trên Play Console.

> **Lưu ý:** File `ChuDauHop-TuLap-TV-v1.0.0.apk` được ký bằng khóa sideload thử nghiệm để cài thẳng lên TV; khi phát hành chính thức lên Google Play, hãy ký lại bằng Upload Keystore của riêng bạn!

### Bước 3: Bật Android TV & tải tài nguyên lên Play Console
Tất cả tài nguyên đồ họa và chính sách bảo mật **đã được tạo sẵn** trong thư mục Drive `TV-App-Android`:
1. **Bật form factor Android TV:** *Test and release → Advanced settings → Form factors → Add form factor → **Android TV***.
2. **Đồ họa cửa hàng (Store Listing):**
   - App icon (`512×512`): `icon_512.png`
   - TV Banner (`1280×720`): `tv_banner_1280x720.png`
   - Feature Graphic (`1024×500`): `feature_graphic_1024x500.png`
   - Ảnh chụp màn hình TV (`16:9`, tối thiểu 2 ảnh — chụp trực tiếp từ TV sau khi cài thử).
3. **Chính sách Quyền riêng tư (Privacy Policy):** Đưa file `privacy-policy.html` lên một URL HTTPS công khai miễn phí (nhanh nhất là **GitHub Pages** hoặc Netlify), rồi dán URL vào mục *App content → Privacy policy*.

### Bước 4: Tuân thủ Chính sách Trẻ em (**Google Play Families Policy**)
Khi chọn đối tượng mục tiêu có **trẻ em (ví dụ: 5 tuổi trở xuống, 6–8 tuổi)**, kiểm tra nhanh các mục sau trong *App content*:
- **Target audience & content:** Chọn nhóm tuổi trẻ em phù hợp; không bật quảng cáo.
- **Data safety:** Khai báo *"Không thu thập dữ liệu, không chia sẻ dữ liệu bên thứ ba"*.
- **Content rating (IARC):** Trả lời bảng hỏi — không bạo lực, không chat, không mua hàng → thường đạt nhãn **PEGI 3 / Everyone (Mọi lứa tuổi)**.
- **Parental Gate (Cổng Phụ huynh):** Đã tích hợp sẵn câu hỏi phép nhân trước khi vào *Cài đặt Phụ huynh*!
- **Bản quyền nhạc nền:** Giữ nguyên ghi công *Kevin MacLeod (incompetech.com), CC BY 4.0* trong mô tả cửa hàng.

### Bước 5: Lưu ý tiến độ duyệt Android TV
- Tạo bản phát hành ở track **Internal testing / Closed testing** (12 tester × 14 ngày nếu là tài khoản Cá nhân).
- Sau khi gửi duyệt Production + Android TV Quality Review, Google thường duyệt trong **3–7 ngày làm việc** (nhóm app trẻ em & Android TV có thể mất thêm vài ngày để nhân viên kiểm tra remote D-pad, banner 1280×720, không cắt biên overscan).
