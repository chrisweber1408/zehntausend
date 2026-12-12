import type { Dispatch } from 'react'
import { POINT_BUTTONS, bankBlockReason, fmt, wouldOvershoot, type Action, type GameState } from '../game'
import { ACCENTS, Btn, cx } from './ui'

interface Props {
  state: GameState
  dispatch: Dispatch<Action>
  onCustom: () => void
}

export function TurnPanel({ state, dispatch, onCustom }: Props) {
  const p = state.players[state.current]
  const accent = ACCENTS[state.current % ACCENTS.length]
  const blocked = bankBlockReason(state)
  const overshoot = wouldOvershoot(state)
  const after = p.score + state.turnPoints
  const canUndo = state.history.length > 0

  return (
    <div className="grid h-full min-h-0 gap-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-4 lg:grid-cols-[1fr_1.35fr_0.95fr]">
      {/* Zwischenstand */}
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl bg-slate-950/60 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
          <span className={cx('h-3 w-3 rounded-full', accent.dot)} />
          <span className="truncate">Auf der Hand · {p.name}</span>
        </div>
        <div
          key={state.turnPoints}
          className={cx(
            'animate-pop text-6xl font-black tabular-nums tracking-tight sm:text-7xl',
            state.turnPoints > 0 ? accent.text : 'text-slate-600',
          )}
        >
          {fmt(state.turnPoints)}
        </div>
        <div className="flex min-h-8 flex-wrap gap-1.5">
          {state.turnLog.slice(-10).map((v, i) => (
            <span key={i} className="rounded-lg bg-slate-800 px-2 py-0.5 text-sm font-semibold tabular-nums text-slate-300">
              +{fmt(v)}
            </span>
          ))}
          {state.turnLog.length === 0 && <span className="text-sm text-slate-500">Noch keine Punkte in diesem Zug</span>}
        </div>
        <div className="mt-auto space-y-1 text-base">
          <div className="text-slate-400">
            Konto danach: <span className="font-bold tabular-nums text-slate-100">{fmt(after)}</span>
          </div>
          {overshoot && <div className="font-semibold text-rose-400">⚠ Über {fmt(state.settings.target)} – Sichern verfällt!</div>}
          {!overshoot && blocked && state.turnPoints > 0 && <div className="font-semibold text-amber-300">🔒 {blocked}</div>}
        </div>
        <Btn variant="warn" className="h-14 w-full text-lg" disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })}>
          ↶ Rückgängig
        </Btn>
      </div>

      {/* Punkte-Buttons */}
      <div className="grid min-h-0 grid-cols-3 gap-3">
        {POINT_BUTTONS.map((v) => (
          <Btn
            key={v}
            variant="neutral"
            className="min-h-16 text-2xl tabular-nums sm:text-3xl"
            onClick={() => dispatch({ type: 'ADD', points: v })}
          >
            +{fmt(v)}
          </Btn>
        ))}
        <Btn variant="ghost" className="min-h-16 text-xl" onClick={onCustom}>
          ⌨ Eigene
        </Btn>
      </div>

      {/* Aktionen */}
      <div className="grid min-h-0 grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-[1.4fr_1fr]">
        <Btn
          variant={overshoot ? 'danger' : 'primary'}
          className="min-h-24 flex-col text-2xl shadow-lg shadow-emerald-500/10"
          disabled={!!blocked}
          onClick={() => dispatch({ type: 'BANK' })}
        >
          <span className="text-3xl">✓</span>
          {overshoot ? 'Sichern (verfällt)' : 'Punkte sichern'}
          {blocked && <span className="text-sm font-medium">{blocked}</span>}
        </Btn>
        <Btn variant="danger" className="min-h-24 flex-col text-2xl" onClick={() => dispatch({ type: 'BUST' })}>
          <span className="text-3xl">✗</span>
          Nullwurf
        </Btn>
      </div>
    </div>
  )
}
