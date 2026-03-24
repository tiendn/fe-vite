import { z } from 'zod'

/**
 * API response validation schemas
 * Use these to validate responses from external APIs
 */

// Generic API response wrapper
export const apiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
    z.object({
        data: dataSchema,
        success: z.boolean().default(true),
        message: z.string().optional(),
        errors: z.array(z.string()).optional(),
    })

// Pagination metadata
export const paginationMetaSchema = z.object({
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalPages: z.number().int().nonnegative(),
})

// Paginated API response
export const paginatedApiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
    z.object({
        data: z.array(dataSchema),
        meta: paginationMetaSchema,
        success: z.boolean().default(true),
        message: z.string().optional(),
    })

// API Error response
export const apiErrorResponseSchema = z.object({
    success: z.boolean().default(false),
    message: z.string(),
    errors: z.array(z.string()).optional(),
    statusCode: z.number().int().positive().optional(),
})

// Example: User API schemas
export const userApiResponseSchema = apiResponseSchema(
    z.object({
        id: z.number().int().positive(),
        name: z.string(),
        email: z.string().email(),
        createdAt: z.string().datetime(),
    }),
)

// Example: Users list API schema
export const usersListApiSchema = paginatedApiResponseSchema(
    z.object({
        id: z.number().int().positive(),
        name: z.string(),
        email: z.string().email(),
    }),
)

// Example: Example API data schema
export const exampleApiDataSchema = z.object({
    id: z.string().uuid(),
    value: z.string(),
    timestamp: z.string().datetime(),
    metadata: z.record(z.string(), z.unknown()).optional(),
})

export const exampleApiResponseSchema = apiResponseSchema(exampleApiDataSchema)

// Export types
export type ApiResponse = z.infer<ReturnType<typeof apiResponseSchema<z.ZodType<any>>>>
export type PaginatedApiResponse = z.infer<ReturnType<typeof paginatedApiResponseSchema<z.ZodType<any>>>>
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>
export type ExampleApiData = z.infer<typeof exampleApiDataSchema>
