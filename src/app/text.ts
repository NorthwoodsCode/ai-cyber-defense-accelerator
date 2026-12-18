/** UI strings shared by screens and browser tests. Numbers never live here (CLAUDE.md); words do. */

export const GUIDED_HINT = 'Guided demo is driving. Exit tour to explore.'
export const ROLE_CAPTION = 'Role simulation, not access control'
export const TIMELINE_NOTE = 'Browser-side event log for this session. Not a tamper-proof audit trail.'
export const LEDGER_NOTE = 'Who decided what, read from the browser-side event log of this simulated session. Not a tamper-proof audit trail.'
export const REPORT_LEDGER_NOTE =
  'From the browser-side event log of this simulated session, not a tamper-proof audit trail. A guard that rejects a command appends no event, so blocked actions are not listed.'
export const START_GUIDED = 'Start guided demo'
export const RESET_DEMO = 'Reset demo'
export const EXIT_TOUR = 'Exit tour'
export const RETURN_TO_STEP = 'Return to step'
export const ADVANCE_DAY = '+1 day'
export const SHOW_EXAMPLE = 'Show fictional example'
export const RESET_ASSUMPTIONS = 'Reset assumptions'
export const BACK = 'Back'
export const NEXT = 'Next'
export const FINISH = 'Finish'
export const EXPLORE_FREELY = 'Explore freely'
export const RESTART = 'Restart'
export const VIEW_SOURCE = 'View source'
export const FINALE_TITLE = 'That is the whole story'
export const FINALE_TEXT =
  'Six findings from two tools became one owned, approved and verified fix, with every hand-off recorded. Explore the same scenario freely, run it again, or read how it is built.'
export const ROLE_LABELS: Record<string, string> = { coordinator: 'Coordinator', engineer: 'Engineer', reviewer: 'Reviewer' }
export const DARK_THEME = 'Dark theme'
