import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'

/**
 * Integration with react-hook-form for Zod validation
 *
 * Note: Requires @hookform/resolvers to be installed:
 * pnpm add @hookform/resolvers react-hook-form
 *
 * @example
 * ```tsx
 * const { register, handleSubmit, formState: { errors } } = useZodForm(loginSchema, {
 *   defaultValues: {
 *     email: '',
 *     password: '',
 *   }
 * })
 * ```
 */
export function useZodForm<T extends Record<string, any>>(
    schema: z.ZodSchema<T>,
    options?: {
        defaultValues?: T
        mode?: 'onSubmit' | 'onBlur' | 'onChange'
    }
) {
    return useForm<T>({
        resolver: zodResolver(schema),
        defaultValues: options?.defaultValues,
        mode: options?.mode || 'onSubmit',
    })
}
