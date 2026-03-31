# Plan: Port Trading Memo từ Firebase sang Trading Memo (TanStack + Zustand)

## Context

Project `trading-memo-firebase` là một trading journal app chạy trên Firebase (Auth + Firestore) với 3 màn hình chính: Capture (tạo/sửa entry), Journal (danh sách), Stats (thống kê). UI/UX tốt — dark theme, orange accent, multi-step form theo workflow Idea → Planned → Active → Closed/Missed.

Project `trading-memo` đã có skeleton sẵn (React 19 + Vite + TanStack Router + TanStack Query + Zustand + Zod 4 + shadcn/ui) nhưng chưa có business logic. Mục tiêu: port toàn bộ ý tưởng và UI sang project này, viết đúng pattern của project (file-based routing, Zustand store, Zod validation).

**Quyết định kiến trúc:**
- **Storage**: Zustand + localStorage (MVP) → migrate sang PostgreSQL sau này
- **Auth**: Bỏ login screen (single user)
- **Routing**: TanStack Router file-based routes
- **Animation**: Motion (framer-motion)
- **Charts**: Recharts
- **Date**: dayjs (nhẹ hơn date-fns)

---

## Requirement Analysis (@docs/requirement.md) vs Design

So sánh giữa requirement hiện tại và thiết kế từ trading-memo-firebase:

| Feature | Requirement | Firebase design | Gap | Action |
|---|---|---|---|---|
| Status flow | `idea` → `planned` → `executed` / `missed` | `idea` → `planned` → `active` → `closed` / `missed` | Khác naming | Giữ `active` + `closed` (chi tiết hơn) |
| TradingView snapshot | ✅ Có | ❌ Không | Thiếu | **THÊM field** |
| Emotion intensity | ✅ Có (1-5) | ❌ Không | Thiếu | **THÊM field + slider UI** |
| Weekly/Monthly stats | ✅ Có | ❌ Không (all-time) | Thiếu | **THÊM period filter** |
| Quick capture | ✅ "ghi nhanh trước, bổ sung sau" | ✅ Progressive disclosure | ✅ | Giữ nguyên |
| Setup tags | ✅ | ✅ | ✅ | Giữ nguyên |
| Invalidation | ✅ | ✅ | ✅ | Giữ nguyên |
| PnL%, R-multiple | ✅ | ✅ | ✅ | Giữ nguyên |
| "Có đúng plan không?" | ✅ (yes/no) | ✅ (`isCorrectPlan`) | ✅ | Giữ nguyên |

**Stats dashboard yêu cầu:**
> "Win rate, avg win/loss, expectancy, group by setup/emotion, filter theo tuần/tháng — toàn bộ là aggregate queries"

Đây là lý do chính để dùng PostgreSQL sau này: aggregate queries nhanh và mạnh.

---

## Database Design (PostgreSQL)

### Phase DB: PostgreSQL Schema

Dành cho tương lai khi migrate từ localStorage lên PostgreSQL. Design single-user trước, dễ extend sang multi-user.

### Table: `entries`

