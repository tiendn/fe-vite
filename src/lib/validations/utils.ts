import { type ZodSchema, type ZodTypeDef, type z } from 'zod'

/**
 * Utility functions for working with Zod schemas
 */

/**
 * Format Zod errors into a simple object with field paths as keys
 */
export function formatZodError<T>(error: z.ZodError<T>): Record<string, string> {
    const formatted: Record<string, string> = {}

    error.errors.forEach((err) => {
        const path = err.path.join('.') || 'form'
        formatted[path] = err.message
    })

    return formatted
}

/**
 * Validate data against a schema and return formatted errors or the validated data
 */
export function validateData<T, O = T>(
    schema: ZodSchema<T, ZodTypeDef, O>,
    data: O
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
    const result = schema.safeParse(data)

    if (result.success) {
        return { success: true, data: result.data }
    }

    return { success: false, errors: formatZodError(result.error) }
}

/**
 * Create a typed form state hook for use with React Hook Form or similar
 */
export type FormState<T> = {
    data: T
    errors: Record<string, string>
    isSubmitting: boolean
}

/**
 * Parse and validate URL search params against a schema
 */
export function parseSearchParams<T>(
    searchParams: URLSearchParams | Record<string, string | string[] | undefined>,
    schema: ZodSchema<T>
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
    const params: Record<string, string | string[]> = {}

    if (searchParams instanceof URLSearchParams) {
        searchParams.forEach((value, key) => {
            const existing = params[key]
            if (existing) {
                params[key] = Array.isArray(existing) ? [...existing, value] : [existing, value]
            } else {
                params[key] = value
            }
        })
    } else {
        Object.entries(searchParams).forEach(([key, value]) => {
            if (value !== undefined) {
                params[key] = value
            }
        })
    }

    return validateData(schema, params)
}

/**
 * Type guard to check if validation result is successful
 */
export function isValidationSuccess<T>(
    result: { success: boolean; data?: T; errors?: Record<string, string> }
): result is { success: true; data: T } {
    return result.success === true
}

/**
 * Type guard to check if validation result failed
 */
export function isValidationError<T>(
    result: { success: boolean; data?: T; errors?: Record<string, string> }
): result is { success: false; errors: Record<string, string> } {
    return result.success === false
}
