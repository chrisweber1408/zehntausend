import { useEffect, useReducer, useState } from 'react'
import { fmt, loadState, reducer, roundNumber, saveState } from './game'
import { SetupScreen } from './components/SetupScreen'
import { PlayerCard } from './components/PlayerCard'
import { TurnPanel } from './components/TurnPanel'
import { ConfirmNewGame, KeypadModal, WinnerModal } from './components/Dialogs'
import { HistoryModal } from './components/HistoryModal'
import { FullscreenButton } from './components/FullscreenButton'
import { Btn, cx } from './components/ui'

const NOTICE_STYLES = {
  bank: 'bg-emerald-500 text-emerald-950',
  bust: 'bg-rose-600 text-white',
  overshoot: 'bg-rose-600 text-white',
  finalRound: 'bg-orange-400 text-orange-950',
  info: 'bg-slate-200 text-slate-900',
} as const

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [keypadOpen, setKeypadOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    if (!state.notice) return
    const t = setTimeout(() => dispatch({ type: 'DISMISS_NOTICE' }), state.notice.kind === 'finalRound' ? 4500 : 2200)
    return () => clearTimeout(t)
  }, [state.notice])

  const historyModal = historyOpen && (
    <HistoryModal
      records={state.results}
      onClose={() => setHistoryOpen(false)}
      onClear={() => dispatch({ type: 'CLEAR_RESULTS' })}
    />
  )

  if (state.phase === 'setup') {
    return (
      <>
        <SetupScreen state={state} dispatch={dispatch} onShowHistory={() => setHistoryOpen(true)} />
        {historyModal}
      </>
    )
  }

  const { settings, finalRound } = state
  const cols = state.players.length

  return (
    <div className="flex h-full flex-col gap-3 p-3 sm:p-4" style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}>
      {/* Kopfzeile */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎲</span>
          <span className="text-2xl font-black tracking-tight">10.000</span>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold text-slate-300">
          <span className="rounded-full bg-slate-800 px-3 py-1">Runde {roundNumber(state)}</span>
          <span className="rounded-full bg-slate-800 px-3 py-1">
            Ziel {settings.exactTarget ? 'exakt ' : ''}
            {fmt(settings.target)}
          </span>
          {settings.entryThreshold > 0 && (
            <span className="rounded-full bg-slate-800 px-3 py-1">
              {settings.thresholdMode === 'everyTurn'
                ? `Min. ${fmt(settings.entryThreshold)} pro Zug`
                : `Einstieg ${fmt(settings.entryThreshold)}`}
            </span>
          )}
          <span className="rounded-full bg-slate-800 px-3 py-1">
            {settings.endMode === 'instant' ? 'Sofortsieg' : 'Mit Schlussrunde'}
          </span>
        </div>
        <div className="ml-auto flex gap-2">
          <FullscreenButton className="h-11 px-3 text-sm" />
          <Btn variant="ghost" className="h-11 px-4 text-sm" onClick={() => setHistoryOpen(true)}>
            📜 Historie{state.results.length > 0 ? ` (${state.results.length})` : ''}
          </Btn>
          <Btn variant="ghost" className="h-11 px-4 text-sm" onClick={() => setConfirmOpen(true)}>
            Neues Spiel
          </Btn>
        </div>
      </header>

      {finalRound && state.phase === 'playing' && (
        <div className="rounded-2xl bg-orange-400/15 px-4 py-2 text-center font-bold text-orange-300 ring-1 ring-orange-400/50">
          🔔 Schlussrunde! {state.players[finalRound.triggeredBy].name} hat {fmt(settings.target)} erreicht – noch{' '}
          {finalRound.remaining.length} {finalRound.remaining.length === 1 ? 'Zug' : 'Züge'}
        </div>
      )}

      {/* Spielerkarten */}
      <section
        className={cx('grid gap-3', cols === 4 ? 'grid-cols-2 lg:grid-cols-4' : cols === 3 ? 'grid-cols-3' : cols === 2 ? 'grid-cols-2' : 'grid-cols-1')}
      >
        {state.players.map((_, i) => (
          <PlayerCard key={i} state={state} index={i} />
        ))}
      </section>

      {/* Bedienfeld */}
      <main className="relative min-h-0 flex-1">
        {state.notice && (
          <div
            key={state.notice.text}
            className={cx(
              'animate-toast pointer-events-none absolute left-1/2 top-2 z-10 max-w-[90%] -translate-x-1/2 rounded-full px-5 py-2 text-center text-base font-bold shadow-xl',
              NOTICE_STYLES[state.notice.kind],
            )}
          >
            {state.notice.text}
          </div>
        )}
        <TurnPanel state={state} dispatch={dispatch} onCustom={() => setKeypadOpen(true)} />
      </main>

      {keypadOpen && (
        <KeypadModal onSubmit={(points) => dispatch({ type: 'ADD', points })} onClose={() => setKeypadOpen(false)} />
      )}
      {confirmOpen && (
        <ConfirmNewGame
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false)
            dispatch({ type: 'NEW_GAME' })
          }}
        />
      )}
      {state.phase === 'finished' && (
        <WinnerModal
          state={state}
          canUndo={state.history.length > 0}
          onRematch={() => dispatch({ type: 'REMATCH' })}
          onNewGame={() => dispatch({ type: 'NEW_GAME' })}
          onUndo={() => dispatch({ type: 'UNDO' })}
          onShowHistory={() => setHistoryOpen(true)}
          records={state.results}
        />
      )}
      {historyModal}
    </div>
  )
}