```sql
-- ===== ENTRIES TABLE =====
CREATE TABLE entries (
    -- Primary Key
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Status & Basic Info
    status VARCHAR(20) NOT NULL CHECK (status IN ('idea', 'planned', 'active', 'closed', 'missed')),
    asset VARCHAR(50) NOT NULL,
    symbol VARCHAR(100) NOT NULL,
    context TEXT,
    trading_view_snapshot TEXT,

    -- Thesis
    thesis TEXT NOT NULL,
    setup_tags TEXT[],           -- PostgreSQL array type: ['wedge', 'breakout']
    invalidation TEXT,

    -- Plan
    entry_plan DECIMAL(20, 8),
    stop_loss DECIMAL(20, 8),
    target DECIMAL(20, 8),
    capital DECIMAL(20, 8),

    -- Position Sizing (chọn 1 trong 2 - user input)
    -- Option A: Nhập trực tiếp size (units/contracts/lot)
    size DECIMAL(20, 8),
    -- Option B: Nhập % risk trên capital → hệ thống tính size
    input_risk_percentage DECIMAL(5, 2),

    -- Leverage (1-125, user input)
    leverage INTEGER CHECK (leverage BETWEEN 1 AND 125),

    -- Execution
    actual_entry DECIMAL(20, 8),
    actual_entry_time BIGINT,     -- Timestamp milliseconds (user input)
    actual_exit DECIMAL(20, 8),
    actual_exit_time BIGINT,      -- Timestamp milliseconds (user input)

    -- AUTO-COMPUTED by Trigger
    -- Risk metrics (từ entry_plan, stop_loss, size/capital)
    risk_amount DECIMAL(20, 8),           -- ABS(entry_plan - stop_loss) * size
    computed_risk_percentage DECIMAL(5, 2), -- (risk_amount / capital) * 100

    -- PnL metrics (từ actual_entry, actual_exit)
    pnl DECIMAL(20, 8),                   -- capital * pnl_percentage / 100
    pnl_percentage DECIMAL(10, 2),
    r_multiple DECIMAL(10, 2),
    is_correct_plan BOOLEAN DEFAULT true,

    -- Missed
    missed_reason TEXT,

    -- Reflection
    emotion VARCHAR(20) NOT NULL CHECK (emotion IN ('calm', 'anxious', 'fearful', 'greedy', 'FOMO', 'overconfident', 'frustrated', 'tilted', 'bored')),
    emotion_intensity INTEGER CHECK (emotion_intensity BETWEEN 1 AND 5),
    reflection TEXT,
    lessons TEXT,

    -- Timestamps
    created_at BIGINT NOT NULL,  -- milliseconds timestamp (đồng bộ với frontend)
    updated_at BIGINT NOT NULL
);

-- ===== INDEXES =====
-- Performance cho Journal list (sort by date desc)
CREATE INDEX idx_entries_created_at ON entries(created_at DESC);

-- Performance cho filter theo status
CREATE INDEX idx_entries_status ON entries(status);

-- Performance cho search theo symbol
CREATE INDEX idx_entries_symbol ON entries(symbol);

-- Performance cho emotion analysis
CREATE INDEX idx_entries_emotion ON entries(emotion);

-- Composite index cho period filter (week/month stats)
CREATE INDEX idx_entries_created_status ON entries(created_at DESC, status);

-- GIN index cho array search (setup tags)
CREATE INDEX idx_entries_setup_tags ON entries USING GIN(setup_tags);

-- ===== CONSTRAINT: Position Sizing =====
-- Chỉ 1 trong size hoặc input_risk_percentage (hoặc cả 2 khi idea stage)
ALTER TABLE entries ADD CONSTRAINT check_position_sizing
    CHECK (
        (size IS NOT NULL AND size > 0 AND input_risk_percentage IS NULL) OR
        (input_risk_percentage IS NOT NULL AND input_risk_percentage > 0 AND input_risk_percentage <= 100 AND size IS NULL) OR
        (size IS NULL AND input_risk_percentage IS NULL)  -- Idea stage
    );

-- ===== TRIGGER: Auto-compute Metrics =====
-- Tự động tính: risk_amount, computed_risk_percentage, pnl, pnl_percentage, r_multiple
CREATE OR REPLACE FUNCTION compute_entry_metrics()
RETURNS TRIGGER AS $$
BEGIN
    -- ===== COMPUTE RISK METRICS =====
    IF NEW.entry_plan IS NOT NULL AND NEW.stop_loss IS NOT NULL AND NEW.entry_plan > 0 THEN
        DECLARE
            risk_per_unit DECIMAL(20, 8);
        BEGIN
            risk_per_unit := ABS(NEW.entry_plan - NEW.stop_loss);

            -- IF size provided → compute risk_amount, risk_percentage
            IF NEW.size IS NOT NULL AND NEW.size > 0 THEN
                NEW.risk_amount := risk_per_unit * NEW.size;
                IF NEW.capital IS NOT NULL AND NEW.capital > 0 THEN
                    NEW.computed_risk_percentage := (NEW.risk_amount / NEW.capital) * 100;
                END IF;

            -- ELSE IF input_risk_percentage provided → compute size từ risk
            ELSIF NEW.input_risk_percentage IS NOT NULL AND NEW.capital IS NOT NULL AND NEW.capital > 0 THEN
                NEW.risk_amount := NEW.capital * NEW.input_risk_percentage / 100;
                NEW.size := NEW.risk_amount / risk_per_unit;
                NEW.computed_risk_percentage := NEW.input_risk_percentage;
            END IF;
        END;
    END IF;

    -- ===== COMPUTE PNL METRICS =====
    IF NEW.actual_exit IS NOT NULL AND NEW.actual_entry IS NOT NULL AND NEW.actual_entry > 0 THEN
        NEW.pnl_percentage := ((NEW.actual_exit - NEW.actual_entry) / NEW.actual_entry) * 100;

        IF NEW.capital IS NOT NULL THEN
            NEW.pnl := NEW.capital * NEW.pnl_percentage / 100;
        END IF;

        -- R-multiple (risk/reward ratio)
        IF NEW.stop_loss IS NOT NULL AND NEW.stop_loss != NEW.actual_entry THEN
            NEW.r_multiple := (NEW.actual_exit - NEW.actual_entry) / ABS(NEW.actual_entry - NEW.stop_loss);
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_compute_entry_metrics
    BEFORE INSERT OR UPDATE OF entry_plan, stop_loss, size, capital, input_risk_percentage, actual_entry, actual_exit
    ON entries
    FOR EACH ROW
    EXECUTE FUNCTION compute_entry_metrics();

-- ===== VIEWS FOR STATS DASHBOARD =====

-- View: Closed trades với all metrics (tính stats nhanh hơn)
CREATE VIEW closed_trades_view AS
SELECT
    id,
    symbol,
    asset,
    pnl_percentage,
    r_multiple,
    capital,
    pnl,
    emotion,
    emotion_intensity,
    setup_tags,
    is_correct_plan,
    created_at,
    actual_entry_time,
    actual_exit_time,
    -- Helper columns cho aggregation
    EXTRACT(EPOCH FROM to_timestamp(created_at / 1000)) as created_epoch,
    DATE_TRUNC('week', to_timestamp(created_at / 1000)) as week_start,
    DATE_TRUNC('month', to_timestamp(created_at / 1000)) as month_start
FROM entries
WHERE status = 'closed' AND pnl_percentage IS NOT NULL;

-- ===== AGGREGATE QUERIES EXAMPLES =====

-- 1. Basic Stats (Win Rate, Avg Win/Loss, Expectancy, Total R)
SELECT
    COUNT(*) as total_trades,
    SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) as win_count,
    SUM(CASE WHEN pnl_percentage <= 0 THEN 1 ELSE 0 END) as loss_count,
    ROUND(100.0 * SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) / COUNT(*), 2) as win_rate,
    AVG(CASE WHEN pnl_percentage > 0 THEN r_multiple END) as avg_r_win,
    AVG(CASE WHEN pnl_percentage <= 0 THEN r_multiple END) as avg_r_loss,
    SUM(r_multiple) as total_r,
    AVG(r_multiple) as avg_r
FROM closed_trades_view;

-- 2. Expectancy Calculation
WITH stats AS (
    SELECT
        AVG(CASE WHEN pnl_percentage > 0 THEN r_multiple END) as avg_r_win,
        AVG(CASE WHEN pnl_percentage <= 0 THEN ABS(r_multiple) END) as avg_r_loss,
        SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END)::FLOAT / COUNT(*) as win_rate
    FROM closed_trades_view
)
SELECT
    (win_rate * avg_r_win) - ((1 - win_rate) * avg_r_loss) as expectancy
FROM stats;

-- 3. Group by Emotion (emotion-linked performance)
SELECT
    emotion,
    emotion_intensity,
    COUNT(*) as trade_count,
    SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) as wins,
    ROUND(100.0 * SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) / COUNT(*), 2) as win_rate,
    AVG(r_multiple) as avg_r,
    SUM(r_multiple) as total_r
FROM closed_trades_view
GROUP BY emotion, emotion_intensity
ORDER BY avg_r DESC;

-- 4. Group by Setup Tag (setup performance)
SELECT
    UNNEST(setup_tags) as setup_tag,
    COUNT(*) as trade_count,
    SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) as wins,
    ROUND(100.0 * SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) / COUNT(*), 2) as win_rate,
    AVG(r_multiple) as avg_r
FROM closed_trades_view
GROUP BY setup_tag
ORDER BY avg_r DESC;

-- 5. Weekly Stats
SELECT
    DATE_TRUNC('week', to_timestamp(created_at / 1000)) as week,
    COUNT(*) as trades,
    SUM(r_multiple) as total_r,
    AVG(r_multiple) as avg_r,
    ROUND(100.0 * SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) / COUNT(*), 2) as win_rate
FROM entries
WHERE status = 'closed'
GROUP BY DATE_TRUNC('week', to_timestamp(created_at / 1000))
ORDER BY week DESC;

-- 6. Monthly Stats
SELECT
    DATE_TRUNC('month', to_timestamp(created_at / 1000)) as month,
    COUNT(*) as trades,
    SUM(r_multiple) as total_r,
    AVG(r_multiple) as avg_r,
    ROUND(100.0 * SUM(CASE WHEN pnl_percentage > 0 THEN 1 ELSE 0 END) / COUNT(*), 2) as win_rate
FROM entries
WHERE status = 'closed'
GROUP BY DATE_TRUNC('month', to_timestamp(created_at / 1000))
ORDER BY month DESC;

-- 7. Current Week/Month/All-time (cho Stats period filter)
-- All-time
SELECT * FROM stats_query;  -- (sử dụng query #1)

-- This week
SELECT * FROM entries
WHERE status = 'closed'
  AND created_at >= EXTRACT(EPOCH FROM DATE_TRUNC('week', NOW())) * 1000;

-- This month
SELECT * FROM entries
WHERE status = 'closed'
  AND created_at >= EXTRACT(EPOCH FROM DATE_TRUNC('month', NOW())) * 1000;

-- 8. Equity Curve Data (cumulative P&L over time)
WITH equity_curve AS (
    SELECT
        created_at,
        pnl,
        SUM(pnl) OVER (ORDER BY created_at) + 10000 as equity  -- 10000 = initial capital
    FROM entries
    WHERE status = 'closed' AND pnl IS NOT NULL
    ORDER BY created_at
)
SELECT
    to_timestamp(created_at / 1000) as date,
    ROUND(equity, 2) as equity
FROM equity_curve;

-- 9. Emotion Distribution (cho bar chart)
SELECT
    emotion,
    COUNT(*) as count
FROM entries
GROUP BY emotion
ORDER BY count DESC;

-- ===== MIGRATION PATH =====
-- Phase 1 (MVP): Zustand + localStorage (ko cần DB)
-- Phase 2: Export/Import JSON để backup data
-- Phase 3: Thêm PostgreSQL với API layer (ofetch + Zod validation)
-- Phase 4: Migrate localStorage → PostgreSQL via import script
```

