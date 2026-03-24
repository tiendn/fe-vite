import { ofetch } from 'ofetch'
import type { z } from 'zod'
import { exampleApiDataSchema } from './validations'

/**
 * Type-safe API client with Zod validation
 *
 * This wrapper ensures all API responses match their expected schemas
 */
export class ApiClient {
    private baseURL: string

    constructor(baseURL: string = '/api') {
        this.baseURL = baseURL
    }

    /**
     * Make a GET request with schema validation
     */
    async get<T>(url: string, schema: z.ZodType<T>): Promise<T> {
        try {
            const response = await ofetch(`${this.baseURL}${url}`)
            return schema.parse(response)
        } catch (error) {
            this.handleError(error)
            throw error
        }
    }

    /**
     * Make a POST request with schema validation
     */
    async post<TInput extends Record<string, any>, TOutput>(
        url: string,
        data: TInput,
        responseSchema: z.ZodType<TOutput>,
    ): Promise<TOutput> {
        try {
            const response = await ofetch(`${this.baseURL}${url}`, {
                method: 'POST',
                body: data,
            })
            return responseSchema.parse(response)
        } catch (error) {
            this.handleError(error)
            throw error
        }
    }

    /**
     * Make a PUT request with schema validation
     */
    async put<TInput extends Record<string, any>, TOutput>(
        url: string,
        data: TInput,
        responseSchema: z.ZodType<TOutput>,
    ): Promise<TOutput> {
        try {
            const response = await ofetch(`${this.baseURL}${url}`, {
                method: 'PUT',
                body: data,
            })
            return responseSchema.parse(response)
        } catch (error) {
            this.handleError(error)
            throw error
        }
    }

    /**
     * Make a DELETE request with schema validation
     */
    async delete<T>(url: string, schema: z.ZodType<T>): Promise<T> {
        try {
            const response = await ofetch(`${this.baseURL}${url}`, {
                method: 'DELETE',
            })
            return schema.parse(response)
        } catch (error) {
            this.handleError(error)
            throw error
        }
    }

    /**
     * Handle errors consistently
     */
    private handleError(error: unknown): never {
        if (error instanceof Error) {
            throw new Error(`API Error: ${error.message}`)
        }
        throw new Error('Unknown API error occurred')
    }
}

// Create a default API client instance
export const apiClient = new ApiClient()

// Example usage with the existing exampleApiCall
export const exampleApiCall = async () => {
    try {
        const response = await ofetch('https://api.example.com/data')
        // Validate the response against our schema
        const validated = exampleApiDataSchema.safeParse(response)

        if (!validated.success) {
            console.error('API response validation failed:', validated.error.format())
            throw new Error('Invalid API response format')
        }

        return validated.data
    } catch (error) {
        console.error('Failed to fetch data:', error)
        throw error
    }
}
