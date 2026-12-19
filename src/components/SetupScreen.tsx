import type { Dispatch, ReactNode } from 'react'
import {
  ENTRY_OPTIONS,
  MAX_PLAYERS,
  TARGET_PRESETS,
  defaultName,
  fmt,
  type Action,
  type GameState,
} from '../game'
import { ACCENTS, Btn, cx } from './ui'
import { FullscreenButton } from './FullscreenButton'

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-slate-100">{title}</h2>
        {hint && <p className="text-sm text-slate-400">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Segment<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: T[]
  value: T
  onChange: (v: T) => void
  label: (v: T) => string
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          onClick={() => onChange(o)}
          className={cx(
            'h-14 rounded-2xl border text-lg font-bold transition active:scale-[0.97]',
            o === value
              ? 'border-emerald-400 bg-emerald-500 text-emerald-950'
              : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700',
          )}
        >
          {label(o)}
        </button>
      ))}
    </div>
  )
}

export function SetupScreen({
  state,
  dispatch,
  onShowHistory,
}: {
  state: GameState
  dispatch: Dispatch<Action>
  onShowHistory: () => void
}) {
  const { settings, playerCount, playerNames } = state
  const set = (s: Partial<typeof settings>) => dispatch({ type: 'SET_SETTINGS', settings: s })
  const targetInvalid = !settings.target || settings.target < 100

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div
        className="mx-auto max-w-3xl space-y-8 px-5 pb-8 sm:px-8"
        style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}
      >
        <header className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-500 text-4xl shadow-lg shadow-emerald-500/30">
            🎲
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight">10.000</h1>
            <p className="text-slate-400">Zehntausend · Punkte-Tracker für den Spieltisch</p>
          </div>
          <div className="ml-auto flex gap-2">
            <FullscreenButton className="h-12 px-3" />
            <Btn variant="ghost" className="h-12 px-4" onClick={onShowHistory}>
              📜 Historie{state.results.length > 0 ? ` (${state.results.length})` : ''}
            </Btn>
          </div>
        </header>

        <Section title="Anzahl Spieler">
          <Segment
            options={Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1)}
            value={playerCount}
            onChange={(count) => dispatch({ type: 'SET_PLAYER_COUNT', count })}
            label={(n) => String(n)}
          />
        </Section>

        <Section title="Namen" hint="Reihenfolge = Zugreihenfolge">
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: playerCount }, (_, i) => (
              <label
                key={i}
                className="flex h-16 items-center gap-3 rounded-2xl border border-slate-700 bg-slate-800 px-4 focus-within:border-emerald-400"
              >
                <span className={cx('h-4 w-4 shrink-0 rounded-full', ACCENTS[i].dot)} />
                <input
                  value={playerNames[i]}
                  onChange={(e) => dispatch({ type: 'SET_PLAYER_NAME', index: i, name: e.target.value })}
                  onFocus={(e) => e.target.select()}
                  placeholder={defaultName(i)}
                  maxLength={20}
                  enterKeyHint="next"
                  className="h-full min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none placeholder:text-slate-500"
                />
              </label>
            ))}
          </div>
        </Section>

        <Section title="Zielpunktzahl">
          <Segment options={TARGET_PRESETS} value={settings.target} onChange={(target) => set({ target })} label={fmt} />
          <label className="flex h-14 items-center gap-3 rounded-2xl border border-slate-700 bg-slate-800 px-4 focus-within:border-emerald-400">
            <span className="text-slate-400">Eigener Wert:</span>
            <input
              type="number"
              inputMode="numeric"
              min={100}
              step={50}
              value={settings.target}
              onChange={(e) => set({ target: Number(e.target.value) || 0 })}
              className="h-full min-w-0 flex-1 bg-transparent text-xl font-bold tabular-nums outline-none"
            />
          </label>
        </Section>

        <Section
          title="Mindestpunkte pro Zug"
          hint="Wer beim Sichern darunter liegt, kann nicht sichern – der Zug zählt als Nullwurf."
        >
          <Segment
            options={ENTRY_OPTIONS}
            value={settings.entryThreshold}
            onChange={(entryThreshold) => set({ entryThreshold })}
            label={(v) => (v === 0 ? 'Aus' : fmt(v))}
          />
          {settings.entryThreshold > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['everyTurn', 'In jedem Zug', `Jeder Zug muss mindestens ${fmt(settings.entryThreshold)} bringen.`],
                  ['entry', 'Nur zum Einstieg', `Nur der erste gesicherte Zug braucht ${fmt(settings.entryThreshold)}, danach zählt alles.`],
                ] as const
              ).map(([mode, title, desc]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => set({ thresholdMode: mode })}
                  className={cx(
                    'rounded-2xl border p-4 text-left transition active:scale-[0.98]',
                    settings.thresholdMode === mode
                      ? 'border-emerald-400 bg-emerald-500/15 ring-2 ring-emerald-400'
                      : 'border-slate-700 bg-slate-800 hover:bg-slate-700',
                  )}
                >
                  <div className="text-lg font-bold">{title}</div>
                  <div className="text-sm text-slate-400">{desc}</div>
                </button>
              ))}
            </div>
          )}
        </Section>

        <Section title={`Spielende bei ${fmt(settings.target || 0)}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['instant', 'Sofortiger Sieg', 'Wer das Ziel zuerst erreicht, gewinnt sofort.'],
                ['finalRound', 'Schlussrunde', 'Die Runde wird zu Ende gespielt – wer danach noch dran ist, hat einen letzten Zug. Höchste Punktzahl gewinnt.'],
              ] as const
            ).map(([mode, title, desc]) => (
              <button
                key={mode}
                type="button"
                onClick={() => set({ endMode: mode })}
                className={cx(
                  'rounded-2xl border p-4 text-left transition active:scale-[0.98]',
                  settings.endMode === mode
                    ? 'border-emerald-400 bg-emerald-500/15 ring-2 ring-emerald-400'
                    : 'border-slate-700 bg-slate-800 hover:bg-slate-700',
                )}
              >
                <div className="text-lg font-bold">{title}</div>
                <div className="text-sm text-slate-400">{desc}</div>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Zusatzregel">
          <button
            type="button"
            onClick={() => set({ exactTarget: !settings.exactTarget })}
            className="flex w-full items-center gap-4 rounded-2xl border border-slate-700 bg-slate-800 p-4 text-left hover:bg-slate-700"
            role="switch"
            aria-checked={settings.exactTarget}
          >
            <span
              className={cx(
                'relative h-9 w-16 shrink-0 rounded-full transition',
                settings.exactTarget ? 'bg-emerald-500' : 'bg-slate-600',
              )}
            >
              <span
                className={cx(
                  'absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all',
                  settings.exactTarget ? 'left-8' : 'left-1',
                )}
              />
            </span>
            <span>
              <span className="block text-lg font-bold">Exakt {fmt(settings.target || 0)} treffen</span>
              <span className="block text-sm text-slate-400">
                Wer darüber kommt, hat überworfen – der Zug verfällt wie ein Nullwurf.
              </span>
            </span>
          </button>
        </Section>
      </div>
      </div>

      {/* Fester Fuß: Start-Button bleibt immer sichtbar und liegt über Home-Balken/Browserleiste. */}
      <footer
        className="shrink-0 border-t border-slate-800 bg-slate-950/95 px-5 pt-4 sm:px-8"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto max-w-3xl">
          {targetInvalid && (
            <p className="mb-2 text-center font-semibold text-amber-300">Zielpunktzahl muss mindestens 100 sein.</p>
          )}
          <Btn
            variant="primary"
            className="h-20 w-full text-2xl shadow-lg shadow-emerald-500/20"
            onClick={() => dispatch({ type: 'START' })}
            disabled={targetInvalid}
          >
            Spiel starten ▶
          </Btn>
        </div>
      </footer>
    </div>
  )
}
