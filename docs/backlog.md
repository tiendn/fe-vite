# Trading Memo MVP Backlog

## Mục đích

Backlog này chuyển `plan-v2.md` và `plan-decisions.md` thành các phase build có thể thực hiện.

Nguyên tắc:
- build theo product loop
- ưu tiên end-to-end usable flow
- tránh làm hạ tầng quá sớm

---

## Phase 0: Align Foundation

### Mục tiêu

Chốt lại domain và loại bỏ những phần UI/model đang lệch với product decisions.

### Công việc

- cập nhật model/type để phản ánh required fields theo status
- thêm hoặc chỉnh validation strategy theo status
- tách logic compute khỏi `CaptureScreen`
- rà lại mock data theo model mới

### Cần chỉnh từ code hiện tại

- `CaptureScreen` đang cho đổi status khá tự do
- `StatsScreen` đang performance-first
- model hiện tại đang coi nhiều field như luôn tồn tại dù product flow không yêu cầu ở mọi status

### Acceptance criteria

- đã có một nguồn truth rõ ràng cho entry lifecycle
- có helper hoặc schema cho từng status
- logic compute không còn nằm rải rác trong input handler

---

## Phase 1: Capture MVP

### Mục tiêu

User có thể tạo và cập nhật entry theo đúng lifecycle, với ma sát thấp.

### Công việc

- thiết kế lại `CaptureScreen` theo contextual actions thay vì status switcher tự do
- giữ section-based layout đang có, nhưng chỉ hiện đúng phần cần thiết
- tạo CTA theo trạng thái:
  - Save idea
  - Upgrade to planned
  - Mark active
  - Close trade
  - Mark missed
- thêm time input với `Now` option cho entry/exit time
- đảm bảo `closed` bắt buộc reflection
- đảm bảo `missed` bắt buộc reason
- hỗ trợ auto compute cho:
  - risk amount
  - computed risk %
  - pnl
  - pnl %
  - r multiple

### Acceptance criteria

- user tạo được `idea` chỉ với `symbol + thesis`
- user nâng `idea -> planned -> active -> closed/missed` không cần workaround
- user không bị hỏi các field không liên quan tới status hiện tại
- field auto-compute hiển thị đúng và không yêu cầu nhập tay

---

## Phase 2: Journal MVP

### Mục tiêu

Journal trở thành nơi theo dõi và tiếp tục workflow, không chỉ là nơi xem list.

### Công việc

- giữ search + status filter hiện có
- thêm quick actions trực tiếp trên card
- thêm trạng thái hiển thị `Needs attention`
- sắp xếp ưu tiên:
  - active
  - needs reflection
  - recent
- hiển thị metadata hữu ích hơn trên card:
  - current status
  - reflection completeness
  - missed reason presence
  - hold time nếu có
- cho phép mở entry vào đúng step cần tiếp tục

### Acceptance criteria

- user nhìn Journal biết ngay trade nào cần xử lý tiếp
- ít nhất các status `idea`, `planned`, `active` đều có quick action phù hợp
- user không phải click sâu chỉ để làm bước kế tiếp

---

## Phase 3: Stats MVP

### Mục tiêu

Stats giúp user review process và rút pattern, không chỉ xem kết quả.

### Công việc

- thêm period filter:
  - week
  - month
  - all-time
- tổ chức lại màn hình Stats thành 4 khối:
  - activity summary
  - process summary
  - performance summary
  - pattern breakdown
- đổi hero metrics:
  - expectancy
  - % đúng plan
  - % có reflection
- đẩy `win rate` xuống vai trò phụ
- thêm các summary cards phù hợp với process:
  - ideas captured
  - trades closed
  - trades missed
  - correct-plan rate
  - reflection completion rate
- thêm pattern breakdown:
  - setup performance
  - emotion-linked performance
  - missed reasons nếu đủ dữ liệu

### Acceptance criteria

- user có thể đổi period và thấy số liệu thay đổi hợp lý
- user nhìn Stats và hiểu được ít nhất một insight về process
- Stats không còn cảm giác là chỉ để xem win rate/equity

### Ghi chú metric

`reflection completion rate` trong MVP được tính trên các entry có outcome:
- `closed`
- `missed`

