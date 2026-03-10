import { useQuery } from '@tanstack/react-query'
import { ofetch } from 'ofetch'

export const usePost = (id: number) => {
    return useQuery({
        queryKey: ['post-query', id],
        queryFn: async () => await ofetch('https://api.example.com/data' + 'example' + id),
        staleTime: Infinity,
        enabled: !!id,
    })
}

// Validation hooks
export * from './useValidation'
export * from './useFormValidation'
