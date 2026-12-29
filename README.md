# Meme Đối Kháng — Dự án số 1 (Bản Tùy Biến Phẳng 100%)

Game đối kháng 2D phong cách arcade comic Việt Nam với **19 võ sĩ meme** (mỗi nhân vật có chiêu riêng & tuyệt chiêu hoàn toàn khác nhau), **4 sàn đấu Việt Nam**, **5 chế độ chơi** + **Xưởng Tùy Chỉnh** trực tiếp trong game.

Tất cả các file nằm **ngang hàng trong 1 thư mục duy nhất** (không thư mục con, không cần cài Node/build) — chỉ cần kéo thả toàn bộ lên GitHub là chạy web ngay!

---

## Cách đưa lên GitHub Pages trong 30 giây

1. Tạo một repository mới trên [GitHub](https://github.com/new) (đặt chế độ **Public**).
2. Bấm **Add file -> Upload files**, mở thư mục `Dự án số 1`, nhấn **Ctrl + A** rồi kéo thả toàn bộ các file vào trình duyệt -> bấm **Commit changes**.
3. Vào tab **Settings -> Pages**:
   - Mục **Source**: chọn `Deploy from a branch`.
   - Mục **Branch**: chọn `main` và `/ (root)` -> bấm **Save**.
4. Chờ khoảng 30 giây, mở link `https://<ten-github>.github.io/<ten-repo>/` để chơi và gửi cho bạn bè!

*(Bạn cũng có thể bấm đúp trực tiếp file `index.html` trên máy để chơi offline ngay lập tức).*

---

## Cấu trúc file phẳng (dễ chỉnh sửa)

| File | Chức năng |
| --- | --- |
| `index.html` | Toàn bộ giao diện các màn hình (Trang chủ, Dàn meme, Sàn đấu, Cách đánh, Chọn nhân vật, Trận đấu, Xưởng tùy chỉnh) |
| `style.css` | Bảng màu comic arcade, font chữ, hiệu ứng nút bấm, giao diện điện thoại |
| `config.js` | **Chỉnh cơ chế game:** trọng lực, tốc độ nhảy/lướt, thời gian hiệp, sát thương, độ khựng hitstop, khung hình đòn đánh (`MOVES`), độ khó máy, công thức Boss |
| `characters.js` | **Chỉnh nhân vật:** danh sách 19 võ sĩ (tên, máu, tốc độ, hệ số sát thương, chiêu riêng, tuyệt chiêu, câu khịa, màu thẻ, đường dẫn ảnh `avatarImage`) |
| `arenas.js` | **Chỉnh sàn đấu:** 4 sàn đấu vẽ động bằng Canvas (`Chợ Đêm`, `Sân Thượng`, `Tiệm Net`, `Ruộng Bậc Thang`), có ô `bgImage` để gắn ảnh nền riêng nếu muốn |
| `engine.js` | Bộ máy chiến đấu 60FPS (input buffer, combo nối đòn, hủy chiêu sang special/ult, đỡ trên/dưới, phản đòn, tung hứng, AI 3 cấp) |
| `renderer.js` | Vẽ nhân vật comic đa tư thế, hiệu ứng đòn đánh, thanh máu/nộ/combo/hitbox |
| `audio.js` | Bộ phát âm thanh arcade bằng Web Audio (không cần file MP3 ngoài) |
| `app.js` | Điều khiển màn hình, chế độ Solo / Boss / 2 người 1 phím / Tập combo / Giải đấu 4 người / Xưởng tùy chỉnh |

---

## Cách đổi nhân vật & chỉnh cơ chế siêu nhanh

- **Cách 1 (Trực tiếp trong game):** Mở game -> bấm **Xưởng tùy chỉnh** -> sửa tên, máu, tốc độ, câu khịa, chọn ảnh PNG/WebP từ máy để đổi nhân vật, sửa trọng lực/tốc độ nộ -> bấm **Lưu & Áp dụng** để test ngay, rồi bấm **Tải characters.js** / **Tải config.js** để tải file mới về thả đè lên GitHub.
- **Cách 2 (Sửa code trực tiếp):** Mở `characters.js` để thêm/sửa nhân vật (muốn dùng ảnh riêng thì thả ảnh `ten-anh.png` ngang hàng cùng thư mục rồi điền `avatarImage: 'ten-anh.png'`), hoặc mở `config.js` để chỉnh mọi thông số vật lý & cân bằng đòn đánh.

## Phím điều khiển

- **Người 1:** `A` `D` đi, `W` nhảy, `S` ngồi, `J` đấm, `K` đá, `L` (hoặc `J+K`) xả tuyệt chiêu khi đầy nộ, `↓ → J` (hoặc phím `H`) tung chiêu riêng, `→ → K` đá bay, giữ lùi để đỡ.
- **Người 2 (`2 người 1 phím`):** `←` `→` `↑` `↓` di chuyển, `Num1` (hoặc `U`) đấm, `Num2` (hoặc `I`) đá, `Num3` (hoặc `O`) xả nộ, `Num0` (hoặc `P`) chiêu riêng.
