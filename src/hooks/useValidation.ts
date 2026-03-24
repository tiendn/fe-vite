import { useState, useCallback } from 'react'
import type { z } from 'zod'
import { formatZodError, type FormState } from '@/lib/validations/utils'

/**
 * React hook for form validation using Zod schemas
 *
 * @example
 * ```tsx
 * const { formState, validate, handleChange, reset } = useValidation(loginSchema, {
 *   email: '',
 *   password: '',
 * })
 *
 * <input
 *   name="email"
 *   value={formState.data.email}
 *   onChange={handleChange}
 * />
 * {formState.errors.email && <span className="error">{formState.errors.email}</span>}
 * ```
 */
export function useValidation<T extends Record<string, any>>(
    schema: z.ZodSchema<T>,
    initialData: T
) {
    const [formState, setFormState] = useState<FormState<T>>({
        data: initialData,
        errors: {},
        isSubmitting: false,
    })

    const validate = useCallback((): boolean => {
        const result = schema.safeParse(formState.data)

        if (!result.success) {
            setFormState((prev) => ({
                ...prev,
                errors: formatZodError(result.error),
            }))
            return false
        }

        setFormState((prev) => ({
            ...prev,
            errors: {},
        }))
        return true
    }, [schema, formState.data])

    const handleChange = useCallback(
        (field: keyof T, value: any) => {
            setFormState((prev) => ({
                ...prev,
                data: {
                    ...prev.data,
                    [field]: value,
                },
                // Clear error for this field
                errors: Object.fromEntries(
                    Object.entries(prev.errors).filter(([key]) => key !== field)
                ),
            }))
        },
        []
    )

    const handleSubmit = useCallback(
        async (onSubmit: (data: T) => Promise<void> | void) => {
            if (!validate()) {
                return false
            }

            setFormState((prev) => ({ ...prev, isSubmitting: true }))

            try {
                await onSubmit(formState.data)
                return true
            } catch (error) {
                console.error('Form submission error:', error)
                return false
            } finally {
                setFormState((prev) => ({ ...prev, isSubmitting: false }))
            }
        },
        [validate, formState.data]
    )

    const reset = useCallback((newData?: T) => {
        setFormState({
            data: newData || initialData,
            errors: {},
            isSubmitting: false,
        })
    }, [initialData])

    const setError = useCallback((field: keyof T, message: string) => {
        setFormState((prev) => ({
            ...prev,
            errors: {
                ...prev.errors,
                [field as string]: message,
            },
        }))
    }, [])

    return {
        formState,
        validate,
        handleChange,
        handleSubmit,
        reset,
        setError,
    }
}

/**
 * Simplified hook for validating a single value
 */
export function useFieldValidation<T>(schema: z.ZodType<T>) {
    const [error, setError] = useState<string | null>(null)
    const [touched, setTouched] = useState(false)

    const validate = useCallback(
        (value: unknown): value is T => {
            const result = schema.safeParse(value)

            if (!result.success) {
                setError(result.error.issues[0]?.message || 'Invalid value')
                return false
            }

            setError(null)
            return true
        },
        [schema]
    )

    const onBlur = useCallback(() => {
        setTouched(true)
    }, [])

    return {
        error,
        touched,
        validate,
        onBlur,
        setError,
    }
}
