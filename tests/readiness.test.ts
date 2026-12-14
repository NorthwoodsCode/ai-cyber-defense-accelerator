import { describe, expect, it } from 'vitest'
import { assessedCount, READINESS, READINESS_STATUS_LABELS, requirementStatus, SOURCE_IDS, wordCount } from '../src/domain/readiness'

const SPEC_URLS = [
  'https://www.anthropic.com/claude/mythos',
  'https://support.claude.com/en/articles/14604842-cyber-verification-program',
  'https://www.anthropic.com/news/cyber-verification-program',
  'https://support.claude.com/en/articles/17202708-cyber-verification-program-security-requirements',
  'https://support.claude.com/en/articles/14661296-use-claude-security',
  'https://www.nist.gov/cyberframework/faqs',
  'https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site',
  'https://vite.dev/guide/static-deploy.html',
]

describe('readiness content (spec §10, §17, D-25)', () => {
  it('records the review date and the fixed source list', () => {
    expect(READINESS.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(READINESS.reviewedOn).toBe('2026-12-14')
    expect(READINESS.sources.map((s) => s.id)).toEqual(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'])
    expect(SOURCE_IDS).toEqual(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'])
    const urls = READINESS.sources.flatMap((s) => s.urls)
    expect(urls).toEqual(SPEC_URLS)
    for (const s of READINESS.sources) expect(s.title.length).toBeGreaterThan(5)
  })

  it('has nine provider requirements, each ≤ 25 words with a source ID', () => {
    expect(READINESS.requirements.map((r) => r.id)).toEqual(
      ['CVP-01', 'CVP-02', 'CVP-03', 'CVP-04', 'CVP-05', 'CVP-06', 'CVP-07', 'CVP-08', 'CVP-09'],
    )
    for (const r of READINESS.requirements) {
      expect(wordCount(r.summary)).toBeLessThanOrEqual(25)
      expect(r.summary.length).toBeGreaterThan(15)
      expect(r.sourceIds.length).toBeGreaterThan(0)
      for (const id of r.sourceIds) expect(SOURCE_IDS).toContain(id)
      expect(['evidence-needed', 'in-progress', 'demonstrated-fictional']).toContain(r.exampleStatus)
    }
    expect(READINESS.requirements.find((r) => r.id === 'CVP-02')!.sourceIds).toEqual(['S3'])
    expect(READINESS.requirements.find((r) => r.id === 'CVP-08')!.sourceIds).toEqual(['S2'])
    // The fictional example mixes all three labeled statuses and never shows an approval.
    const statuses = new Set(READINESS.requirements.map((r) => r.exampleStatus))
    expect(statuses.size).toBe(3)
  })

  it('carries the §10 requirement text, reworded for CVP-01 and CVP-08 after the 2026-12-14 re-read (D-31)', () => {
    expect(READINESS.requirements.map((r) => [r.id, r.summary, r.sourceIds, r.inForceFrom ?? null])).toEqual([
      ['CVP-01', 'Applicant verified and approved through the Verification Portal for described defensive security work; matching a tier does not guarantee approval.', ['S2'], null],
      ['CVP-02', 'Phishing-resistant sign-in (security key, passkey or smartcard); email magic links off. In force from 2026-12-15.', ['S3'], '2026-12-15'],
      ['CVP-03', "Short-lived workload credentials from the platform's identity service; no static or long-lived API keys. In force from 2026-12-15.", ['S3'], '2026-12-15'],
      ['CVP-04', 'Each approved user signs in as themselves; no shared seats or sessions; usage attributable.', ['S3'], null],
      ['CVP-05', 'Named security contact who receives and acts on alerts.', ['S3'], null],
      ['CVP-06', 'Incident reporting clocks: 24 h security incidents, 72 h suspected misuse, 48 h to investigate flagged abuse, 7 days to answer inquiries.', ['S3'], null],
      ['CVP-07', 'Notify the provider within 30 days of material change; supply compliance evidence on request.', ['S3'], null],
      ['CVP-08', 'Data retention required for everyone enrolled in the program.', ['S2'], null],
      ['CVP-09', 'Internal use only unless each external product is separately approved.', ['S2'], null],
    ])
    expect(READINESS.routes.map((r) => [r.title, r.summary])).toEqual([
      ['Claude Security', 'In beta on Enterprise plans; its scans run on a Mythos model.'],
      ['Direct model access', 'Through the Cyber Verification Program. Three tiers; Defense Access is the tier for organizations defending their own systems. Application required, approval not guaranteed.'],
    ])
    expect(READINESS.controls.map((c) => [c.id, c.control, c.csf])).toEqual([
      ['INT-01', 'Approved data scope and prohibited-data rules', ['Govern']],
      ['INT-02', 'Named pilot owner, approved users, budget ceiling, success criteria', ['Govern']],
      ['INT-03', 'Inventory of existing tools before building anything new', ['Identify']],
      ['INT-04', 'Least privilege; read-only integration by default', ['Protect']],
      ['INT-05', 'Human validation of AI findings; independent verification of fixes', ['Detect', 'Respond']],
      ['INT-06', 'Escalation, rollback and emergency suspension procedure', ['Respond', 'Recover']],
    ])
    expect(READINESS_STATUS_LABELS).toEqual({
      'not-assessed': 'Not assessed',
      'evidence-needed': 'Evidence needed',
      'in-progress': 'In progress',
      'demonstrated-fictional': 'Demonstrated (fictional)',
    })
  })

  it('has six internal controls tagged to NIST CSF 2.0 functions', () => {
    expect(READINESS.controls.map((c) => c.id)).toEqual(['INT-01', 'INT-02', 'INT-03', 'INT-04', 'INT-05', 'INT-06'])
    const functions = ['Govern', 'Identify', 'Protect', 'Detect', 'Respond', 'Recover']
    for (const c of READINESS.controls) {
      expect(c.csf.length).toBeGreaterThan(0)
      for (const tag of c.csf) expect(functions).toContain(tag)
      expect(c.control.length).toBeGreaterThan(10)
    }
    expect(READINESS.controls.find((c) => c.id === 'INT-05')!.csf).toEqual(['Detect', 'Respond'])
    expect(READINESS.controls.find((c) => c.id === 'INT-06')!.csf).toEqual(['Respond', 'Recover'])
  })

  it('describes two routes to capability with sources, and carries the fixed footer', () => {
    expect(READINESS.routes).toHaveLength(2)
    expect(READINESS.routes.map((r) => r.sourceIds)).toEqual([['S1', 'S4'], ['S2']])
    for (const r of READINESS.routes) expect(wordCount(r.summary)).toBeLessThanOrEqual(40)
    expect(READINESS.footer).toBe('Requirements change. Re-read the sources before acting on this list.')
    expect(READINESS.defaultStatus).toBe('not-assessed')
  })

  it('counts words the way the 25-word rule means', () => {
    expect(wordCount('one two  three')).toBe(3)
    expect(wordCount('  ')).toBe(0)
    expect(wordCount('24 h security incidents; 7 days to answer')).toBe(8)
  })

  it('shows every requirement as not assessed unless the fictional example is on, and counts accordingly', () => {
    for (const r of READINESS.requirements) {
      expect(requirementStatus(r, false)).toBe('not-assessed')
      expect(requirementStatus(r, true)).toBe(r.exampleStatus)
    }
    expect(assessedCount(false)).toBe(0)
    expect(assessedCount(true)).toBe(READINESS.requirements.length)
  })
})
