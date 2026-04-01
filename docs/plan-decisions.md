# Trading Memo Decision Log

## Mục đích

Tài liệu này khóa các quyết định sản phẩm và domain cho MVP để tránh tình trạng:
- requirement nói một kiểu
- plan nói một kiểu
- UI code đi theo một kiểu khác

Đây là nguồn tham chiếu chính trước khi bắt đầu implementation.

---

## 1. Product Positioning

### Quyết định

`trading-memo` là một behavioral operating system for traders.

### Nghĩa là gì

App phải giúp user:
- capture ý tưởng nhanh
- đi trọn vòng đời của trade
- review lại hành vi và process
- học từ dữ liệu của chính mình

### Không phải

- signal app
- app khoe lệnh
- app tối ưu win rate
- app đánh giá trader chỉ bằng outcome ngắn hạn

### Hệ quả cho UI

- Stats không được chỉ xoay quanh PnL
- Journal không được chỉ là danh sách thụ động
- Capture không được ép nhập quá nhiều field lúc nóng

---

## 2. MVP Definition

### In scope

- 3 màn hình: Capture / Journal / Stats
- status flow đầy đủ
- local-first persistence
- quick capture
- Journal filter + quick actions
- Stats review theo tuần / tháng / all-time

### Out of scope

- auth
- sync cloud
- PostgreSQL production backend
- import từ project khác
- AI insights
- rulebook engine
- pre-trade checklist nâng cao

---

## 3. Entry Lifecycle

### Quyết định

Một entry đi qua:

`idea -> planned -> active -> closed/missed`

### Ý nghĩa

- `idea`: ghi ý tưởng ban đầu
- `planned`: đã có plan và risk
- `active`: đã vào lệnh
- `closed`: trade kết thúc
- `missed`: không vào lệnh, cần lưu lý do

### Ghi chú

Giữ `active` và `closed` tách riêng vì chúng phản ánh hành vi tốt hơn một trạng thái `executed` gộp chung.

---

## 4. Minimum Required Data theo Status

Nguyên tắc chung:
- cái gì là dữ liệu gốc của trade thì user nhập
- cái gì suy ra được từ dữ liệu gốc thì hệ thống tự tính

### 4.1 Idea

Required:
- `symbol`
- `thesis`

Optional:
- `context`
- `tradingViewSnapshot`
- `setupTags`

### Quyết định quan trọng

`idea` không bắt buộc `asset`.

Lý do:
- bạn đã chốt chỉ cần `symbol + thesis`
- đây là điểm quan trọng để quick capture thật sự nhanh

### 4.2 Planned

Required:
- `symbol`
- `thesis`
- `entryPlan`
- `stopLoss`
- `target`
- `capital`
- một trong hai:
  - `size`
  - `inputRiskPercentage`

Optional:
- `invalidation`
- `setupTags`
- `leverage`
- `tradingViewSnapshot`
- `context`

### 4.3 Active

Required:
- toàn bộ dữ liệu cần thiết của `planned`
- `actualEntry`
- `actualEntryTime`

Optional:
- phần reflection chưa bắt buộc ở bước này

### 4.4 Closed

Required:
- toàn bộ dữ liệu cần thiết để xác định trade đã đóng
- `actualExit`
- `actualExitTime`
- `isCorrectPlan`
- `emotion`
- `emotionIntensity`
- `reflection`
- `lessons`

### Quyết định quan trọng

`closed` bắt buộc reflection.

Lý do:
- bạn đã chốt cần reflection ngay để bắt đúng cảm xúc hiện tại
- nếu để nhập sau, dữ liệu hành vi sẽ lệch hoặc bị quên

### Phân biệt `reflection` và `lessons`

- `reflection`: mô tả điều gì đã xảy ra trong trade này, mình làm tốt gì, làm hỏng gì, cảm xúc ra sao
- `lessons`: kết luận có thể tái sử dụng cho các trade sau, ví dụ rule mới, nhắc nhở mới, hoặc nguyên tắc cần giữ

`reflection` trả lời câu hỏi "trade này vừa xảy ra chuyện gì".

`lessons` trả lời câu hỏi "mình sẽ mang gì sang trade sau".

### 4.5 Missed

Required:
- `symbol`
- `thesis`
- `missedReason`
- `reflection`

Optional:
- `emotion`
- `emotionIntensity`

### Quyết định quan trọng