---

## Phase 4: State, Selectors, and Domain Helpers

### Mục tiêu

Làm sạch nền logic để app dễ mở rộng và dễ chuyển backend sau này.

### Công việc

- thêm domain helpers:
  - compute risk metrics
  - compute pnl metrics
  - compute hold time
  - derive status completeness
- thêm selectors cho Journal và Stats
- tách selector theo mục đích:
  - activity stats
  - process stats
  - performance stats
  - pattern stats
- tránh lặp logic trong component

### Acceptance criteria

- component render chủ yếu dựa vào selector/helper
- không có công thức quan trọng bị copy-paste ở nhiều nơi
- dễ thay nguồn dữ liệu từ local store sang repository khác

---

## Phase 5: UX Polish

### Mục tiêu

App dùng mượt trong thực tế, không chỉ đúng logic.

### Công việc

- empty states cho từng màn hình
- loading/transition states hợp lý
- microcopy rõ hơn cho CTA
- xác nhận trước các hành động có ảnh hưởng lớn nếu cần
- tối ưu card density cho Journal
- tối ưu mobile layout cho Capture và Journal
- polish dark UI đang có, giữ cá tính hiện tại

### Acceptance criteria

- không có màn hình nào rơi vào trạng thái "đúng logic nhưng khó dùng"
- flow chính chạy ổn trên desktop và mobile
- text trên màn hình giúp user hiểu bước tiếp theo

---

## Phase 6: Data Confidence

### Mục tiêu

Đảm bảo dữ liệu đủ đáng tin để review behavior.

### Công việc

- cập nhật mock/sample data để phủ nhiều status
- thêm test cho domain helpers
- thêm test cho status-based validation
- thêm test cho selectors stats quan trọng
- xác nhận semantics period:
  - `createdAt`
  - `actualEntryTime`
  - `actualExitTime`

### Acceptance criteria

- metric chính không bị sai do chọn nhầm timestamp
- các status transition quan trọng có test
- reflection/missed reason rules có test

---

## Phase 7: Export/Import nhẹ

### Mục tiêu

Cho user một mức an toàn dữ liệu trước khi có backend.

### Công việc

- export JSON
- import JSON có validation
- xử lý version nhẹ nếu cần

### Acceptance criteria

- user backup và restore được data local
- import không phá store nếu file sai cấu trúc

---

## Phase 8: PostgreSQL Readiness

### Mục tiêu

Chuẩn bị cho backend khi MVP local-first đã chứng minh được loop sản phẩm.

### Chỉ bắt đầu phase này khi

- Capture flow đã ổn
- Journal thật sự dùng như work queue
- Stats semantics đã chốt
- domain helpers/selectors đã ổn định

### Công việc

- define repository interface
- map local model sang backend model
- chốt schema PostgreSQL
- chốt API responses
- lên migration path local -> backend

### Acceptance criteria

- backend là thay persistence layer, không phải đập lại product flow
- team hiểu rõ metric nào tính ở đâu
- migration không làm lệch semantics đã chốt ở MVP

---

## Suggested Execution Order

1. Phase 0
2. Phase 1
3. Phase 2
4. Phase 4
5. Phase 3
6. Phase 5
7. Phase 6
8. Phase 7
9. Phase 8

### Ghi chú

Phase 4 nên làm ngay sau Capture và Journal cơ bản, vì lúc đó các helper/selectors sẽ bắt đầu có hình dạng rõ ràng. Sau đó quay lại hoàn thiện Stats sẽ sạch hơn.

---

## High-Risk Items cần canh

- để status switch tự do sẽ làm bẩn lifecycle
- để reflection là optional ở `closed` sẽ làm hỏng giá trị review
- dùng `createdAt` cho mọi metric sẽ làm Stats sai nghĩa
- làm Stats quá thiên performance sẽ lệch product thesis
- giữ logic compute trong component sẽ khó migrate và khó test

---

## Definition of "Ready to Code"

Đội có thể bắt đầu implementation khi:
- đồng ý với `plan-v2.md`
- đồng ý với `plan-decisions.md`
- dùng backlog này làm thứ tự build
- chấp nhận local-first MVP trước PostgreSQL
