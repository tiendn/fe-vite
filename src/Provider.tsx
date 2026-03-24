import { QueryProvider } from '@/provider/queryProvider'
import './assets/css/App.css'

function Provider({ children }: { children: React.ReactNode }) {
    return <QueryProvider>{children}</QueryProvider>
}

export default Provider