### API Endpoints (cho Phase 3)

```
GET    /api/entries              — List all entries (filter: status, symbol, date range)
POST   /api/entries              — Create new entry
GET    /api/entries/:id          — Get single entry
PUT    /api/entries/:id          — Update entry
DELETE /api/entries/:id          — Delete entry

GET    /api/stats/summary        — Win rate, total R, expectancy (all-time/week/month)
GET    /api/stats/equity-curve   — Equity data points
GET    /api/stats/by-emotion     — Performance grouped by emotion
GET    /api/stats/by-setup       — Performance grouped by setup tags
GET    /api/stats/weekly         — Weekly breakdown
GET    /api/stats/monthly        — Monthly breakdown
```

### Zod Schemas cho API Response

```typescript
// src/lib/validations/api-stats.ts
import { z } from 'zod'

export const statsSummarySchema = z.object({
    period: z.enum(['week', 'month', 'all']),
    totalTrades: z.number(),
    winCount: z.number(),
    lossCount: z.number(),
    winRate: z.number(),
    avgRWin: z.number().nullable(),
    avgRLoss: z.number().nullable(),
    totalR: z.number(),
    avgR: z.number(),
    expectancy: z.number(),
})

export const equityCurvePointSchema = z.object({
    date: z.string(),      // ISO date string
    equity: z.number(),
})

export const equityCurveSchema = z.array(equityCurvePointSchema)

export const emotionPerformanceSchema = z.object({
    emotion: z.string(),
    emotionIntensity: z.number().optional(),
    tradeCount: z.number(),
    wins: z.number(),
    winRate: z.number(),
    avgR: z.number(),
    totalR: z.number(),
})

export const setupPerformanceSchema = z.object({
    setupTag: z.string(),
    tradeCount: z.number(),
    wins: z.number(),
    winRate: z.number(),
    avgR: z.number(),
})
```
| PnL%, R-multiple | ✅ | ✅ | ✅ | Giữ nguyên |
| "Có đúng plan không?" | ✅ (yes/no) | ✅ (`isCorrectPlan`) | ✅ | Giữ nguyên |

**Kết luận:** Thiết kế cơ bản OK với requirement, chỉ cần thêm 3 tính năng:
1. `tradingViewSnapshot` field (TradingView chart link)
2. `emotionIntensity` field (1-5) + UI slider
3. Weekly/Monthly/All-time period filter trong Stats screen

Đã được update vào plan dưới đây.

---

## Phase 0: Dọn dẹp & cài dependencies

### Step 0.1: Cài dependencies mới
```bash
pnpm add recharts motion dayjs clsx
```
- `recharts` — biểu đồ equity curve + emotion distribution
- `motion` — animation cho form sections (import từ `motion/react`)
- `dayjs` — format ngày tháng trong Journal/Stats (nhẹ hơn date-fns)
- `clsx` — fix hàm `cn()` cho đúng pattern shadcn

### Step 0.2: Fix `cn()` utility
**File:** `src/lib/utils.ts`

Hiện tại:
```ts
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: string[]) {
    return twMerge(...inputs)
}
```

