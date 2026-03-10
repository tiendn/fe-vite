# Zod Validation

Centralized Zod schemas for type-safe validation across forms, API responses, and data models.

## Structure

```
src/lib/validations/
├── index.ts   # Exports all schemas and z
├── common.ts  # Reusable schemas (email, password, url, uuid, pagination, etc.)
├── domain.ts  # Domain schemas (User, Item, Auth, Counter, Search, Contact)
├── api.ts     # API response wrappers (paginated, error handling)
└── utils.ts   # Helper functions (formatZodError, validateData, parseSearchParams)
```

## Quick Examples

### 1. Form Validation

```tsx
import { useValidation } from '@/hooks/useValidation'
import { loginSchema } from '@/lib/validations'

const { formState, handleChange, handleSubmit } = useValidation(loginSchema, {
  email: '', password: ''
})

// In form:
<input value={formState.data.email} onChange={(e) => handleChange('email', e.target.value)} />
{formState.errors.email && <span>{formState.errors.email}</span>}
```

### 2. API Response Validation

```tsx
import { apiClient } from '@/lib/api-client'
import { userApiResponseSchema } from '@/lib/validations'

const user = await apiClient.get('/users/1', userApiResponseSchema)
// user is fully typed
```

### 3. Direct Schema Validation

```tsx
import { itemSchema } from '@/lib/validations'

const result = itemSchema.safeParse(data)
if (!result.success) {
  console.log(result.error.format())
}
// result.data is typed as Item
```

### 4. URL Params Validation

```tsx
import { parseSearchParams, searchQuerySchema } from '@/lib/validations'

const result = parseSearchParams(searchParams, searchQuerySchema)
if (result.success) {
  // result.data is typed as SearchQuery
}
```

## Available Schemas

**Common**: email, password, url, uuid, date, pagination, sortOrder, idParam

**Domain**: user/createUser/updateUser, item/createItem/updateItem, login, register, counterState, searchQuery, contactForm

**API**: apiResponse<T>, paginatedApiResponse<T>, apiErrorResponse

**Types**: All schemas export inferred TypeScript types (e.g., `User`, `Item`, `LoginInput`)
