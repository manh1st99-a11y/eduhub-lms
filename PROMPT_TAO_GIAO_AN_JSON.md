# 🪄 Câu lệnh tạo Giáo án JSON chuẩn cho EduHub LMS (v4.0)

Dùng câu lệnh bên dưới với **Gemini / ChatGPT / Claude** mỗi khi bạn muốn soạn một buổi học mới (Buổi 9, Buổi 10, hoặc khóa học mới). Sau khi AI trả về JSON, chỉ cần mở **EduHub LMS → 📚 Kho bài học → `⚡ Nhập JSON chạy ngay`** (hoặc bấm `📋 Dán JSON nhanh` trong hộp tạo buổi) rồi dán vào và bấm **`⚡ Nhập & Chạy ngay`**.

> **Mẹo nhanh:** Bạn cũng có thể bấm nút **`🪄 Copy Câu lệnh JSON`** ngay trong ứng dụng EduHub LMS (ở đầu Kho bài học hoặc trong cửa sổ Thêm Buổi Học) mà không cần mở file này!

---

## 📋 Copy toàn bộ khung bên dưới gửi cho AI

```text
Bạn là chuyên gia thiết kế giáo án Tiếng Anh theo phương pháp TPRS + Chunks cho ứng dụng EduHub LMS (v4.0).
Hãy soạn 1 buổi học hoàn chỉnh và CHỈ TRẢ VỀ DUY NHẤT 1 KHỐI JSON HỢP LỆ (không giải thích thừa ngoài khung JSON) theo đúng chuẩn sau để tôi dán trực tiếp vào EduHub LMS chạy ngay:

CHỦ ĐỀ / YÊU CẦU BUỔI HỌC MỚI:
- Buổi số: [Điền số buổi, VD: 9]
- Tiêu đề tiếng Anh: [VD: Kevin's Summer Trip]
- Chủ điểm ngữ pháp / Thì: [VD: Thì Tương Lai Đơn (will) & Câu hỏi đuôi]
- Số lượng Chunks mới: [VD: 8 hoặc 10 chunks] + [2 chunks ôn lại từ buổi trước]
- Trình độ học sinh: [VD: Lớp 8 · A1-A2]
- Lỗi cần chèn ôn lại từ buổi trước (nếu có): [VD: chia quá khứ động từ bất quy tắc]

YÊU CẦU CẤU TRÚC JSON BẮT BUỘC:
{
  "order": 9,
  "icon": "✈️",
  "title": "Tên buổi học bằng Tiếng Anh",
  "tag": "Chủ điểm ngữ pháp / Thì",
  "summary": "Tóm tắt ngắn gọn số chunks, ngữ pháp và hoạt động của buổi học",
  "storyEn": "1. Câu chuyện 5-7 câu đánh số. Mọi chunk quan trọng đặt trong ngoặc vuông [như thế này] để EduHub tự tô vàng.\n2. Câu tiếp theo có [chunk thứ hai]...",
  "storyVi": "1. Bản dịch tiếng Việt tương ứng từng câu.\n2. Câu tiếp theo...",
  "chunks": [
    {
      "icon": "🧳",
      "base": "dạng nguyên thể (VD: pack one's bags)",
      "third": "dạng chia trong truyện (VD: packed his bags)",
      "ipa": "/pækt hɪz bæɡz/",
      "vi": "Nghĩa tiếng Việt ngắn gọn, tự nhiên",
      "example": "Câu ví dụ tiếng Anh hoàn chỉnh chứa chunk.",
      "tip": "★ Mẹo phát âm / nối âm ngắn gọn bằng tiếng Việt",
      "videoQuery": "cụm ngắn 2-3 từ để tìm phim trên Yarn/PlayPhrase"
    }
  ],
  "circling": [
    {
      "icon": "🧳",
      "q": "Câu hỏi phản xạ Circling bằng tiếng Anh (có bối cảnh vui)",
      "opts": ["A. Đáp án 1", "B. Đáp án 2", "C. Đáp án 3"],
      "ans": 0,
      "hint": "Gợi ý tiếng Việt ngắn cho gia sư"
    }
  ],
  "samples": [
    { "title": "Mẫu 1: Kể ngắn gọn (Ngôi thứ 3)", "text": "Đoạn kể lại 4-6 câu dùng đủ các chunks..." },
    { "title": "Mẫu 2: Biến tấu hài hước", "text": "Đoạn kể lại phiên bản vui nhộn..." },
    { "title": "Mẫu 3: Nhập vai bản thân (Ngôi 'I')", "text": "Đoạn kể lại đổi sang ngôi I..." }
  ],
  "quiz": [
    { "type": "mc", "q": "[Phần A - 1] Câu hỏi điền chỗ trống ngữ cảnh _______.", "opts": ["A. đáp án 1", "B. đáp án 2", "C. đáp án 3"], "ans": "A", "explanation": "Giải thích ngắn gọn bằng tiếng Việt" },
    { "type": "tf", "q": "[Phần B - 11] \"Câu ngữ cảnh Đúng hoặc Sai để chống đoán bừa.\"", "ans": "False", "explanation": "Giải thích tại sao Đúng/Sai" },
    { "type": "fill", "q": "[Phần C - 16] Điền dạng đúng của cụm từ (nghĩa tiếng Việt): _______", "ans": "đáp án chính xác", "hint": "Gợi ý gốc", "explanation": "Giải thích ngắn" }
  ],
  "pictureSpeaking": [
    { "icon": "🧳✈️", "buoi": "Buổi 9", "chunk": "pack one's bags", "starter": "Before the trip, Kevin ...", "sample": "Before the trip, Kevin packed his bags carefully." }
  ],
  "ielts": {
    "part1": [
      { "q": "Câu hỏi IELTS Speaking Part 1 liên quan chủ đề?", "hints": "chunk 1, chunk 2, chunk 3" }
    ],
    "part2": {
      "topic": "Describe a ... (đề Cue Card IELTS Part 2)",
      "bullets": ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3", "And explain why..."],
      "frame": ["Mở bài: ...", "Thân bài: ...", "Kết bài: ..."]
    }
  },
  "notes": "Ghi chú giáo án, phân bổ 60 phút và dặn dò BTVN."
}

QUY TẮC CHẤT LƯỢNG:
1. JSON phải chuẩn 100% (dùng nháy kép ", không trailing comma, escape xuống dòng bằng \n).
2. Vị trí đáp án đúng trong circling (ans: 0/1/2) và quiz (ans: "A"/"B"/"C") PHẢI xáo trộn đều, KHÔNG để toàn bộ là A/0.
3. Tạo đủ: 8-10 chunks, 10-12 câu circling, 3 bài mẫu samples, 15-20 câu quiz (gồm mc + tf + fill), 4-6 pictureSpeaking và 1 khối ielts (có thể bỏ trống [] nếu không cần).
```