Sửa thành:
```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
```

**Lý do:** Component `button.tsx` (shadcn) truyền `ClassValue` (object, array, undefined), không phải chỉ `string`. Nếu không fix sẽ bị TypeScript error.

### Step 0.3: Dọn CSS boilerplate
**File:** `src/assets/css/App.css` → **XÓA FILE NÀY**

**File:** `src/Provider.tsx` → Xóa dòng `import './assets/css/App.css'`

Sửa thành:
```tsx
import { QueryProvider } from '@/provider/queryProvider'

function Provider({ children }: { children: React.ReactNode }) {
    return <QueryProvider>{children}</QueryProvider>
}

export default Provider
```

**File:** `src/assets/css/index.css` — Dọn boilerplate Vite styles

Giữ lại:
- `@import 'tailwindcss'` và `@import 'tw-animate-css'`
- `@custom-variant dark`
- CSS variables trong `:root` và `.dark`
- `@theme inline` block
- `@layer base` block

**Xóa bỏ** toàn bộ:
- Block `a { font-weight: 500; ... }` và `a:hover { ... }`
- Block `body { margin: 0; display: flex; place-items: center; ... }`
- Block `h1 { font-size: 3.2em; ... }`
- Block `button { border-radius: 8px; ... }` và `button:hover`, `button:focus`
- Block `@media (prefers-color-scheme: light) { ... }`

Thêm vào cuối `@layer base`:
```css
@layer base {
    * {
        @apply border-border outline-ring/50;
    }
    body {
        @apply bg-background text-foreground;
    }
}
```
(Giữ nguyên phần này, đã có sẵn)

### Step 0.4: Cập nhật `index.html`
**File:** `index.html`

```html
<!DOCTYPE html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <link href="/src/assets/css/index.css" rel="stylesheet" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>trading-memo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Thay đổi:
- Thêm `class="dark"` vào `<html>` → kích hoạt dark CSS variables
- Đổi `<title>` thành "trading-memo"

### Step 0.5: Xóa files demo/boilerplate
Xóa các files sau (không cần thiết cho app mới):
- `src/components/Counter/` (cả folder)
- `src/components/Counter.tsx`
- `src/components/Counter_Closure/` (cả folder)
- `src/components/Example.tsx`
- `src/components/NestedRerender/` (cả folder)
- `src/components/Button.tsx`
- `src/views/Home.tsx` (hoặc cả folder `src/views/`)
- `src/stores/counter.ts`
- `src/provider/counterProvider.tsx`
- `src/assets/css/App.css`

**Lưu ý:** Giữ lại `src/components/ui/button.tsx` (shadcn component)

---

## Phase 1: Types, Schemas & Constants

### Step 1.1: Tạo types cho trading
**File:** `src/models/trading.ts` (tạo mới, thay thế nội dung cũ của `src/models/types.ts`)

```ts
// ===== CONSTANTS =====
export const ENTRY_STATUSES = ['idea', 'planned', 'active', 'closed', 'missed'] as const
export const EMOTIONS = ['calm', 'anxious', 'fearful', 'greedy', 'FOMO', 'overconfident', 'frustrated', 'tilted', 'bored'] as const
export const ASSET_TYPES = ['Crypto', 'Forex', 'Stocks', 'Commodities'] as const
export const EMOTION_INTENSITIES = [1, 2, 3, 4, 5] as const

// ===== TYPES =====
export type EntryStatus = (typeof ENTRY_STATUSES)[number]
export type Emotion = (typeof EMOTIONS)[number]
export type AssetType = (typeof ASSET_TYPES)[number]
export type EmotionIntensity = (typeof EMOTION_INTENSITIES)[number]

export interface TradingEntry {
    id: string
    createdAt: number          // timestamp ms
    updatedAt: number          // timestamp ms
    status: EntryStatus

    // ===== USER INPUT: Basic Info =====
    asset: string
    symbol: string
    context?: string
    tradingViewSnapshot?: string  // TradingView chart snapshot link

    // ===== USER INPUT: Thesis =====
    thesis: string
    setupTags: string[]
    invalidation?: string

    // ===== USER INPUT: Plan =====
    entryPlan?: number
    stopLoss?: number
    target?: number
    capital?: number

    // ===== USER INPUT: Position Sizing (chọn 1 trong 2) =====
    size?: number              // Option A: Position size trực tiếp
    inputRiskPercentage?: number  // Option B: % risk trên capital

    // ===== USER INPUT: Leverage (1-125) =====
    leverage?: number          // 1-125

    // ===== USER INPUT: Execution =====
    actualEntry?: number
    actualEntryTime?: number   // timestamp ms
    actualExit?: number
    actualExitTime?: number    // timestamp ms

    // ===== AUTO-COMPUTED (by DB trigger hoặc FE) =====
    // Risk metrics
    riskAmount?: number        // Auto: ABS(entryPlan - stopLoss) * size
    computedRiskPercentage?: number  // Auto: (riskAmount / capital) * 100

    // PnL metrics
    pnl?: number               // Auto: capital * pnlPercentage / 100
    pnlPercentage?: number     // Auto: ((actualExit - actualEntry) / actualEntry) * 100
    rMultiple?: number         // Auto: (actualExit - actualEntry) / |actualEntry - stopLoss|

    // ===== USER INPUT: Other =====
    isCorrectPlan: boolean
    missedReason?: string

    // ===== USER INPUT: Reflection =====
    emotion: Emotion
    emotionIntensity?: EmotionIntensity  // 1-5 scale
    reflection: string
    lessons: string
}

// ===== HELPER: Computed holdTime (FE only) =====
// holdTime không lưu trong DB, FE tính từ actualEntryTime và actualExitTime
export function formatHoldTime(entryTime?: number, exitTime?: number): string | undefined {
    if (!entryTime || !exitTime) return undefined

    const diff = exitTime - entryTime  // milliseconds
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
}

// Store types
export interface TradingState {
    entries: TradingEntry[]
}