`missed` bắt buộc `missedReason`.

Lý do:
- missed trade là dữ liệu hành vi rất quan trọng
- không có reason thì gần như mất giá trị học tập

`missed` cũng bắt buộc `reflection`.

Lý do:
- đây vẫn là một outcome cần review ngay
- nếu không ghi ngay, user rất dễ quên cảm xúc và bối cảnh lúc bỏ lỡ trade

---

## 5. User Input vs Auto Compute

### User nhập

Các dữ liệu gốc:
- `symbol`
- `thesis`
- `context`
- `tradingViewSnapshot`
- `setupTags`
- `invalidation`
- `entryPlan`
- `stopLoss`
- `target`
- `capital`
- `size` hoặc `inputRiskPercentage`
- `leverage`
- `actualEntry`
- `actualEntryTime`
- `actualExit`
- `actualExitTime`
- `missedReason`
- `emotion`
- `emotionIntensity`
- `reflection`
- `lessons`

Theo status:
- `isCorrectPlan` áp dụng cho `active` và `closed`

### Hệ thống tự tính

Các dữ liệu suy ra:
- `riskAmount`
- `computedRiskPercentage`
- `size` khi user chọn mode risk %
- `pnlPercentage`
- `pnl`
- `rMultiple`
- `holdTime`

### Nguyên tắc

Không yêu cầu user nhập bất kỳ field nào có thể tính được một cách xác định từ dữ liệu gốc.

---

## 6. Status Transition Rules

### Allowed transitions

- `idea -> planned`
- `idea -> missed`
- `planned -> active`
- `planned -> missed`
- `active -> closed`

### Not allowed trong MVP

- `active -> missed`

### Lý do

`missed` nghĩa là user không vào lệnh.

`active` nghĩa là user đã vào lệnh.

Một khi đã có execution thực sự, entry đó không còn là missed trade nữa. Việc cho phép `active -> missed` sẽ làm:
- mơ hồ về nghĩa nghiệp vụ
- bẩn dữ liệu review
- tăng edge cases cho validation, UI, và stats

### Editable backwards

Cho phép user edit dữ liệu của entry cũ, nhưng không khuyến khích chuyển status ngược một cách tùy tiện trong UI.

### Gating rule cho `planned -> active`

MVP dùng strict gating.

Nghĩa là:
- không cho chuyển `planned -> active` nếu plan chưa đủ field bắt buộc
- user phải hoàn thiện trade plan trước khi ghi nhận execution

Lý do:
- đúng tinh thần app là plan trước, execute sau
- ép sự kỷ luật trong quá trình giao dịch
- giảm dữ liệu nửa vời khi review về sau

### Quyết định UI

Không nên hiển thị status switcher tự do cho mọi trạng thái như UI hiện tại.

Thay vào đó nên dùng CTA theo ngữ cảnh:
- Save idea
- Upgrade to planned
- Mark active
- Close trade
- Mark missed

Lý do:
- bám đúng lifecycle
- giảm lỗi dữ liệu
- làm workflow rõ ràng hơn

---

## 7. Capture Screen Decisions

### Dựa trên UI hiện tại

`CaptureScreen` hiện đã có nền tốt:
- dark theme
- chia theo step
- dùng trạng thái để mở dần section

Nhưng hiện tại vẫn hơi "full form" và cho phép đổi status quá tự do.

### Quyết định

Capture sẽ đi theo `status-based progressive disclosure`.

### Cấu trúc đề xuất

Header:
- title
- current status
- contextual CTA

Section 1: Idea
- luôn có
- nhỏ, nhanh, ít ma sát

Section 2: Plan
- chỉ mở từ `planned` trở đi

Section 3: Execution
- chỉ mở từ `active` trở đi

Section 4: Reflection / Review
- chỉ mở ở `closed` và `missed`

### CTA chính theo trạng thái

- `idea`: Save idea, Upgrade to planned, Mark missed
- `planned`: Save plan, Mark active, Mark missed
- `active`: Save active trade, Close trade
- `closed`: Save reflection
- `missed`: Save missed trade

### Time input

Execution cần có:
- checkbox hoặc action `Now`
- nếu không chọn `Now` thì hiện datetime picker

---

## 8. Journal Screen Decisions

### Dựa trên UI hiện tại

`JournalScreen` hiện đã có:
- search
- status filter
- entry card có visual personality

