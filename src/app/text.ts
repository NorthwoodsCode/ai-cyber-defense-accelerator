/** UI strings shared by screens and browser tests. Numbers never live here (CLAUDE.md); words do. */

export const GUIDED_HINT = 'Guided demo is driving. Exit tour to explore.'
export const ROLE_CAPTION = 'Role simulation, not access control'
export const TIMELINE_NOTE = 'Browser-side event log for this session. Not a tamper-proof audit trail.'
export const LEDGER_NOTE = 'Who decided what, read from the browser-side event log of this simulated session. Not a tamper-proof audit trail.'
export const PILOT_NOTE =
  'Each figure is solved from the same formulas with every other assumption held as set: from there, if the others hold, the first year, setup included, is zero or better. Illustrative; a pilot would measure these.'
export const SWING_NOTE =
  'Each assumption moved a quarter down and a quarter up from its current value, within its slider range, the others held as set; the first year, setup included, at each end. Not a forecast.'
export const REPLAY_NOTE =
  'Every frame is replay(seed, events) over the first N events, through the same apply as the live screens. Browser-side event log of a simulated session, not a tamper-proof audit trail.'
export const AUDIT_NOTE =
  'Which rule decided each invented finding, read from the same policy code as the case screens. Policy v2 is a fixed rule table: not CVSS, not SSVC, not a model, and a few invented findings measure nothing about it.'
export const DUPLICATE_NOTE =
  'Matched on asset, rule and component across different simulated tools; titles and severity are never compared. Decisions are read from the browser-side event log of this simulated session, not a tamper-proof audit trail.'
export const MOTION_NOTE =
  "Fictional items in scenario time: who the next move waits on, read from each item's status and its last log entry. The columns are the three simulated personas, not a staffing figure; no rate, average or target is implied."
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