export interface TradingActions {
    addEntry: (entry: Omit<TradingEntry, 'id' | 'createdAt' | 'updatedAt'>) => void
    updateEntry: (id: string, data: Partial<TradingEntry>) => void
    deleteEntry: (id: string) => void
    getEntry: (id: string) => TradingEntry | undefined
}

export type TradingStore = TradingState & TradingActions
```

Sau đó xóa file `src/models/types.ts` (cũ, chứa Counter types).

### Step 1.2: Tạo Zod validation schemas
**File:** `src/lib/validations/trading.ts` (tạo mới)

```ts
import { z } from 'zod'

export const entryStatusSchema = z.enum(['idea', 'planned', 'active', 'closed', 'missed'])
export const emotionSchema = z.enum(['calm', 'anxious', 'fearful', 'greedy', 'FOMO', 'overconfident', 'frustrated', 'tilted', 'bored'])
export const emotionIntensitySchema = z.enum([1, 2, 3, 4, 5])
export const assetTypeSchema = z.enum(['Crypto', 'Forex', 'Stocks', 'Commodities'])

export const tradingEntrySchema = z.object({
    id: z.string().uuid(),
    createdAt: z.number(),
    updatedAt: z.number(),
    status: entryStatusSchema,
    asset: z.string().min(1),
    symbol: z.string().min(1, 'Symbol is required'),
    context: z.string().optional(),
    tradingViewSnapshot: z.string().url().optional().or(z.literal('')),
    thesis: z.string(),
    setupTags: z.array(z.string()),
    invalidation: z.string().optional(),
    // Plan
    entryPlan: z.number().optional(),
    stopLoss: z.number().optional(),
    target: z.number().optional(),
    capital: z.number().optional(),
    // Position sizing (chọn 1 trong 2)
    size: z.number().optional(),
    inputRiskPercentage: z.number().min(0).max(100).optional(),
    // Leverage
    leverage: z.number().int().min(1).max(125).optional(),
    // Execution
    actualEntry: z.number().optional(),
    actualEntryTime: z.number().optional(),
    actualExit: z.number().optional(),
    actualExitTime: z.number().optional(),
    // Auto-computed
    riskAmount: z.number().optional(),
    computedRiskPercentage: z.number().optional(),
    pnl: z.number().optional(),
    pnlPercentage: z.number().optional(),
    rMultiple: z.number().optional(),
    // Other
    isCorrectPlan: z.boolean(),
    missedReason: z.string().optional(),
    emotion: emotionSchema,
    emotionIntensity: emotionIntensitySchema.optional(),
    reflection: z.string(),
    lessons: z.string(),
})

// Constraint: chỉ 1 trong size hoặc inputRiskPercentage
export const positionSizingSchema = z.discriminatedUnion('mode', [
    z.object({ mode: z.literal('size'), size: z.number().positive() }),
    z.object({ mode: z.literal('risk'), inputRiskPercentage: z.number().positive().max(100) }),
    z.object({ mode: z.literal('none') }),  // Idea stage
])

// Schema cho tạo mới (không cần id, createdAt, updatedAt)
export const createTradingEntrySchema = tradingEntrySchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
})

// Schema cho search params route /capture
export const captureSearchSchema = z.object({
    entryId: z.string().optional(),
})

// Inferred types
export type TradingEntryZ = z.infer<typeof tradingEntrySchema>
export type CreateTradingEntry = z.infer<typeof createTradingEntrySchema>
```

**File:** `src/lib/validations/index.ts` — Thêm export:
```ts
export * from './trading'
```

### Step 1.3: Tạo mock data
**File:** `src/lib/constants.ts` (tạo mới)

```ts
import type { TradingEntry } from '@/models/trading'

export const MOCK_ENTRIES: TradingEntry[] = [
    {
        id: crypto.randomUUID(),
        createdAt: Date.now() - 86400000 * 2,   // 2 ngày trước
        updatedAt: Date.now() - 86400000,
        status: 'closed',
        asset: 'Crypto',
        symbol: 'BTC/USDT',
        thesis: 'Breakout from descending wedge on 4H. Volume increasing on approach to resistance.',
        setupTags: ['wedge', 'breakout', 'volume'],
        entryPlan: 64000,
        stopLoss: 62500,
        target: 68000,
        size: 0.5,
        capital: 10000,
        actualEntry: 64100,
        actualExit: 68200,
        pnlPercentage: 6.5,
        pnl: 650,
        rMultiple: 2.56,
        holdTime: '3 days',
        isCorrectPlan: true,
        emotion: 'calm',
        reflection: 'Followed the plan. Entry was slightly late but thesis played out well.',
        lessons: 'Patience on the entry paid off. Trust the setup.',
    },
    {
        id: crypto.randomUUID(),
        createdAt: Date.now() - 86400000,        // 1 ngày trước
        updatedAt: Date.now() - 86400000,
        status: 'missed',
        asset: 'Forex',
        symbol: 'EUR/USD',
        thesis: 'Double bottom on daily. RSI divergence.',
        setupTags: ['double-bottom', 'divergence'],
        entryPlan: 1.085,
        stopLoss: 1.08,
        target: 1.095,
        capital: 5000,
        isCorrectPlan: false,
        missedReason: 'Was away from desk. Saw the setup too late.',
        emotion: 'FOMO',
        reflection: 'Need to set alerts for key levels.',
        lessons: 'Always set price alerts when you identify a setup.',
    },
]
```

---

## Phase 2: Zustand Store

### Step 2.1: Tạo trading store
**File:** `src/stores/trading.ts` (tạo mới)

```ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TradingStore } from '@/models/trading'
import { MOCK_ENTRIES } from '@/lib/constants'

