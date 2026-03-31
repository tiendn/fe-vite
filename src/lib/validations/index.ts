/**
 * Central export for all validation schemas
 *
 * Usage examples:
 *
 * import { loginSchema, itemSchema } from '@/lib/validations'
 *
 * // Validate form data
 * const result = loginSchema.safeParse(formData)
 * if (!result.success) {
 *   console.log(result.error.flatten())
 * }
 *
 * // Validate API response
 * const apiResponse = await fetch('/api/users')
 * const data = await apiResponse.json()
 * const validated = usersListApiSchema.parse(data)
 *
 * // Infer TypeScript types from schemas
 * type Item = z.infer<typeof itemSchema>
 */

export * from './common'
export * from './domain'
export * from './api'
export * from './trading'

// Re-export z for convenience
export { z } from 'zod'
