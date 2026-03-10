import { z } from 'zod'

/**
 * Domain-specific validation schemas for your application
 * Customize these based on your business requirements
 */

// User-related schemas
export const userSchema = z.object({
    id: z.number().int().positive(),
    name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
    email: z.string().email('Invalid email address'),
    username: z
        .string()
        .min(3, 'Username must be at least 3 characters')
        .max(30, 'Username must be less than 30 characters')
        .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
    avatar: z.string().url().optional(),
    bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
    createdAt: z.string().datetime().optional(),
    updatedAt: z.string().datetime().optional(),
})

export const createUserSchema = userSchema.partial({
    id: true,
    createdAt: true,
    updatedAt: true,
})

export const updateUserSchema = userSchema.partial().required({ id: true })

// Item-related schemas (for your ItemList component)
export const itemMetaSchema = z.object({
    city: z.string().min(1, 'City is required'),
    followers: z.array(z.number().int().positive()),
})

export const itemSchema = z.object({
    id: z.number().int().positive(),
    name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
    meta: itemMetaSchema.optional(),
})

export const createItemSchema = itemSchema.partial({ id: true })

export const updateItemSchema = itemSchema.partial().required({ id: true })

// Counter-related schemas
export const counterStateSchema = z.object({
    count: z.number().int().min(0, 'Count must be non-negative'),
})

export const counterActionSchema = z.object({
    type: z.enum(['increment', 'decrement', 'set']),
    payload: z.number().optional(),
})

// Auth-related schemas
export const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerSchema = z
    .object({
        name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
        email: z.string().email('Invalid email address'),
        password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
            .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
            .regex(/[0-9]/, 'Password must contain at least one number'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    })

// Search/Filter schemas
export const searchQuerySchema = z.object({
    q: z.string().min(1, 'Search query is required').max(100),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
})

// Form submission schemas
export const contactFormSchema = z.object({
    name: z.string().min(1, 'Name is required').max(100),
    email: z.string().email('Invalid email address'),
    subject: z.string().min(1, 'Subject is required').max(200),
    message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
})

// Export types inferred from schemas
export type User = z.infer<typeof userSchema>
export type CreateUser = z.infer<typeof createUserSchema>
export type UpdateUser = z.infer<typeof updateUserSchema>
export type Item = z.infer<typeof itemSchema>
export type CreateItem = z.infer<typeof createItemSchema>
export type UpdateItem = z.infer<typeof updateItemSchema>
export type CounterState = z.infer<typeof counterStateSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type SearchQuery = z.infer<typeof searchQuerySchema>
export type ContactFormData = z.infer<typeof contactFormSchema>
