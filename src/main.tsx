import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from '@/app/app'
import { ThemeProvider } from '@/app/theme-provider'
import { AuthProvider } from '@/features/auth/hooks/auth-provider'
import { TooltipProvider } from '@/components/ui/tooltip'

// No automatic retries: API errors (validation, auth) surface immediately to
// the user; window focus refetch keeps the current user fresh.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: true,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <App />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
