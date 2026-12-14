/** Seed scenario and lookups. Spec §8. Data lives in src/data/scenario.json; tests/seed.test.ts pins its content. */
import scenario from '../data/scenario.json'
import type { AppState, Asset, Finding, Persona, PersonaId, RemediationCase, SourceId } from './types'

interface ScenarioData {
  seedClock: string
  personas: Persona[]
  assets: Asset[]
  findings: Finding[]
}

const data = scenario as unknown as ScenarioData

export const PERSONAS: readonly Persona[] = data.personas

export const SOURCE_LABELS: Record<SourceId, string> = {
  'sim-ai-review': 'AI code review (simulated)',
  'sim-scanner': 'Vulnerability scanner (simulated)',
}

/** A fresh, unshared copy of the seed state. */
export function createSeed(): AppState {
  return {
    clock: data.seedClock,
    assets: structuredClone(data.assets),
    findings: structuredClone(data.findings),
    cases: [],
    duplicateDecisions: [],
    events: [],
  }
}

export function personaById(id: string): Persona | undefined {
  return PERSONAS.find((p) => p.id === id)
}

export function personaName(id: PersonaId): string {
  return personaById(id)?.name ?? id
}

export function findingById(state: Pick<AppState, 'findings'>, id: string): Finding | undefined {
  return state.findings.find((f) => f.id === id)
}

export function assetById(state: Pick<AppState, 'assets'>, id: string): Asset | undefined {
  return state.assets.find((a) => a.id === id)
}

export function caseById(state: Pick<AppState, 'cases'>, id: string): RemediationCase | undefined {
  return state.cases.find((c) => c.id === id)
}