export const useTradingStore = create<TradingStore>()(
    persist(
        (set, get) => ({
            // State
            entries: MOCK_ENTRIES,

            // Actions
            addEntry: (entryData) => {
                const newEntry = {
                    ...entryData,
                    id: crypto.randomUUID(),
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                }
                set((state) => ({
                    entries: [newEntry, ...state.entries],
                }))
            },

            updateEntry: (id, data) => {
                set((state) => ({
                    entries: state.entries.map((entry) =>
                        entry.id === id
                            ? { ...entry, ...data, updatedAt: Date.now() }
                            : entry,
                    ),
                }))
            },

            deleteEntry: (id) => {
                set((state) => ({
                    entries: state.entries.filter((entry) => entry.id !== id),
                }))
            },

            getEntry: (id) => {
                return get().entries.find((entry) => entry.id === id)
            },
        }),
        {
            name: 'trading-memo-entries',  // key trong localStorage
        },
    ),
)
```

**Giải thích pattern:**
- `create` (không phải `createStore`) — dùng trực tiếp, không cần Provider/Context
- `persist` middleware — tự động save/load từ localStorage
- `MOCK_ENTRIES` làm initial state — lần đầu tiên sẽ có data mẫu, sau đó localStorage sẽ override
- `crypto.randomUUID()` — tạo id unique cho mỗi entry
- Entries sắp xếp mới nhất trước (prepend vào array)

**Cách dùng trong component:**
```tsx
// Đọc entries
const entries = useTradingStore((s) => s.entries)

// Thêm entry
const addEntry = useTradingStore((s) => s.addEntry)
addEntry({ status: 'idea', symbol: 'BTC', ... })

// Lấy 1 entry
const getEntry = useTradingStore((s) => s.getEntry)
const entry = getEntry('some-id')
```

---

## Phase 3: Layout & Routing

### Step 3.1: Tạo Layout component (sidebar)
**File:** `src/components/layout/Sidebar.tsx` (tạo mới)

Port từ firebase `Layout.tsx`, thay đổi:
- `activeTab` / `setActiveTab` → dùng `<Link>` của TanStack Router
- Active state detection bằng `useLocation()` hook hoặc `Link`'s `activeProps`

```tsx
import { Link, useLocation } from '@tanstack/react-router'
import { LayoutDashboard, BookOpen, PlusCircle, Settings, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarItemProps {
    icon: React.ReactNode
    label: string
    to: string
}

const SidebarItem = ({ icon, label, to }: SidebarItemProps) => {
    const location = useLocation()
    const isActive = location.pathname === to

    return (
        <Link
            to={to}
            className={cn(
                'flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-all duration-200',
                'hover:bg-zinc-800 text-zinc-400 hover:text-white',
                isActive && 'bg-zinc-800 text-white font-medium shadow-lg shadow-black/20',
            )}
        >
            {icon}
            <span className="text-sm">{label}</span>
        </Link>
    )
}

export function Sidebar() {
    return (
        <aside className="w-64 border-r border-zinc-900 flex flex-col p-4 bg-zinc-950/50 backdrop-blur-xl">
            <div className="flex items-center gap-2 px-2 mb-10">
                <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center font-bold text-black italic">
                    TM
                </div>
                <h1 className="text-xl font-bold tracking-tight italic">trading-memo</h1>
            </div>

            <nav className="flex-1 space-y-1">
                <SidebarItem icon={<PlusCircle size={20} />} label="Capture" to="/capture" />
                <SidebarItem icon={<BookOpen size={20} />} label="Journal" to="/" />
                <SidebarItem icon={<LayoutDashboard size={20} />} label="Stats" to="/stats" />
            </nav>

            <div className="pt-4 border-t border-zinc-900 space-y-1">
                {/* Placeholder cho tương lai */}
                <button className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all duration-200">
                    <Settings size={20} />
                    <span className="text-sm">Settings</span>
                </button>
            </div>
        </aside>
    )
}
```

### Step 3.2: Cập nhật Root Layout
**File:** `src/routes/__root.tsx`

```tsx
import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Sidebar } from '@/components/layout/Sidebar'

const RootLayout = () => (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-orange-500/30">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-zinc-950">
            <div className="max-w-5xl mx-auto p-8">
                <Outlet />
            </div>
        </main>
        <TanStackRouterDevtools />
    </div>
)

export const Route = createRootRoute({ component: RootLayout })
```

### Step 3.3: Route `/` — Journal (trang chủ)
**File:** `src/routes/index.tsx`

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { JournalScreen } from '@/components/trading/JournalScreen'

export const Route = createFileRoute('/')({
    component: JournalScreen,
})
```

### Step 3.4: Route `/capture` — Capture (tạo/sửa entry)
**File:** `src/routes/capture.tsx`

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { captureSearchSchema } from '@/lib/validations/trading'
import { CaptureScreen } from '@/components/trading/CaptureScreen'
import { useTradingStore } from '@/stores/trading'

export const Route = createFileRoute('/capture')({
    // Validate search params bằng Zod schema
    validateSearch: captureSearchSchema,
    component: CaptureRoute,
})

function CaptureRoute() {
    const { entryId } = Route.useSearch()
    const getEntry = useTradingStore((s) => s.getEntry)
    const initialEntry = entryId ? getEntry(entryId) : null

    return <CaptureScreen initialEntry={initialEntry ?? null} />
}
```

**Giải thích:**
- `validateSearch: captureSearchSchema` → TanStack Router tự parse `?entryId=xxx` và validate bằng Zod
- `Route.useSearch()` → type-safe access tới search params
- Khi edit: navigate tới `/capture?entryId=abc-123`
- Khi tạo mới: navigate tới `/capture` (không có entryId)

### Step 3.5: Route `/stats` — Stats
**File:** `src/routes/stats.tsx`

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { StatsScreen } from '@/components/trading/StatsScreen'

export const Route = createFileRoute('/stats')({
    component: StatsScreen,
})
```

---

## Phase 4: UI Components

### Step 4.1: CaptureScreen
**File:** `src/components/trading/CaptureScreen.tsx` (tạo mới)

Port từ firebase `CaptureScreen.tsx` (482 dòng). Thay đổi chính:

| Firebase version | Trading-memo version |
|---|---|
| `onSave` prop | `useTradingStore` → `addEntry` / `updateEntry` |
| `onCancel` prop | `useNavigate()` → navigate tới `/` |
| `import { cn } from '../lib/utils'` | `import { cn } from '@/lib/utils'` |
| `import { motion, AnimatePresence } from 'motion/react'` | Giữ nguyên (cùng package) |
| `import { TradingEntry, EntryStatus, Emotion } from '../types'` | `import type { ... } from '@/models/trading'` |
| Sau save thành công | `navigate({ to: '/' })` |