---

## ⚡ Khi dán vào EduHub LMS, hệ thống tự động tạo đủ:
1. **Tab 1 — Truyện & Chunks**: Có nút **🔍 Quét nền (Ẩn nghĩa Việt)** để học sinh tick cụm đã biết trước giờ học + tự tô vàng `[chunk]` + 🇻🇳 Đối chiếu Việt + 🔊 Đọc mẫu.
2. **Tab 2 — Hỏi Circling A/B/C**: Trình chiếu từng câu + chế độ 🙈 Ẩn chữ luyện nghe + Gợi ý Gia sư.
3. **Tab 3 — Phát âm & Phim**: Chuyển dạng gốc ↔ dạng chia + IPA + Mẹo nối âm + Thu âm trên PC/iPad + **tự động gắn link 🎬 Yarn & 🍿 PlayPhrase** (cắt từ phim/TV show thực tế) cho từng chunk!
4. **Tab 4 — Sân khấu Kể chuyện**: 3 bài mẫu + chuỗi Icon Recall + Chấm bài bằng Gemini AI.
5. **Tab 5 — Quiz tự chấm**: Hỗ trợ trắc nghiệm 3–4 đáp án, Đúng/Sai, Điền từ + giải thích từng câu + **bảng đo Ngưỡng tiếp thu** + tự lưu Bảng điểm & tự đẩy câu sai vào Kho Lỗi Sai!
6. **Tab 6 — Hoạt động đặc biệt** *(tự hiện khi JSON có `pictureSpeaking` hoặc `ielts`)*: Nhìn tranh nói câu hoàn chỉnh + IELTS Speaking Part 1 & Part 2 có đồng hồ 1:00 / 2:00.
7. **Hỗ trợ nhập hàng loạt**: Nếu dán một mảng JSON `[ { buổi 9 }, { buổi 10 } ]`, EduHub sẽ nhập liền lúc nhiều buổi và tự đồng bộ lên Google Sheet/iPad!
