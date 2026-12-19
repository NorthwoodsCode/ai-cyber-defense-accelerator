import { RotateCcw } from 'lucide-react'
import { adoptionSentence } from '../../app/adoption'
import { assistedText, rateText, swingLabel, swingText, volumeText } from '../../app/pilot'
import { formatHours, formatMoney, formatPercent } from '../../app/format'
import { useStore } from '../../app/useStore'
import { PILOT_NOTE, RESET_ASSUMPTIONS, SWING_NOTE } from '../../app/text'
import { SliderField } from '../../components/Field'
import { Page, Section } from '../../components/Page'
import { assumptionSwing, pilotThresholds } from '../../domain/pilot'
import {
  adoptionToCover, computeValue, HOURS_PER_YEAR, INPUT_RANGES, PRESET_LABELS, PRESETS, presetMatching, VALUE_CAPTION, type PresetId, type ValueInputs, type WorkRow,
} from '../../domain/value'

const PRESET_IDS: PresetId[] = ['conservative', 'base', 'optimistic']

/** Spec §11. Sliders with steppers, presets, break-even, negatives unclipped, the fixed caption. */
export function Value() {
  const { valueInputs, setValueInputs } = useStore()
  const result = computeValue(valueInputs)
  const threshold = adoptionSentence(adoptionToCover(valueInputs))
  const active = presetMatching(valueInputs)
  const pilot = pilotThresholds(valueInputs)
  const swings = assumptionSwing(valueInputs)
  const widest = swings[0]?.span ?? 0

  const update = (patch: Partial<ValueInputs>) => setValueInputs({ ...valueInputs, ...patch })
  const updateRow = (id: WorkRow['id'], patch: Partial<WorkRow>) =>
    update({ rows: valueInputs.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) })

  return (
    <Page
      title="Capacity model"
      lead="A model of staff time, not a savings claim. Move the assumptions and watch break-even move."
      actions={
        <div className="presets" role="group" aria-label="Presets">
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`button button--secondary${active === id ? ' button--on' : ''}`}
              aria-pressed={active === id}
              onClick={() => setValueInputs(PRESETS[id])}
              data-testid={`preset-${id}`}
            >
              {PRESET_LABELS[id]}
            </button>
          ))}
          <button type="button" className="button button--ghost" onClick={() => setValueInputs(PRESETS.base)} data-testid="reset-assumptions">
            <RotateCcw className="button__icon" aria-hidden="true" />
            {RESET_ASSUMPTIONS}
          </button>
        </div>
      }
      wide
    >
      <div className="grid grid--value">
        <div className="stack">
          {valueInputs.rows.map((row) => {
            const rowResult = result.rows.find((r) => r.id === row.id)
            return (
              <Section
                key={row.id}
                title={row.label}
                id={`row-${row.id}`}
                aside={
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) => updateRow(row.id, { enabled: e.target.checked })}
                      aria-label={`${row.label}: include in the model`}
                      data-testid={`enable-${row.id}`}
                    />
                    <span>{row.enabled ? 'Included' : 'Switched off'}</span>
                  </label>
                }
              >
                <p className="muted small">
                  {row.enabled ? (
                    <>
                      <strong data-testid={`hours-${row.id}`}>{formatHours(rowResult?.hours ?? 0)}</strong> a year
                      {(rowResult?.hours ?? 0) < 0 && ': the assisted process is slower than manual here'}
                    </>
                  ) : (
                    'Contributes zero while switched off.'
                  )}
                </p>
                <div className="grid grid--2">
                  <SliderField label="Events a month" value={row.volumePerMonth} {...INPUT_RANGES.volumePerMonth} disabled={!row.enabled} onChange={(v) => updateRow(row.id, { volumePerMonth: v })} />
                  <SliderField label="Adoption" value={row.adoption} {...INPUT_RANGES.adoption} format={(v) => formatPercent(v, 0)} boxScale={100} unit="%" disabled={!row.enabled} onChange={(v) => updateRow(row.id, { adoption: Number(v.toFixed(2)) })} />
                  <SliderField label="Manual minutes per event" value={row.manualMinutes} {...INPUT_RANGES.manualMinutes} unit="min" disabled={!row.enabled} onChange={(v) => updateRow(row.id, { manualMinutes: v })} />
                  <SliderField label="Assisted minutes per event" value={row.assistedMinutes} {...INPUT_RANGES.assistedMinutes} unit="min" disabled={!row.enabled} onChange={(v) => updateRow(row.id, { assistedMinutes: v })} />
                </div>
              </Section>
            )
          })}

          <Section title="Shared assumptions" id="shared" tourTarget="shared">
            <div className="grid grid--2">
              <SliderField label="Loaded rate" value={valueInputs.loadedRate} {...INPUT_RANGES.loadedRate} format={(v) => `${formatMoney(v)}/hour`} onChange={(v) => update({ loadedRate: v })} />
              <SliderField label="Tool cost a year" value={valueInputs.toolCost} {...INPUT_RANGES.toolCost} format={formatMoney} onChange={(v) => update({ toolCost: v })} />
              <SliderField label="Maintenance hours a year" value={valueInputs.maintenanceHours} {...INPUT_RANGES.maintenanceHours} unit="h" onChange={(v) => update({ maintenanceHours: v })} />
              <SliderField label="Setup cost, once" value={valueInputs.setupCost} {...INPUT_RANGES.setupCost} format={formatMoney} onChange={(v) => update({ setupCost: v })} />
            </div>
          </Section>

          <Section title="What a pilot has to show" id="pilot">
            {pilot.rows.length === 0 ? (
              <p className="muted" data-testid="pilot-rows">Switch on a work type to see what a pilot has to show for it.</p>
            ) : (
              <ul className="plain pilot" data-testid="pilot-rows">
                {pilot.rows.map((r) => {
                  const row = valueInputs.rows.find((x) => x.id === r.id)!
                  return (
                    <li key={r.id} data-testid={`pilot-${r.id}`}>
                      <strong>{r.label}:</strong> {assistedText(r.assisted, row.assistedMinutes)}; {volumeText(r.volume, row.volumePerMonth)}.
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="pilot__rate" data-testid="pilot-rate">
              {rateText(pilot.loadedRate, valueInputs.loadedRate)}
            </p>
            <p className="muted small">{PILOT_NOTE}</p>
          </Section>

          <Section title="Which assumption matters most" id="swing">
            <ol className="plain swing" data-testid="swing">
              {swings.map((sw) => (
                <li key={`${sw.rowId ?? 'shared'}:${sw.field}`} className="swing__item" data-field={sw.field} data-row={sw.rowId ?? undefined}>
                  <span className="swing__label">{swingLabel(sw)}</span>
                  <span className="swing__bar" role="img" aria-label={`${swingLabel(sw)}: the first year moves ${formatMoney(sw.span)} between the two ends`}>
                    <span className="swing__fill" style={{ width: `${widest > 0 ? (sw.span / widest) * 100 : 0}%` }} />
                  </span>
                  <span className="swing__text">{swingText(sw)}</span>
                </li>
              ))}
            </ol>
            <p className="muted small">{SWING_NOTE}</p>
          </Section>
        </div>

        <aside className="results" aria-labelledby="results-title">
          <h2 id="results-title" className="card__title">
            Result
          </h2>
          <p className="hero">
            <span className="hero__value" data-testid="hours">
              {formatHours(result.hours)}
            </span>
            <span className="hero__label">capacity a year</span>
          </p>
          <dl className="facts facts--tight">
            <div>
              <dt>Hours a week</dt>
              <dd data-testid="hours-week">{formatHours(result.hoursPerWeek)}</dd>
            </div>
            <div>
              <dt>Share of a {HOURS_PER_YEAR.toLocaleString('en-US')}-hour year</dt>
              <dd data-testid="share">{formatPercent(result.shareOfYear)}</dd>
            </div>
            <div>
              <dt>Value of that time</dt>
              <dd data-testid="value">{formatMoney(result.value)}</dd>
            </div>
            <div>
              <dt>Recurring cost</dt>
              <dd data-testid="recurring">{formatMoney(result.recurring)}</dd>
            </div>
            <div>
              <dt>Net a year</dt>
              <dd data-testid="net" className={result.net < 0 ? 'negative' : undefined}>
                {formatMoney(result.net)}
              </dd>
            </div>
            <div>
              <dt>First year, after setup</dt>
              <dd data-testid="first-year" className={result.firstYear < 0 ? 'negative' : undefined}>
                {formatMoney(result.firstYear)}
              </dd>
            </div>
            <div>
              <dt>Break-even</dt>
              <dd data-testid="break-even">
                {formatHours(result.breakEvenHours)} a year ({formatHours(result.breakEvenHoursPerWeek)} a week); {formatHours(result.firstYearBreakEvenHours)} in the first year
              </dd>
            </div>
          </dl>
          <p className="results__threshold" data-testid="adoption-to-cover">
            {threshold}
          </p>
          <p className="footnote" data-testid="caption">
            {VALUE_CAPTION}
          </p>
        </aside>
      </div>
    </Page>
  )
}
