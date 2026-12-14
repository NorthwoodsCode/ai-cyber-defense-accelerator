import { HashRouter, Route, Routes } from 'react-router'
import { Placeholder } from './Placeholder'

/** Route table. Milestone M2 replaces the placeholder with the seven spec routes. */
export function AppRoutes() {
  return (
    <HashRouter>
      <Routes>
        <Route path="*" element={<Placeholder />} />
      </Routes>
    </HashRouter>
  )
}
