# Hướng Dẫn Cài Lên Smart TV & Tự Cập Nhật Tập Mới (2026)

Ứng dụng: **Chú Đầu Hộp & Bé Cún Vàng — Phiêu Lưu Tự Lập** (`com.chudauhop.tulap.tv`)  
Phiên bản mới nhất: **`ChuDauHop-TuLap-TV-v1.0.1.apk`** (`versionCode 2`, `targetSdk 36`, `minSdk 24`)

---

## Các đường dẫn GitHub đã gắn sẵn trong bản `v1.0.1`

Repository: **`https://github.com/vddinh89/video-man`**
- Nhánh mã nguồn sạch: **`kids-series-engine`**
- Nhánh dữ liệu TV (tự động cập nhật, không làm nặng mã nguồn): **`tv-feed`**
- Link **`catalog.json` mặc định (đã gắn cứng trong app):**  
  `https://raw.githubusercontent.com/vddinh89/video-man/tv-feed/catalog.json`
- Link tải trực tiếp file APK (cho app *Downloader* trên TV sau khi bật Public):  
  `https://raw.githubusercontent.com/vddinh89/video-man/tv-feed/apk/ChuDauHop-TuLap-TV-latest.apk`
- Link Chính sách Quyền riêng tư (sau khi bật GitHub Pages nhánh `tv-feed` / `/ (root)`):  
  `https://vddinh89.github.io/video-man/privacy-policy.html`

> **Bước kích hoạt 1 lần duy nhất (~10 giây) trên GitHub:**  
> Hiện `vddinh89/video-man` đang để chế độ **Private**. Để TV nhà bạn tự tải `catalog.json` và stream video không cần đăng nhập:
> 1. Vào **`https://github.com/vddinh89/video-man/settings`** → **Danger Zone → Change repository visibility → Public**.
> 2. *(Khi chuẩn bị nộp Google Play)* Vào **Settings → Pages → Branch: `tv-feed`, Folder: `/ (root)` → Save** để kích hoạt link Privacy Policy công khai.

---

## Phần A — Thiết bị tương thích & 3 cách cài file APK lên TV

### Thiết bị hỗ trợ
- **Android TV / Google TV:** Sony, TCL, Casper, Xiaomi TV, Coocaa, Sharp, Philips.
- **TV Box / Stick:** Xiaomi Mi Box / TV Stick, FPT Play Box, Viettel TV360 Box (Android TV), Chromecast with Google TV, Amazon Fire TV Stick.
- **Điện thoại / Máy tính bảng Android** (cài thử nhanh được vì `leanback` không bắt buộc).

> **Lưu ý:** TV **Samsung (Tizen)** và **LG (WebOS)** không chạy file `.apk` Android (cần gắn thêm TV Box / Chromecast with Google TV, hoặc mở file `tap-01-tuong-tac.html` qua trình duyệt TV).

### Cách 1 — USB (dễ & ổn định nhất)
1. Chép `ChuDauHop-TuLap-TV-v1.0.1.apk` vào USB (FAT32/exFAT) → cắm vào TV.
2. Cài app quản lý file (**FX File Explorer** hoặc **X-plore**) từ CH Play.
3. Bật **Cài đặt TV → Ứng dụng → Bảo mật & hạn chế → Cài đặt ứng dụng không xác định** cho app đó.
4. Mở USB → bấm **`ChuDauHop-TuLap-TV-v1.0.1.apk`** → **Cài đặt → Mở**. *(Nếu đang có bản `v1.0.0`, cài đè trực tiếp sẽ giữ nguyên toàn bộ Ngôi Sao và hồ sơ bé!)*

### Cách 2 — Không dây từ điện thoại (*Send Files to TV*)
1. Cài **Send Files to TV** trên cả điện thoại Android và TV (cùng Wi-Fi).
2. Gửi `ChuDauHop-TuLap-TV-v1.0.1.apk` sang TV → bấm **Cài đặt**.

### Cách 3 — Tải trực tiếp trên TV (*Downloader by AFTVnews*)
Sau khi bật **Public** cho `vddinh89/video-man`, mở app **Downloader** trên TV và nhập thẳng:  
`https://raw.githubusercontent.com/vddinh89/video-man/tv-feed/apk/ChuDauHop-TuLap-TV-latest.apk`

---

## Phần B — Thêm tập mới KHÔNG cần build lại APK

1. Render & đóng gói Tập `N` bình thường (`python3 scripts/kids-tts-timeline.py --episode N`, `kids-build-audio.py`, `render-kids-episode.py`, `package-kids-episode.py`).
2. Chạy **1 lệnh duy nhất**:
   ```bash
   python3 scripts/publish-tv-episode.py --episode N
   ```
   Script sẽ tự nén 3 clip HD 720p (`intro.mp4`, `branch_a.mp4`, `branch_b.mp4`) + `thumbnail.jpg`, cập nhật `catalog.json` và đẩy lên nhánh **`tv-feed`** của `vddinh89/video-man`.
3. Lần tiếp theo mở app **Chú Đầu Hộp TV v1.0.1**, TV **tự động tải `catalog.json` mới** và mở khóa Tập `N` cùng ảnh bìa 3D mà **không phải cài lại APK**!  
   *(Cũng có thể vào **🔒 Phụ huynh → ↩ Mặc định → 🔄 Lưu & Đồng bộ tập mới** để ép làm mới ngay lập tức.)*

---

## Phần C — Đăng ký tài khoản & Đưa lên Google Play (chuẩn 2026)

1. **Đăng ký Google Play Developer:** `https://play.google.com/console/signup` (phí **$25 USD một lần duy nhất**).
   - **Cá nhân (Personal):** Xác minh CCCD/Hộ chiếu; tài khoản tạo sau 13/11/2023 bắt buộc chạy **Closed Testing ≥ 12 tester liên tục trong 14 ngày** trước khi mở Production.
   - **Tổ chức / Doanh nghiệp (Organization):** Cần giấy phép & mã **D-U-N-S**, được miễn 12 tester / 14 ngày.
2. **Đóng gói file `.aab`:** Mở thư mục `tv-app/` bằng **Android Studio** (đã cấu hình sẵn `targetSdk 36`, `versionCode 2`), chạy `python3 scripts/generate-tv-assets.py`, rồi vào **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)** với Upload Keystore riêng & bật **Play App Signing**.
3. **Bật Android TV & điền hồ sơ:** *Advanced settings → Form factors → **Android TV***; dùng sẵn `icon_512.png`, `tv_banner_1280x720.png`, `feature_graphic_1024x500.png` (trong Google Drive `TV-App-Android`), ≥ 2 ảnh chụp màn hình TV 16:9, và URL `https://vddinh89.github.io/video-man/privacy-policy.html`.
4. **Tuân thủ Families Policy:** Không quảng cáo, không chat, không IAP, Data safety *"Không thu thập dữ liệu"*, Cổng Phụ huynh toán học đã tích hợp sẵn, giữ ghi công CC BY 4.0 cho nhạc nền (*Kevin MacLeod, incompetech.com*).
