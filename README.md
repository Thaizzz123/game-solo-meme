# Meme Đối Kháng — Dự án số 1 (Bản Đồ Họa Vẽ Tay & Combo Nâng Cấp)

Game đối kháng 2D phong cách arcade comic Việt Nam với **22 võ sĩ meme** (19 bản gốc + **3 meme Việt Nam mới**: *Chó Vàng Bonk*, *Capybara Thờ Ơ*, *Gà Trống Gáy Sớm*), **đầy đủ 22/22 bộ Sprite Sheet 6 tư thế vẽ tay sắc nét (`.webp`)**, **4 sàn đấu vẽ tay phong cách anime Việt Nam (`bg-*.webp`)** và hệ thống combo + chiêu riêng mượt mà.

Tất cả file nằm **ngang hàng 100% (không thư mục con, không cần build)** — nhấn `Ctrl + A` kéo thả một lèo lên GitHub là chạy web ngay!

## Cách đưa lên GitHub Pages trong 30 giây
1. Tạo repository **Public** mới trên GitHub.
2. Bấm **Add file -> Upload files**, mở `D:\Game\Dự án số 1`, nhấn **`Ctrl + A`** kéo thả tất cả file vào -> **Commit changes**.
3. Vào **Settings -> Pages** -> chọn Branch `main`, `/ (root)` -> **Save**. Chờ 30 giây là có link web chơi luôn!

## Hệ thống 22 Bộ Chiêu Độc Bản & Combo
- **Mỗi võ sĩ một bộ chiêu riêng:** 22 Hệ phái, **22 Nội tại độc bản** (nhảy 2 lần, siêu giáp, chảy máu, cướp nộ, hồi máu, tăng tốc độ dưới 35% máu...), đòn thường tùy biến (`moveMods`) và hiệu ứng chém/đấm riêng. Xem chi tiết máu, tốc độ, chiêu và combo mẫu của từng nhân vật trong mục **Dàn meme**.
- **Tự chỉnh hướng chiêu:** Mọi đòn đánh, Chiêu 1, Chiêu 2 và Tuyệt chiêu trên mặt đất đều tự động xoay hướng đúng về phía đối thủ.
- **Combo nối đòn:** `J -> J -> J`, `J -> J -> K`, `K -> K` (Ngựa Dựa Tường & Anh Đơ nối được `K -> K -> K`, Mèo Ba Tư đánh cao-thấp phá đỡ!).
- **Combo không trung:** Hất tung bằng `↓ + J` hoặc `J -> J -> J`, bấm `W` nhảy theo rồi bồi `J -> K` trên không (Thỏ Vàng & Gà Trống nhảy được 2 nhịp trên không, Gà Trống có đá bổ nhào!).
- **Chiêu riêng 1:** Bấm `↓ → J`, vuốt `← → J`, hoặc phím `H` (P2: `P` / `Num0`).
- **Chiêu riêng 2 (MỚI):** Bấm `↓ ← J`, `↓ → K`, hoặc phím `E` (P2: `[` / `Num4`).
- **Đá bay:** Bấm `→ → K`.
- **Lướt tới / Lùi né (bất tử ngắn):** Bấm `→ →` hoặc `← ←`.
- **Xả 22 Tuyệt Chiêu Độc Bản:** Đầy 4 nấc Nộ (100%) bấm `L` (hoặc `J + K`).
- **Trên điện thoại (dọc & ngang):** Chỉ hiển thị cần gạt 8 hướng + 3 nút **ĐẤM / ĐÁ / NỘ** (không có nút spam chiêu sẵn). Xoay cần `↓ →` + **ĐẤM** (hoặc `← →` + **ĐẤM**) ra Chiêu 1, xoay `↓ ←` + **ĐẤM** (hoặc `↓ →` + **ĐÁ**) ra Chiêu 2, gạt `→ →` + **ĐÁ** để Đá bay, và bấm **NỘ** khi đầy cây 100%!

## Đấu Online 2 điện thoại (Mã phòng 6 ký tự + Metered.ca)
- Bấm **Đấu Online (2 máy)** -> máy tự sinh mã phòng **6 ký tự (chữ IN HOA + số)** đang mở sẵn.
- Một trong hai máy nhập mã 6 ký tự của máy kia (gõ chữ thường tự chuyển IN HOA) -> hai máy tự vào phòng chọn nhân vật & đấu **BO3 (3 ván thắng 2)**, không cần đăng nhập, không lưu lịch sử.
- Để bật **TURN xuyên 4G/5G từ Metered.ca**, dán link API hoặc danh sách `iceServers` Metered.ca vào mục `ONLINE` trong `config.js`.
