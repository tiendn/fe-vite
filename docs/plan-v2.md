# Plan V2: Trading Memo MVP

## 1. Mục tiêu của bản V2

Tài liệu này thay thế cách tiếp cận "schema-first" bằng cách tiếp cận "product-first".

Mục tiêu của MVP không phải là chứng minh hệ thống lưu trữ hay aggregate query phức tạp, mà là chứng minh 3 điều:

1. Trader có ghi lại ý tưởng nhanh đủ để dùng hằng ngày không.
2. Trader có đi hết vòng đời `idea -> planned -> active -> closed/missed` một cách tự nhiên không.
3. App có giúp trader review hành vi và process tốt hơn, thay vì chỉ nhìn PnL không.

Nếu 3 điều này chưa đúng, việc tối ưu PostgreSQL hay API chỉ làm app phức tạp hơn mà chưa chắc tốt hơn.

---

## 2. Product Thesis

`trading-memo` là một behavioral operating system for traders.

Nó không phải:
- signal app
- app khoe lệnh
- app tối ưu win rate

Nó là nơi giúp trader:
- ghi lại ý tưởng trước khi quên
- biến ý tưởng thành plan có risk rõ ràng
- lưu lại execution thật sự đã diễn ra
- nhìn lại cảm xúc, sai lệch, và pattern hành vi
- cải thiện expectancy và process theo thời gian

Nguyên tắc cốt lõi:
- trade lỗ vẫn có thể là trade tốt nếu đúng process
- trade lời vẫn có thể là trade tệ nếu sai rule
- app phải giúp user học từ hành vi, không chỉ xem kết quả

---

## 3. Success Criteria cho MVP

MVP được coi là thành công nếu:

1. User tạo được một `idea` trong vài giây.
2. User có thể nâng cấp entry theo từng giai đoạn mà không bị ép nhập quá sớm.
3. User có thể đóng hoặc bỏ lỡ trade với rất ít thao tác.
4. User nhìn vào Journal và biết ngay việc gì đang dang dở.
5. User nhìn vào Stats và trả lời được:
   - mình có đang đúng plan không
   - setup nào đang hiệu quả
   - emotion nào đang làm hại mình
   - process của mình đang tốt lên hay xấu đi

---

## 4. Core Product Loop

Core loop của app:

`Capture idea -> Add plan -> Execute or skip -> Reflect -> Review patterns`

Map sang sản phẩm:

- Capture: ghi nhanh ý tưởng hoặc cập nhật trạng thái
- Journal: nơi theo dõi, tiếp tục, và hoàn tất entry
- Stats: nơi review process và pattern

3 màn hình này phải tạo thành một vòng lặp liên tục, không phải 3 trang rời rạc.

---

## 5. Information Architecture

### 5.1 Capture

Vai trò:
- tạo entry mới
- chỉnh sửa entry theo trạng thái hiện tại
- ưu tiên thao tác nhanh, ít ma sát

Nguyên tắc:
- form phải progressive disclosure
- chỉ hiện field cần thiết cho trạng thái hiện tại
- cho phép lưu thiếu thông tin ở giai đoạn sớm

### 5.2 Journal

Vai trò:
- danh sách tất cả entries
- nơi user quay lại để tiếp tục workflow
- nơi phát hiện trade nào đang dang dở hoặc thiếu review

Journal không chỉ là list/filter. Nó là màn hình "work queue" của user.

### 5.3 Stats

Vai trò:
- review process
- review pattern hành vi
- xem performance ở mức có ý nghĩa

Stats không nên là PnL dashboard đơn thuần.

Thứ tự ưu tiên hiển thị:
1. process quality
2. pattern learning
3. performance metrics truyền thống

---

## 6. Entry Lifecycle

Một entry đi qua các trạng thái:

`idea -> planned -> active -> closed/missed`

### 6.1 Idea

Ý nghĩa:
- ghi lại tín hiệu hoặc suy nghĩ ban đầu trước khi mất cơ hội quan sát

Mục tiêu UX:
- cực nhanh
- không ép nhập đầy đủ

Field tối thiểu:
- asset
- symbol
- thesis

Field optional:
- context
- tradingViewSnapshot
- setupTags

### 6.2 Planned

Ý nghĩa:
- ý tưởng đã có cấu trúc thành một plan có risk

Mục tiêu UX:
- giúp user ra quyết định rõ ràng hơn
- không biến thành form tài chính khó dùng

Field chính:
- entryPlan
- stopLoss
- target
- capital
- position sizing mode
- size hoặc inputRiskPercentage
- leverage
- invalidation
- setupTags

