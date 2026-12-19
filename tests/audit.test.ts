import { describe, expect, it } from 'vitest'
import { auditHeadline, duplicateDecisionText, duplicateHeadline, notTriggeredText } from '../src/app/audit'
import { duplicateRows, policyAudit, RULES, rulesNotTriggered } from '../src/domain/audit'
import { whatWouldChange } from '../src/domain/priority'
import { assetById, createSeed, findingById } from '../src/domain/seed'
import { stateAfterStep } from '../src/domain/tour'
import { cmd, ok } from './helpers'

describe('policy audit (D-55): which rule decided each actionable finding', () => {
  it('pins the seed: six rows in id order with rule, priority and the provisional flag', () => {
    const rows = policyAudit(createSeed())
    expect(rows.map((r) => [r.finding.id, r.decision.ruleId, r.decision.priority, r.decision.provisional, r.caseId])).toEqual([
      ['F01', 'R2', 'P1', false, null],
      ['F02', 'R2', 'P1', false, null],
      ['F03', 'R3', 'P2', false, null],
      ['F04', 'R4', 'P3', false, null],
      ['F05', 'R5', 'P4', false, null],
      ['F06', 'R6', 'P2', true, null],
    ])
    expect(rows[5]!.decision.missingContext).toEqual(['severity', 'exploitation', 'exposure'])
    expect(rows.map((r) => r.asset.id)).toEqual(['A1', 'A1', 'A2', 'A3', 'A4', 'A5'])
  })

  it('carries the same sentence on what would change the decision as the case screen', () => {
    const s = createSeed()
    for (const r of policyAudit(s)) {
      expect(r.whatWouldChange).toBe(whatWouldChange(findingById(s, r.finding.id)!, assetById(s, r.asset.id)!, r.decision))
    }
    expect(policyAudit(s)[0]!.whatWouldChange).toBe('A lower source severity, or an asset that is internal and not high-criticality, would make this P2.')
    expect(policyAudit(s)[5]!.whatWouldChange).toBe('Supplying the missing severity, exploitation, exposure would make this decision final and could move it either way.')
  })

  it('drops a merged finding and names the case once one exists, with the case snapshot as the decision', () => {
    const s = stateAfterStep(8)
    const rows = policyAudit(s)
    expect(rows.map((r) => r.finding.id)).toEqual(['F01', 'F03', 'F04', 'F05', 'F06'])
    expect(rows[0]!.caseId).toBe('C-001')
    expect(rows[0]!.decision).toEqual(s.cases[0]!.decision)
  })

  it('names the rules no actionable finding triggered, with the rule table in spec order', () => {
    expect(RULES.map((r) => [r.id, r.priority])).toEqual([
      ['R1', 'P1'],
      ['R2', 'P1'],
      ['R3', 'P2'],
      ['R4', 'P3'],
      ['R5', 'P4'],
      ['R6', 'P2'],
    ])
    expect(RULES.map((r) => r.condition)).toEqual([
      'exploitation confirmed on an elevated asset',
      'critical severity on an elevated asset',
      'exploitation confirmed, or critical severity, or high severity on an elevated asset',
      'high or medium severity',
      'low severity',
      'severity unknown',
    ])
    expect(rulesNotTriggered(createSeed())).toEqual(['R1'])
    expect(rulesNotTriggered(stateAfterStep(8))).toEqual(['R1'])
    const s = createSeed()
    const fewer = { ...s, findings: s.findings.filter((f) => !['F03', 'F05'].includes(f.id)) }
    expect(rulesNotTriggered(fewer)).toEqual(['R1', 'R3', 'R5'])
  })
})

