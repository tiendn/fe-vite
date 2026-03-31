### [Product Requirement] Trading Memo

---

## 1. Product thesis

• trading-memo tồn tại vì trader không thiếu chart hay tín hiệu; cái thiếu là một hệ thống giúp nhìn lại quyết định, cảm xúc và hành vi của chính mình.
• nó không phải signal app, cũng không phải app khoe lệnh.
• nó là một behavioral operating system for traders — tool để ghi lại idea, plan, execution, cảm xúc và reflection nhằm sửa hành vi theo thời gian.

---

## 2. Guiding principle

"Đúng hay sai không quan trọng, cái chính là kiếm được bao nhiêu khi đúng và mất bao nhiêu khi sai."

• không tối ưu cho win rate — tối ưu cho expectancy, kỷ luật và process learning
• trade lỗ vẫn có thể là trade tốt nếu đúng process
• trade lời vẫn có thể là trade tệ nếu sai rule

---

## 3. Core loop & App structure

  Plan → Execute (hoặc Skip) → Feel → Reflect

**3 screens chính:**
• **Capture**: tạo nhanh entry, upgrade qua các status; ghi nhanh trước, bổ sung sau
• **Journal**: danh sách entries, filter theo loại / symbol / emotion / thời gian
• **Stats**: dashboard thống kê theo tuần / tháng

---

## 4. Entry model

1 entry = 1 record, đi qua các trạng thái:

  `idea` → `planned` → `active` → `closed` / `missed`

• **idea**: ý tưởng ban đầu (asset, symbol, thesis)
• **planned**: có entry/stop/target, position sizing
• **active**: đã vào lệnh (entry price + time)
• **closed**: đã thoát lệnh (exit price + time, PnL được tính tự động)
• **missed**: không vào lệnh, ghi lý do

**Data fields:**

**Basic Info:**
• asset / symbol / context
• trading view snapshot link

**Thesis:**
• thesis / setup tag / invalidation

**Plan:**
• entry plan / stop / target
• **position sizing** — chọn 1 trong 2 mode:
  - Mode A: nhập trực tiếp size (units/contracts/lot)
  - Mode B: nhập % risk trên capital → hệ thống tính size
• capital (vốn)
• leverage / đòn bẩy (1-125, optional)

**Execution:**
• actual entry price + **entry time**
• actual exit price + **exit time**
• UI: checkbox "Now" cho time (tick = lấy giờ hiện tại, untick = hiện datetime picker)
• PnL % và PnL absolute được **tự động tính** bởi hệ thống
• R-multiple được **tự động tính** bởi hệ thống
• hold time được **tự động tính** từ entry time → exit time (FE only, không lưu DB)

**Process check:**
• có đúng plan không? (yes/no)

**Reflection:**
• emotion tag (calm / anxious / fearful / greedy / FOMO / overconfident / frustrated / tilted / bored)
• **emotion intensity** (1-5 slider)
• reflection ngắn: điều gì làm tốt, điều gì làm hỏng
• lessons learned

---

## 5. Stats dashboard

**Metrics cơ bản (tuần / tháng / all-time):**
• số lượng giao dịch khớp, thắng, thua
• số lượng ý tưởng ghi được
• vốn ban đầu → vốn qua từng giai đoạn
• tỷ lệ vốn thắng / thua

**Metrics phân tích sâu hơn:**
• win rate, avg win / avg loss, payoff ratio
• expectancy, total R / avg R
• setup performance (group by setup tag)
• emotion-linked performance (group by emotion + intensity)

**Filter period:**
• Week / Month / All-time toggle

---

## 6. MVP scope

**3 screens:** Capture / Journal / Stats

**Thứ tự ưu tiên build:**
1. Quick capture + entry status flow
2. Journal list + filter
3. Stats dashboard cơ bản

---

## 7. Hướng phát triển sau MVP

• insight cards — phát hiện pattern từ data (ví dụ: FOMO trade có expectancy âm)
• rulebook cá nhân — định nghĩa "đúng process" là gì
• pre-trade checklist
• AI-assisted reflection (không phải signal bot — chỉ giúp nhìn lại data)

---

## 8. Things to avoid

• đừng biến thành app khoe lệnh
• đừng over-index vào win rate
• đừng bắt nhập quá nhiều field lúc nóng
• đừng dùng AI để phán kèo
• đừng đánh giá bằng kết quả ngắn hạn thay vì chất lượng quyết định
