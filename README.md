# Chú Đầu Hộp & Bé Cún Vàng — Phiêu Lưu Tự Lập (Android TV và LG webOS)

**Chú Đầu Hộp & Bé Cún Vàng — Phiêu Lưu Tự Lập** là ứng dụng phim hoạt hình tương tác 3D Voxel dành cho bé từ **3–7 tuổi** trên Smart TV. Thay vì chỉ ngồi xem thụ động, bé sẽ tự tay bấm điều khiển chọn **A hoặc B** để giúp Chú Đầu Hộp và Bé Cún Vàng vượt qua các tình huống quen thuộc hằng ngày, từ đó hình thành **4 thói quen tốt**: **gọn gàng**, **chăm chỉ**, **sạch sẽ** và **ham học hỏi**.

Mỗi tập đều có tình huống hài hước nếu chọn chưa hợp lý, phần thưởng **⭐ Ngôi Sao Tự Lập** khi chọn đúng, và màn chốt **💡 Bài Học Hôm Nay** ngắn gọn, dễ nhớ để bé hiểu rõ ý nghĩa câu chuyện.

---

## ✨ Tính năng nổi bật

- **Giao diện thân thiện cho TV (kiểu Netflix Kids):** Hình ảnh lớn, chữ rõ nét, tối ưu hoàn toàn cho remote TV với thao tác đơn giản (**◀ Trái = A · ▶ Phải = B · OK = Xác nhận**).
- **Xem ngay cả khi không có mạng:** Tập 1 (HD 720p) đã được tích hợp sẵn trong ứng dụng để cài xong mở lên là xem được ngay. Android tự cập nhật danh mục qua Internet. Bản web đọc danh mục khi tải trang. Gói IPK cần đóng gói lại khi thêm tập.
- **Bảng sưu tầm ⭐ Ngôi Sao Tự Lập:** Khích lệ bé hoàn thành đủ 15 tập để nhận trọn bộ huy hiệu tự lập.
- **Hỗ trợ nhiều hồ sơ bé:** Chuyển đổi nhanh hồ sơ cho từng bé trong nhà (*Bé Ngoan*, *Bé Bi*, *Bé Bống*, *Bé Na*, *Bé Bắp*), lưu sao riêng biệt trên thiết bị.
- **Cổng Phụ huynh & Hẹn giờ xem:** Bảo vệ cài đặt bằng câu hỏi phép nhân đơn giản, cho phép bố mẹ giới hạn thời gian xem hằng ngày (`10 / 20 / 30 phút/ngày` hoặc không giới hạn).
- **An toàn tuyệt đối cho trẻ em:** **Không quảng cáo · Không trò chuyện · Không mua hàng trong ứng dụng · Không thu thập dữ liệu cá nhân** (mọi hồ sơ và huy hiệu chỉ lưu cục bộ trên TV).

---

## LG webOS · Xem trên TV

