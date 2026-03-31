import { QueryProvider } from '@/provider/queryProvider'

function Provider({ children }: { children: React.ReactNode }) {
    return <QueryProvider>{children}</QueryProvider>
}

export default Provider