Nhưng hiện vẫn là list thụ động và click để edit.

### Quyết định

Journal là màn hình "work queue".

### Journal phải trả lời nhanh 4 câu hỏi

1. Trade nào đang active
2. Idea nào chưa plan
3. Trade nào đã close nhưng chưa reflect đầy đủ
4. Missed trade nào chưa có lý do hoặc note đủ rõ

### Cần có

- status filter
- search theo symbol
- quick actions ngay trên card
- nhóm hoặc badge `Needs attention`

### Quick actions theo status

- `idea`: Continue planning, Mark missed
- `planned`: Mark active, Edit plan, Mark missed
- `active`: Close trade
- `closed`: Review/edit reflection
- `missed`: Review missed reason

### Sort mặc định

Journal sort theo thời gian, mới nhất lên đầu.

Lý do:
- đây là mental model tự nhiên nhất cho journal
- dễ quét lại hoạt động gần đây
- đơn giản hơn cho MVP

---

## 9. Stats Screen Decisions

### Dựa trên UI hiện tại

`StatsScreen` hiện đẹp và dễ đọc, nhưng đang ưu tiên:
- win rate
- total R
- expectancy
- equity curve

Điều này hơi nghiêng về performance dashboard.

### Quyết định

Stats là màn hình review process trước, performance sau.

### Thứ tự khối

1. Activity summary
2. Process summary
3. Performance summary
4. Pattern breakdown

### Hero metrics đề xuất

Ưu tiên cao:
- `expectancy`
- `% đúng plan`
- `% entry có reflection`

Ưu tiên thấp hơn:
- `win rate`
- `equity curve`

### Pattern breakdown

Nên có:
- setup performance
- emotion-linked performance
- missed reasons breakdown khi có dữ liệu đủ

### Period filter

Bắt buộc:
- week
- month
- all-time

### Định nghĩa `reflection completion rate`

Metric này = tỷ lệ entries ở trạng thái outcome đã có đủ reflection.

Với MVP, mẫu số là:
- `closed`
- `missed`

Không tính:
- `idea`
- `planned`
- `active`

Lý do:
- chỉ `closed` và `missed` mới là những outcome bắt buộc phải review

---

## 10. Period Semantics

### Quyết định

Không dùng một timestamp cho mọi loại metric.

### Rules

- idea volume: theo `createdAt`
- closed-trade performance: theo `actualExitTime`
- hold time: `actualEntryTime -> actualExitTime`
- active trade aging: theo `actualEntryTime`

### Lý do

Nếu tất cả metric đều bám `createdAt`, user sẽ thấy số liệu không phản ánh thời điểm trade thật sự diễn ra.

---

## 11. Domain Model Notes cho MVP

### Quyết định

MVP vẫn local-first:
- Zustand
- localStorage

### Điều phải làm trong code

- tách domain rules khỏi UI component
- validation theo status
- selectors tính stats từ entries
- để hở abstraction cho repository trong tương lai

### Lý do

Ta cần test product loop trước khi tối ưu backend.

---

## 12. PostgreSQL Decision

### Quyết định

PostgreSQL không nằm trong critical path của MVP đầu tiên.

### Khi nào thêm

Chỉ thêm khi:
- product flow đã ổn
- field model đã tương đối ổn định
- cần aggregate/query mạnh hơn local
- cần import/export/sync hoặc mở rộng persistence

### Lý do

PostgreSQL giúp giải bài toán hạ tầng, không tự giải quyết bài toán UX và workflow.

---

## 13. Open Technical Direction đã chốt

### Validation

Validation theo status thay vì một schema required cho mọi thứ.

### Persistence

Persist local để test flow nhanh.

### Compute layer

Các field tính toán nên gom vào helper/selectors hoặc domain functions thay vì nhét logic rải rác trong component.

### UI direction

Tận dụng visual style hiện tại:
- dark theme
- orange accent
- card-based layout

Nhưng phải chỉnh:
- ít tự do đổi status hơn
- nhiều contextual action hơn
- Stats process-first hơn

---

## 14. Summary

Những quyết định quan trọng nhất đã được khóa:

- `idea` chỉ cần `symbol + thesis`
- `closed` bắt buộc reflection
- `missed` bắt buộc reason
- cái gì tính được thì auto compute
- UI phải đi theo lifecycle của trade
- Journal là work queue
- Stats là process review trước performance
- PostgreSQL để sau MVP
