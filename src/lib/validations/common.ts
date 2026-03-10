import { z } from 'zod'

/**
 * Common validation schemas used across the application
 */

// Basic email validation
export const emailSchema = z.string().email('Invalid email address')

// Password validation - at least 8 characters, 1 uppercase, 1 lowercase, 1 number
export const passwordSchema = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')

// URL validation
export const urlSchema = z.string().url('Invalid URL')

// UUID validation
export const uuidSchema = z.string().uuid('Invalid UUID')

// Date validation (ISO string)
export const dateSchema = z.string().datetime('Invalid date format')

// Positive number
export const positiveNumberSchema = z.number().positive('Must be a positive number')

// Non-negative number
export const nonNegativeNumberSchema = z.number().nonnegative('Must be a non-negative number')

// Pagination params
export const paginationSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
})

// Sort order
export const sortOrderSchema = z.enum(['asc', 'desc'], {
    errorMap: () => ({ message: 'Sort order must be either "asc" or "desc"' }),
})

// ID parameter validation
export const idParamSchema = z.coerce
    .number()
    .int()
    .positive('Invalid ID parameter')