### 6.3 Active

Ý nghĩa:
- trade đã vào lệnh

Mục tiêu UX:
- thao tác cực nhanh
- không bắt user mở cả form dài

Field chính:
- actualEntry
- actualEntryTime

### 6.4 Closed

Ý nghĩa:
- trade đã hoàn tất, cần kết quả và reflection

Field chính:
- actualExit
- actualExitTime
- auto-computed pnl
- auto-computed pnlPercentage
- auto-computed rMultiple
- isCorrectPlan
- emotion
- emotionIntensity
- reflection
- lessons

### 6.5 Missed

Ý nghĩa:
- setup có tồn tại nhưng user không vào lệnh

Field chính:
- missedReason
- optional emotion
- optional reflection

`missed` là một outcome có giá trị học tập, không phải trạng thái phụ.

---

## 7. 5 User Flows quan trọng nhất

### Flow 1: Quick Idea Capture

Kịch bản:
- user đang nhìn chart
- thấy một ý tưởng đáng theo dõi
- cần ghi nhanh trước khi mất tập trung

Yêu cầu:
- vào Capture
- nhập tối thiểu vài field
- lưu trong vài giây

Điều không được xảy ra:
- bắt user nhập stop/target/capital ngay
- bắt user hoàn thiện reflection từ đầu

### Flow 2: Upgrade Idea to Planned

Kịch bản:
- user quay lại một idea
- bắt đầu có setup rõ ràng và muốn lập plan

Yêu cầu:
- mở lại entry từ Journal
- thêm plan và risk
- đổi status sang `planned`

Điều app cần hỗ trợ:
- position sizing mode rõ ràng
- feedback dễ hiểu về risk

### Flow 3: Mark Active

Kịch bản:
- user vừa vào lệnh
- cần ghi actual entry nhanh

Yêu cầu:
- từ Journal hoặc Capture
- có action nhanh "Mark active now"
- nếu tick "Now" thì lấy thời gian hiện tại

Điều không được xảy ra:
- phải đi qua form quá dài
- phải nhập cả exit/reflection lúc chưa cần

### Flow 4: Close hoặc Miss Trade

Kịch bản:
- trade kết thúc hoặc bị bỏ lỡ

Yêu cầu:
- user chốt status nhanh
- app tự tính metric
- app đẩy user sang phần process review

Điểm quan trọng:
- sau khi close, app nên nhắc "trade này có đúng plan không?"
- sau khi miss, app nên ưu tiên lý do vì đây là tín hiệu hành vi

### Flow 5: Weekly/Monthly Review

Kịch bản:
- user mở app để nhìn lại một khoảng thời gian

Yêu cầu:
- period toggle: week / month / all-time
- nhìn được process quality trước
- thấy pattern theo setup và emotion

Mục tiêu:
- user rút ra được ít nhất 1 insight hành vi

---

## 8. Thiết kế 3 màn hình của MVP

### 8.1 Capture Screen

Capture nên được thiết kế theo trạng thái, không phải theo schema đầy đủ.

Đề xuất:
- Header hiển thị status hiện tại
- Các section chỉ mở khi cần
- Nút action theo ngữ cảnh:
  - Save idea
  - Upgrade to planned
  - Mark active
  - Close trade
  - Mark missed

Nguyên tắc:
- càng sớm trong lifecycle thì càng ít field
- chỉ hiện field liên quan tới bước tiếp theo

### 8.2 Journal Screen

Journal cần đóng vai trò "actionable backlog".

Cần có:
- list entries
- filter theo status, symbol, emotion, setup, thời gian
- sort theo mới nhất hoặc cần xử lý nhất

Nên có thêm nhóm hoặc badge như:
- Needs planning
- Active
- Needs reflection
- Missed without reason

Quick actions rất quan trọng:
- Continue planning
- Mark active
- Close
- Miss
- Add reflection

### 8.3 Stats Screen

Stats nên đi theo 3 lớp:

1. Activity summary
- ideas captured
- planned
- active
- closed
- missed

2. Process summary
- đúng plan bao nhiêu %
- có reflection bao nhiêu %
- missed reasons
- emotion distribution

3. Performance summary
- expectancy
- total R / avg R
- avg win / avg loss
- setup performance
- emotion-linked performance

Hero metric không nên chỉ là win rate.

---

## 9. MVP Scope đề xuất

### In scope