**Chi tiết code structure:**
```tsx
import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { motion, AnimatePresence } from 'motion/react'
import { /* tất cả icons giống firebase */ } from 'lucide-react'
import type { TradingEntry, EntryStatus, Emotion } from '@/models/trading'
import { EMOTIONS, ENTRY_STATUSES, ASSET_TYPES } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

interface CaptureScreenProps {
    initialEntry?: TradingEntry | null
}

export const CaptureScreen = ({ initialEntry }: CaptureScreenProps) => {
    const navigate = useNavigate()
    const addEntry = useTradingStore((s) => s.addEntry)
    const updateEntry = useTradingStore((s) => s.updateEntry)

    // ... state giống firebase (status, formData)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (initialEntry) {
            updateEntry(initialEntry.id, { ...formData, status })
        } else {
            addEntry({ ...formData, status } as Omit<TradingEntry, 'id' | 'createdAt' | 'updatedAt'>)
        }
        navigate({ to: '/' })
    }

    const handleCancel = () => navigate({ to: '/' })

    // ... còn lại giữ nguyên JSX từ firebase
    // Copy nguyên phần return(...) từ firebase, chỉ thay:
    //   onCancel → handleCancel
    //   onSave → handleSubmit
}
```

**Phần JSX giữ nguyên 100% + thêm 2 fields mới theo requirement:**
- Header với nút X (cancel), tiêu đề, status tabs
- Section 1: The Idea (asset, symbol, thesis)
  - **THÊM**: TradingView snapshot link input (text field với paste URL)
- Section 2: The Plan (capital, size, entry, stoploss, target)
- Section 3: Execution (actual entry/exit, PnL%, R-multiple)
- Section 4: Missed Reason
- Section 5: Reflection (emotion buttons, post-trade review)
  - **THÊM**: Emotion intensity slider (1-5) dưới emotion buttons
- Fixed bottom save button

**Logic auto-calculate giữ nguyên:**
- Khi status = 'closed' và có actualEntry + actualExit:
  - `pnlPercentage = ((exit - entry) / entry) * 100`
  - `pnl = capital * pnlPercentage / 100`
  - `rMultiple = (exit - entry) / |entry - stopLoss|`

**TradingView snapshot input (trong Section 1):**
```tsx
<div className="space-y-2">
  <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
    TradingView Snapshot <span className="text-zinc-600">(optional)</span>
  </label>
  <input
    name="tradingViewSnapshot"
    type="url"
    placeholder="https://www.tradingview.com/x/..."
    value={formData.tradingViewSnapshot || ''}
    onChange={handleInputChange}
    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
  />
</div>
```

**Emotion intensity slider (trong Section 5, dưới emotion buttons):**
```tsx
{formData.emotion && (
  <div className="space-y-2 pt-2">
    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
      Intensity: {formData.emotionIntensity || 3}/5
    </label>
    <input
      type="range"
      min={1}
      max={5}
      value={formData.emotionIntensity || 3}
      onChange={(e) => setFormData(prev => ({ ...prev, emotionIntensity: Number(e.target.value) as EmotionIntensity }))}
      className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
    />
    <div className="flex justify-between text-[10px] text-zinc-600">
      <span>Mild</span>
      <span>Moderate</span>
      <span>Intense</span>
    </div>
  </div>
)}
```

### Step 4.2: JournalScreen
**File:** `src/components/trading/JournalScreen.tsx` (tạo mới)

Port từ firebase `JournalScreen.tsx` (167 dòng). Thay đổi:

| Firebase version | Trading-memo version |
|---|---|
| `entries` prop | `useTradingStore((s) => s.entries)` |
| `onEdit(entry)` prop | `navigate({ to: '/capture', search: { entryId: entry.id } })` |
| `onNew()` prop | `navigate({ to: '/capture' })` |
| `import dayjs from 'dayjs'` | Giữ nguyên |

**Code structure:**
```tsx
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { Search, Plus, Tag, Clock } from 'lucide-react'
import type { EntryStatus } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

export const JournalScreen = () => {
    const entries = useTradingStore((s) => s.entries)
    const navigate = useNavigate()
    const [filter, setFilter] = useState<EntryStatus | 'all'>('all')
    const [search, setSearch] = useState('')

    const filteredEntries = entries.filter(entry => {
        const matchesStatus = filter === 'all' || entry.status === filter
        const matchesSearch = entry.symbol.toLowerCase().includes(search.toLowerCase()) ||
                              entry.asset.toLowerCase().includes(search.toLowerCase())
        return matchesStatus && matchesSearch
    })

    // ... JSX giữ nguyên từ firebase
    // Thay onClick={() => onEdit(entry)} → onClick={() => navigate({ to: '/capture', search: { entryId: entry.id } })}
    // Thay onClick={onNew} → onClick={() => navigate({ to: '/capture' })}
}
```

**JSX giữ nguyên:**
- Header: "Journal" title + "New Entry" button (orange)
- Search bar + filter tabs (all/idea/planned/active/closed/missed)
- Entry cards: symbol badge, asset tag, timestamp, PnL%, R-multiple, thesis, setup tags, hold time, emotion badge
- Empty state

### Step 4.3: StatsScreen
**File:** `src/components/trading/StatsScreen.tsx` (tạo mới)

Port từ firebase `StatsScreen.tsx` (166 dòng) + **thêm weekly/monthly filter theo requirement**.

| Firebase version | Trading-memo version |
|---|---|
| `entries` prop | `useTradingStore((s) => s.entries)` |
| All-time stats | **THÊM**: Weekly/Monthly/All-time filter |

