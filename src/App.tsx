import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ComparePage } from '@/pages/ComparePage'
import { DailyLogPage } from '@/pages/DailyLogPage'
import { HuntsPage } from '@/pages/HuntsPage'
import { TierlistPage } from '@/pages/TierlistPage'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HuntsPage />} />
          <Route path="tierlist" element={<TierlistPage />} />
          <Route path="daily" element={<DailyLogPage />} />
          <Route path="compare" element={<ComparePage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