describe('duplicate rows (D-55): how six observations become five actionable findings', () => {
  it('shows the one undecided pair on the seed with its match key', () => {
    expect(duplicateRows(createSeed())).toEqual([
      { keepId: 'F01', mergedId: 'F02', key: 'A1|authz-server-side|quote-api', decision: 'undecided', decidedBy: null, decidedAt: null, seq: null },
    ])
  })

  it('records the confirmation from the scripted run: who, when, which event', () => {
    expect(duplicateRows(stateAfterStep(2))).toEqual([
      { keepId: 'F01', mergedId: 'F02', key: 'A1|authz-server-side|quote-api', decision: 'confirmed', decidedBy: 'avery', decidedAt: '2027-01-11T09:10:00Z', seq: 1 },
    ])
    expect(policyAudit(stateAfterStep(2))).toHaveLength(5)
  })

  it('records a rejection and keeps both findings actionable', () => {
    const s = ok(createSeed(), cmd('REJECT_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(duplicateRows(s)).toEqual([
      { keepId: 'F01', mergedId: 'F02', key: 'A1|authz-server-side|quote-api', decision: 'rejected', decidedBy: 'avery', decidedAt: '2027-01-11T09:30:00Z', seq: 1 },
    ])
    expect(policyAudit(s)).toHaveLength(6)
  })

  it('is empty when no two sources report the same asset, rule and component', () => {
    const s = createSeed()
    const apart = { ...s, findings: s.findings.map((f) => (f.id === 'F02' ? { ...f, componentKey: 'quote-export' } : f)) }
    expect(duplicateRows(apart)).toEqual([])
    expect(policyAudit(apart)).toHaveLength(6)
  })
})

describe('audit wording (D-55)', () => {
  it('headlines the policy audit and the rules not triggered', () => {
    const seed = createSeed()
    expect(auditHeadline(policyAudit(seed), rulesNotTriggered(seed))).toBe('6 actionable findings decided by 5 of 6 rules; R1 not triggered in this scenario.')
    expect(auditHeadline(policyAudit(stateAfterStep(2)), rulesNotTriggered(stateAfterStep(2)))).toBe('5 actionable findings decided by 5 of 6 rules; R1 not triggered in this scenario.')
    expect(auditHeadline([], ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'])).toBe('0 actionable findings decided by 0 of 6 rules; R1, R2, R3, R4, R5 and R6 not triggered in this scenario.')
    expect(auditHeadline(policyAudit(seed), [])).toBe('6 actionable findings decided by 6 of 6 rules; every rule triggered.')
    expect(notTriggeredText(['R1'])).toBe('Not triggered in this scenario: R1 (exploitation confirmed on an elevated asset, P1).')
    expect(notTriggeredText(['R1', 'R5'])).toBe('Not triggered in this scenario: R1 (exploitation confirmed on an elevated asset, P1) and R5 (low severity, P4).')
    expect(notTriggeredText([])).toBe('Every rule decided at least one finding in this scenario.')
  })

  it('headlines and words the duplicate rows by decision', () => {
    const undecided = duplicateRows(createSeed())
    const confirmed = duplicateRows(stateAfterStep(2))
    const rejected = duplicateRows(ok(createSeed(), cmd('REJECT_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' })))
    expect(duplicateHeadline(6, 6, undecided)).toBe('6 observations, 6 actionable findings: 1 pair awaiting a decision.')
    expect(duplicateHeadline(6, 5, confirmed)).toBe('6 observations, 5 actionable findings: 1 pair confirmed.')
    expect(duplicateHeadline(6, 6, rejected)).toBe('6 observations, 6 actionable findings: 1 pair rejected.')
    expect(duplicateHeadline(6, 6, [])).toBe('6 observations, 6 actionable findings: no pair suggested.')
    expect(duplicateHeadline(6, 5, [...confirmed, ...undecided, ...rejected])).toBe('6 observations, 5 actionable findings: 1 pair confirmed, 1 pair rejected, 1 pair awaiting a decision.')
    expect(duplicateDecisionText(undecided[0]!)).toBe("Awaiting the coordinator's decision.")
    expect(duplicateDecisionText(confirmed[0]!)).toBe('Confirmed by Avery (Coordinator) at Day 1 · 09:10, log entry 1. F02 is merged into F01; both records stay visible.')
    expect(duplicateDecisionText(rejected[0]!)).toBe('Rejected by Avery (Coordinator) at Day 1 · 09:30, log entry 1. Both stay actionable.')
    expect(duplicateDecisionText({ ...confirmed[0]!, decidedBy: null, decidedAt: null, seq: null })).toBe('Confirmed by an unknown actor. F02 is merged into F01; both records stay visible.')
  })
})
