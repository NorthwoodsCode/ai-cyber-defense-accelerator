/** Readiness content. Spec §10 and §17. Read-only data with a review date; the screens render it. */
import data from '../data/readiness.json'

export const SOURCE_IDS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'] as const
export type SourceRef = (typeof SOURCE_IDS)[number]

export type ExampleStatus = 'evidence-needed' | 'in-progress' | 'demonstrated-fictional'
export type ReadinessStatus = 'not-assessed' | ExampleStatus
export type CsfFunction = 'Govern' | 'Identify' | 'Protect' | 'Detect' | 'Respond' | 'Recover'

export interface CapabilityRoute {
  id: string
  title: string
  summary: string
  sourceIds: SourceRef[]
}

export interface ProviderRequirement {
  id: string
  summary: string
  sourceIds: SourceRef[]
  inForceFrom?: string
  /** Shown only behind the `Show fictional example` toggle. The real status is always `not-assessed`. */
  exampleStatus: ExampleStatus
}

export interface InternalControl {
  id: string
  control: string
  csf: CsfFunction[]
}

export interface Source {
  id: SourceRef
  title: string
  urls: string[]
}

export interface ReadinessData {
  reviewedOn: string
  defaultStatus: 'not-assessed'
  routes: CapabilityRoute[]
  requirements: ProviderRequirement[]
  controls: InternalControl[]
  sources: Source[]
  footer: string
}

export const READINESS = data as unknown as ReadinessData

export const READINESS_STATUS_LABELS: Record<ReadinessStatus, string> = {
  'not-assessed': 'Not assessed',
  'evidence-needed': 'Evidence needed',
  'in-progress': 'In progress',
  'demonstrated-fictional': 'Demonstrated (fictional)',
}

export function sourceById(id: string): Source | undefined {
  return READINESS.sources.find((s) => s.id === id)
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

/** The status a requirement shows: the fictional example behind the toggle, otherwise the default, `not-assessed` (D-31). */
export function requirementStatus(r: ProviderRequirement, example: boolean): ReadinessStatus {
  return example ? r.exampleStatus : READINESS.defaultStatus
}

/** Requirements whose shown status is not `not-assessed`. Zero without the example toggle, by construction. */
export function assessedCount(example: boolean): number {
  return READINESS.requirements.filter((r) => requirementStatus(r, example) !== 'not-assessed').length
}