- 3 màn hình: Capture / Journal / Stats
- status flow đầy đủ
- quick capture
- progressive form theo trạng thái
- Journal filter cơ bản
- quick actions trong Journal
- Stats period filter
- Stats tập trung vào process + pattern + performance cơ bản
- local persistence

### Out of scope cho MVP

- auth
- multi-user
- cloud sync
- PostgreSQL production setup
- import từ project cũ
- AI insight generation
- rulebook engine
- pre-trade checklist nâng cao
- chart/visualization quá nhiều loại

---

## 10. Data Model nguyên tắc cho MVP

MVP dùng local-first architecture:
- Zustand store
- localStorage persistence

Nguyên tắc quan trọng:
- domain model phải phản ánh lifecycle của entry
- validation theo status, không validation "một form cho mọi trạng thái"
- selector tính metrics từ state hiện có
- storage layer có thể thay thế sau này

Điều này cho phép:
- test toàn bộ flow sản phẩm trước
- giữ code đơn giản
- migrate sang PostgreSQL sau mà không đập lại UI

---

## 11. Nguyên tắc validation

Không nên ép mọi field là required ngay từ đầu.

Đề xuất:
- `idea`: chỉ cần field tối thiểu
- `planned`: yêu cầu đủ field plan/risk
- `active`: yêu cầu actual entry + time
- `closed`: yêu cầu exit + process/reflection tối thiểu
- `missed`: yêu cầu missed reason

Validation phải đi theo câu hỏi:
"ở trạng thái này, user cần cung cấp tối thiểu gì để tiếp tục workflow?"

Không đi theo câu hỏi:
"schema cuối cùng của entry đầy đủ là gì?"

---

## 12. Stats Logic định nghĩa trước khi code

Để tránh hiểu sai dữ liệu, cần chốt sớm:

### Period semantics

- Idea volume: theo `createdAt`
- Planned/active counts: theo trạng thái hiện tại trong khoảng chọn
- Closed-trade performance: nên theo `actualExitTime`
- Hold time: tính từ `actualEntryTime -> actualExitTime`

### Process semantics

- `isCorrectPlan` là process metric, không phải performance metric
- `missed` phải được tính như dữ liệu hành vi
- emotion analysis chỉ đáng tin khi reflection được nhập đủ đều

### Capital semantics

- nếu chưa có baseline capital rõ ràng thì chưa nên làm equity curve quá nặng
- trước mắt ưu tiên `R-multiple`, expectancy, avg win/loss

---

## 13. Thứ tự implementation đề xuất

### Phase 1: Product foundations

- chốt domain model
- chốt status-based validation
- chốt screen information architecture
- chốt user flows và quick actions

### Phase 2: Capture + lifecycle

- tạo mới entry
- edit entry theo trạng thái
- chuyển trạng thái
- auto-compute các metric cơ bản

### Phase 3: Journal

- list entries
- filter cơ bản
- quick actions
- nhóm "needs attention"

### Phase 4: Stats

- period filter
- process summary
- performance summary
- setup/emotion breakdown

### Phase 5: Hardening

- export/import JSON
- dữ liệu mẫu để test flow
- polish UX
- chuẩn bị abstraction cho backend

### Phase 6: PostgreSQL sau MVP

Chỉ làm khi:
- product flow đã ổn
- field model đã tương đối ổn định
- stats semantics đã chốt
- cần backup/sync/query mạnh hơn local

Lúc đó mới thêm:
- PostgreSQL schema
- API layer
- migration path local -> backend

---

## 14. Vì sao PostgreSQL để sau

Lý do không phải vì PostgreSQL không quan trọng.

Lý do là vì thứ cần chứng minh đầu tiên là:
- user có chịu dùng app mỗi ngày không
- flow có mượt không
- stats có tạo ra insight không

Tất cả những điều này đều có thể test tốt với local-first MVP.

PostgreSQL giải quyết bài toán:
- persistence mạnh hơn
- aggregate query tốt hơn
- sync/multi-device
- scale dữ liệu dài hạn

Nhưng nó không tự giải quyết:
- quick capture có đủ nhanh không
- user có chịu reflect không
- Journal có giúp user hoàn tất workflow không
- Stats có giúp sửa hành vi không

---

## 15. Kết luận

Phiên bản V2 chọn hướng:

- product workflow trước
- status-based UX trước
- process review trước
- local-first trước
- backend/storage nâng cấp sau

Nếu MVP làm đúng hướng này, lúc thêm PostgreSQL sau đó sẽ là nâng cấp hạ tầng cho một loop sản phẩm đã chứng minh được, thay vì cố cứu một UX chưa chắc đúng.
