import { QueryProvider } from '@/provider/queryProvider'
import './assets/css/App.css'
import mixpanel from 'mixpanel-browser'

if (import.meta.env.NODE_ENV === 'production') {
    mixpanel.init(import.meta.env.VITE_MIXPANEL_TOKEN, {
        track_pageview: true,
        persistence: 'localStorage',
        debug: false,
    })
}

function Provider({ children }: { children: React.ReactNode }) {
    return (
        <QueryProvider>
            {children}
        </QueryProvider>
    )
}

export default Provider