Mở [bản web trên GitHub Pages](https://vddinh89.github.io/boxhead-kids-tv/tv/) trong trình duyệt TV và lưu dấu trang. Chỉ cần kết nối Internet. [Tải gói IPK và APK trên GitHub Releases](https://github.com/vddinh89/boxhead-kids-tv/releases/latest) để cài trên thiết bị tương ứng.


Ưu tiên **LG 50UP7550PTC** chạy webOS 6.x. Dùng trình duyệt tích hợp hoặc cài gói IPK qua Developer Mode. Không cần TV Box.

### Chạy thử trên mạng nội bộ (tùy chọn)

Từ thư mục có `package.json`, dùng Node.js 22 và chạy `npm ci` rồi `npm run tv:serve`. Trên TV cùng mạng, mở **Web Browser** và nhập địa chỉ HTTP của máy tính mà lệnh in ra (bỏ qua 127.0.0.1). Giữ máy tính hoạt động trong lúc xem. Chỉ mở trên mạng tin cậy, nhấn Ctrl+C để dừng.

[Hướng dẫn cài IPK, kiểm tra remote và chạy test](webos.md)

## 📥 Android TV · Tải file APK & cài đặt

- **Tải trực tiếp APK mới nhất (`v1.0.2` · `13,2 MB`):**  
  [ChuDauHop-TuLap-TV-latest.apk](https://raw.githubusercontent.com/vddinh89/boxhead-kids-tv/main/docs/apk/ChuDauHop-TuLap-TV-latest.apk)
- **Link dự phòng Google Drive (`ChuDauHop-TuLap-TV-v1.0.2.apk`):**  
  [Tải từ Google Drive](https://drive.google.com/file/d/1c0CgBT4YkoPSDTsaE9rcuIAKIf0TqdAp/view)
- **Trang giới thiệu & tải nhanh:**  
  [vddinh89.github.io/boxhead-kids-tv](https://vddinh89.github.io/boxhead-kids-tv/)

### Thiết bị tương thích
- **Android TV / Google TV:** Sony, TCL, Casper, Xiaomi TV, Coocaa, Sharp, Philips…
- **TV Box / Stick:** Xiaomi Mi Box / TV Stick, FPT Play Box, Viettel TV360 Box (Android TV), Chromecast with Google TV, Amazon Fire TV Stick.
- **Điện thoại / Máy tính bảng Android** (Android 7.0 trở lên, `minSdk 24`, `targetSdk 36`).


### 3 cách cài đặt nhanh lên TV

1. **Qua app *Downloader by AFTVnews* (nhanh nhất):**
   - Cài **Downloader** từ CH Play trên TV và bật quyền *Cài đặt ứng dụng không xác định* cho Downloader.
   - Nhập đúng đường dẫn sau vào Downloader để tự tải và cài đặt:
     ```text
     https://raw.githubusercontent.com/vddinh89/boxhead-kids-tv/main/docs/apk/ChuDauHop-TuLap-TV-latest.apk
     ```
2. **Qua USB:**
   - Chép file `ChuDauHop-TuLap-TV-v1.0.2.apk` vào USB và cắm vào TV.
   - Mở trình quản lý file trên TV (*FX File Explorer* hoặc *X-plore*), bật quyền *Cài đặt ứng dụng không xác định*, chọn file `.apk` rồi nhấn **Cài đặt → Mở**.
3. **Gửi không dây từ điện thoại (*Send Files to TV*):**
   - Cài **Send Files to TV** trên cả điện thoại Android và TV (cùng mạng Wi-Fi), gửi file `.apk` sang TV rồi bấm **Cài đặt**.

*(Khi có bản mới, bạn có thể cài đè trực tiếp mà không mất hồ sơ hay Ngôi Sao Tự Lập của bé.)*

### Hướng dẫn điều khiển bằng Remote TV
| Khu vực | Phím bấm |
| :--- | :--- |
| **Trang chủ** | `◀ ▶` chọn tập · `▲` lên thanh menu (Hồ sơ bé / Sưu Tầm Sao / Phụ huynh) · `OK` xem ngay |
| **Đang phát video** | `OK` tạm dừng / mở thanh điều khiển nhanh · `BACK` về trang chủ |
| **Màn hình chọn A / B** | `◀` (Trái) chọn **A** · `▶` (Phải) chọn **B** · `OK` xác nhận *(hoặc phím số `1` / `2`)* |

---

## 📺 Danh sách 15 tập — Mùa 1

| Tập | Tên tập | Thói quen | Bài học chính |
| :---: | :--- | :--- | :--- |
| 01 | Bí Mật "5 Phút Nữa" | Gọn gàng | Xong việc trước — Chơi càng vui, càng an toàn! |
| 02 | Chiếc Tivi Bí Thuật | Chăm chỉ | Làm xong việc nhà rồi xem tivi càng thích! |
| 03 | Trang Vở Bị Lãng Quên | Ham học hỏi | Học mỗi ngày một chút — Nhẹ nhàng mà giỏi nhanh! |
| 04 | Đôi Bàn Tay Xà Phòng | Sạch sẽ | Giữ sạch mỗi ngày — Cơ thể khỏe, nhà luôn thơm! |
| 05 | Chiếc Giường Ngủ Nướng | Gọn gàng | Khởi đầu gọn gàng — Cả ngày đều vui vẻ! |
| 06 | Chiếc Điều Khiển Trốn Tìm | Gọn gàng | Đồ vật có nhà — Cất đúng, tìm thật dễ! |
| 07 | Cuộc Đua Với Cây Bút Chì | Ham học hỏi | Làm xong đến nơi đến chốn — Niềm vui trọn vẹn! |
| 08 | Chậu Cây Khát Nước | Chăm chỉ | Chăm chỉ mỗi ngày — Niềm vui rồi sẽ nở hoa! |
| 09 | Chiếc Ba Lô Nặng Trịch | Gọn gàng | Chuẩn bị sẵn sàng — Ngày mới thật thảnh thơi! |
| 10 | Quái Vật Màn Hình Sáng | Sạch sẽ | Giữ mắt sáng, góc ngồi sạch — Khỏe vui mỗi ngày! |
| 11 | Câu Hỏi "Vì Sao" Kỳ Diệu | Ham học hỏi | Mỗi câu hỏi nhỏ mở ra một thế giới mới! |
| 12 | Chiếc Chổi Nhỏ Thần Kỳ | Sạch sẽ | Việc nhà vui hơn khi cả nhà cùng chung tay! |
| 13 | Tháp Khối Gỗ Cao Nhất | Chăm chỉ | Ngã thì xếp lại — Kiên trì giúp bé thành công! |
| 14 | Đọc Sách Cùng Bé Cún | Ham học hỏi | Mỗi trang sách nhỏ nâng cánh trí tưởng tượng bay cao! |
| 15 | Ngày Hội Tự Lập Rực Rỡ | Chăm chỉ | Tự lập từ việc nhỏ — Bé trưởng thành thật ngầu! |

---

## 🔒 Chính sách Quyền riêng tư & Bản quyền

- **Thông tin ứng dụng:** Package `com.chudauhop.tulap.tv` · Phiên bản `1.0.2`
- **Chính sách Quyền riêng tư (song ngữ Việt / Anh):** [Xem trên web](https://vddinh89.github.io/boxhead-kids-tv/privacy-policy.html) · [docs/privacy-policy.html](docs/privacy-policy.html)
- **Âm nhạc (CC BY 4.0):** *"Carefree"* & *"Easy Lemon"* — Kevin MacLeod (incompetech.com).
- **Bản quyền:** © 2026 Chú Đầu Hộp & Bé Cún Vàng — All Rights Reserved.
