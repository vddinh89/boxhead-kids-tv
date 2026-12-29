# Chạy Chú Đầu Hộp trên LG webOS

Mục tiêu là [LG 50UP7550PTC](https://www.lg.com/my/tv-soundbars/uhd-4k-tvs/50up7550ptc/) với [webOS 6.x, Chromium 79](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine). Bản IPK dùng giao diện 1920×1080, video MP4 H.264/AAC 720p dùng chung với Android.

## Xem trực tuyến

Mở https://vddinh89.github.io/boxhead-kids-tv/tv/ trong Web Browser trên TV và lưu dấu trang. Không cần chạy máy tính. Chọn **Xem ngay** rồi dùng trái, phải và OK hoặc con trỏ để chọn A/B.

## Thử trên mạng nội bộ (tùy chọn)

1. Trên máy tính cùng mạng, từ thư mục dự án có package.json chạy `npm ci`, sau đó `npm run tv:serve`. Dùng Node.js 22.
2. Trên LG, mở Web Browser và nhập địa chỉ LAN mà lệnh in ra. Nếu cổng bận, dùng `PORT=8081 npm run tv:serve`. Máy chủ chỉ phục vụ giao diện, danh mục và media. Kiểm tra tường lửa và tránh Wi-Fi khách cách ly thiết bị nếu TV không kết nối được.
3. Dùng con trỏ bấm **Xem ngay** hoặc OK. Trình duyệt có thể giữ một số phím cho chức năng riêng. Dùng các nút trên màn hình khi cần. Dừng máy chủ bằng Ctrl+C.

## Cài gói IPK để thử ngoại tuyến

Trên máy tính, [tải IPK v1.0.2](https://github.com/vddinh89/boxhead-kids-tv/releases/download/v1.0.2/com.chudauhop.tulap.tv_1.0.2_all.ipk) vào thư mục Downloads. Các lệnh dưới đây dùng đường dẫn mặc định trên macOS và cần Node.js 22. Không cài trực tiếp IPK từ trình duyệt TV.

Nếu tự đóng gói từ mã nguồn, chạy `npm run tv:build` để tạo `output/webos/*.ipk` với CLI của LG. Lần đầu cần Internet để tải CLI. Gói chứa tất cả tập có playable=true trong docs/catalog.json, hiện có tập 1. Sau khi thêm tập, build và cài lại. Không chép IPK vào USB để cài như APK.

Theo [hướng dẫn Developer Mode của LG](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app), cài ứng dụng Developer Mode từ LG Apps, đăng nhập tài khoản LG Developer, bật Dev Mode Status và khởi động lại TV. Mở lại Developer Mode, bật Key Server. Trên máy tính chạy các lệnh sau, thay IP_TV bằng địa chỉ IP trên màn hình TV. Khi được hỏi, nhập passphrase trực tiếp ở terminal.

```sh
npm install --prefix output/tools @webos-tools/cli@3.2.6
export PATH="$PWD/output/tools/node_modules/.bin:$PATH"
ares-setup-device --add lg-home --info "host=IP_TV" --info "port=9922" --info "username=prisoner"
ares-novacom --device lg-home --getkey
ares-device -i --device lg-home
ares-install --device lg-home "$HOME/Downloads/com.chudauhop.tulap.tv_1.0.2_all.ipk"
ares-launch --device lg-home com.chudauhop.tulap.tv
```

Chỉ thêm thiết bị một lần. Khi Developer Mode hết hạn hoặc bị tắt, LG có thể gỡ ứng dụng thử nghiệm. Không dùng bản này để lưu tiến độ lâu dài. Dữ liệu lưu riêng theo ứng dụng hoặc địa chỉ trình duyệt, không đồng bộ với Android.

## Kiểm tra

Chạy `npm test` với Google Chrome đã cài. Sau khi build, chạy `npm test -- --webos` để kiểm tra cả bản HTTP và các tệp cục bộ trong gói. Chrome trên máy tính không thay thế được kiểm tra thực tế trên TV.

- Chọn tập bằng trái/phải, lên để chọn hồ sơ, sao hoặc phụ huynh. Giới hạn mặc định 20 phút/ngày dùng chung các hồ sơ.
- OK phát và tạm dừng. Kiểm tra tiếng, hình, chuyển ứng dụng và quay lại. Trong IPK, [Back](https://webostv.developer.lge.com/develop/guides/back-button) về trang chủ rồi thoát.
- Xem hết phần đầu, chọn B rồi chọn lại A. Kiểm tra chỉ nhận một sao dù xem lại. Đổi hồ sơ, mở lại ứng dụng và kiểm tra sao riêng.
- Với IPK, ngắt mạng và mở lại tập 1. Các tập 2–15 đang chờ video.
