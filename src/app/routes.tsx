import { Route, Routes } from 'react-router'
import { About } from '../features/about/About'
import { CaseList } from '../features/cases/CaseList'
import { CaseWorkbench } from '../features/cases/CaseWorkbench'
import { Findings } from '../features/findings/Findings'
import { NotFound } from '../features/NotFound'
import { Overview } from '../features/overview/Overview'
import { Readiness } from '../features/readiness/Readiness'
import { Report } from '../features/report/Report'
import { Value } from '../features/value/Value'

/** The seven spec §4.2 routes, a case index for the Cases tab (D-35), and the D-20 empty state. */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Overview />} />
      <Route path="/findings" element={<Findings />} />
      <Route path="/cases" element={<CaseList />} />
      <Route path="/cases/:id" element={<CaseWorkbench />} />
      <Route path="/readiness" element={<Readiness />} />
      <Route path="/value" element={<Value />} />
      <Route path="/report" element={<Report />} />
      <Route path="/about" element={<About />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