**Code structure:**
```tsx
import { useState, useMemo } from 'react'
import dayjs from 'dayjs'
import weekOfYear from 'dayjs/plugin/weekOfYear'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'
import { TrendingUp, Target, Zap, Activity, BarChart3 } from 'lucide-react'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

// Extend dayjs with weekOfYear plugin
dayjs.extend(weekOfYear)

type StatsPeriod = 'week' | 'month' | 'all'

const StatCard = ({ label, value, subValue, icon, color }) => ( /* giống firebase */ )

export const StatsScreen = () => {
    const entries = useTradingStore((s) => s.entries)
    const [period, setPeriod] = useState<StatsPeriod>('all')

    // Filter entries theo period
    const filteredEntries = useMemo(() => {
        if (period === 'all') return entries

        const now = dayjs()
        return entries.filter(entry => {
            const entryDate = dayjs(entry.createdAt)
            if (period === 'week') {
                return entryDate.week() === now.week() && entryDate.year() === now.year()
            }
            if (period === 'month') {
                return entryDate.month() === now.month() && entryDate.year() === now.year()
            }
            return true
        })
    }, [entries, period])

    // Calculations trên filteredEntries (không phải toàn bộ entries):
    // - closedEntries, winCount, lossCount, winRate
    // - totalR, avgR
    // - expectancy = (winRate/100 * avgRWin) - ((1 - winRate/100) * avgRLoss)
    // - equityData (equity curve từ $10k)
    // - emotionData

    // JSX thêm period filter:
    // - Header: "Performance Stats" + period tabs (Week/Month/All)
    // - 3 StatCards: Win Rate, Total R, Expectancy
    // - 2 charts: Equity Curve (LineChart), Emotion Distribution (BarChart)
    // - Motivational quote
}
```

**UI cho period filter:**
```tsx
<div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
  {(['week', 'month', 'all'] as const).map((p) => (
    <button
      key={p}
      onClick={() => setPeriod(p)}
      className={cn(
        "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
        period === p ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"
      )}
    >
      {p}
    </button>
  ))}
</div>
```

**Lưu ý:** Cần cài thêm `dayjs/plugin/weekOfYear` để filter theo week đúng.

---

## Phase 5: Dọn dẹp validation cũ

### Step 5.1: Dọn `src/lib/validations/domain.ts`
Xóa toàn bộ boilerplate schemas (user, item, counter, auth, search, contact). Có 2 lựa chọn:
- **Option A:** Xóa file, chỉ dùng `trading.ts`
- **Option B:** Giữ file nhưng xóa hết nội dung, để comment "// Reserved for future domain schemas"

**Khuyến nghị:** Option A — xóa luôn. Nếu cần sau này thì tạo lại.

### Step 5.2: Cập nhật `src/lib/validations/index.ts`
```ts
export * from './common'
export * from './trading'
export * from './api'
export { z } from 'zod'
```
(Bỏ `export * from './domain'` nếu đã xóa file)

### Step 5.3: Xóa/cập nhật `src/models/types.ts`
Xóa file cũ (chứa Counter types). Thay thế bằng:
```ts
// Re-export all trading types
export * from './trading'
```
Hoặc xóa luôn nếu không có file nào import từ `@/models/types`.

---

## Phase 6: Verification

### Step 6.1: Build check
```bash
pnpm build
```
Fix tất cả TypeScript errors. Lưu ý:
- `routeTree.gen.ts` sẽ tự regenerate khi chạy `pnpm dev`
- Nếu có import errors từ files đã xóa → tìm và sửa

### Step 6.2: Dev server
```bash
pnpm dev
```
Kiểm tra:
- [ ] Trang `/` hiển thị Journal với 2 mock entries
- [ ] Click "New Entry" → navigate tới `/capture`
- [ ] Tạo entry mới: điền Idea → chuyển Planned → Active → Closed
- [ ] Auto-calculate PnL% và R-Multiple khi nhập actual entry/exit
- [ ] Save → quay về Journal, entry mới xuất hiện
- [ ] Click entry → navigate tới `/capture?entryId=xxx`, form có data
- [ ] Edit entry → save → quay về Journal, data đã cập nhật
- [ ] Trang `/stats` hiển thị Win Rate, Total R, Expectancy
- [ ] Charts render đúng (equity curve, emotion distribution)
- [ ] Refresh browser → data vẫn còn (localStorage persist)
- [ ] Search/filter trên Journal hoạt động
- [ ] Sidebar navigation highlight đúng active route
- [ ] Dark theme + orange accent hiển thị đúng

### Step 6.3: Lint & Format
```bash
pnpm lint
pnpm format
```

---

## Tóm tắt files cần tạo/sửa/xóa

### Tạo mới (7 files):
| File | Mô tả |
|---|---|
| `src/models/trading.ts` | Types + constants |
| `src/lib/validations/trading.ts` | Zod schemas |
| `src/lib/constants.ts` | Mock data |
| `src/stores/trading.ts` | Zustand store + localStorage persist |
| `src/components/layout/Sidebar.tsx` | Sidebar navigation |
| `src/components/trading/CaptureScreen.tsx` | Multi-step form |
| `src/components/trading/JournalScreen.tsx` | Entry list + filter |
| `src/components/trading/StatsScreen.tsx` | Charts + stats |

### Sửa (5 files):
| File | Thay đổi |
|---|---|
| `src/lib/utils.ts` | Fix cn() → clsx + ClassValue |
| `src/assets/css/index.css` | Xóa boilerplate styles |
| `index.html` | class="dark", title |
| `src/routes/__root.tsx` | Sidebar layout + Outlet |
| `src/routes/index.tsx` | Render JournalScreen |
| `src/Provider.tsx` | Xóa App.css import |
| `src/lib/validations/index.ts` | Thêm export trading |

### Tạo route mới (2 files):
| File | Route |
|---|---|
| `src/routes/capture.tsx` | `/capture` + search params |
| `src/routes/stats.tsx` | `/stats` |

### Xóa (12+ files):
| File/Folder |
|---|
| `src/assets/css/App.css` |
| `src/components/Counter/` |
| `src/components/Counter.tsx` |
| `src/components/Counter_Closure/` |
| `src/components/Example.tsx` |
| `src/components/NestedRerender/` |
| `src/components/Button.tsx` |
| `src/views/` (cả folder) |
| `src/stores/counter.ts` |
| `src/provider/counterProvider.tsx` |
| `src/models/types.ts` |
| `src/lib/validations/domain.ts` |
