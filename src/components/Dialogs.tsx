import { useState } from 'react'
import { fmt, ranking, type GameCore, type GameRecord } from '../game'
import { TallyLine } from './HistoryModal'
import { ACCENTS, Btn, Modal, cx } from './ui'

export function KeypadModal({ onSubmit, onClose }: { onSubmit: (n: number) => void; onClose: () => void }) {
  const [value, setValue] = useState('')
  const press = (d: string) => setValue((v) => (v + d).replace(/^0+/, '').slice(0, 5))
  const n = Number(value) || 0
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '00']

  return (
    <Modal onClose={onClose}>
      <h2 className="mb-3 text-xl font-bold">Eigene Punktzahl</h2>
      <div className="mb-4 flex h-20 items-center justify-end rounded-2xl bg-slate-950 px-5 text-5xl font-black tabular-nums">
        {n > 0 ? `+${fmt(n)}` : <span className="text-slate-600">0</span>}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {keys.map((k) => (
          <Btn
            key={k}
            variant={k === 'C' ? 'ghost' : 'neutral'}
            className="h-16 text-2xl"
            onClick={() => (k === 'C' ? setValue('') : press(k))}
          >
            {k}
          </Btn>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Btn variant="ghost" className="h-16 text-lg" onClick={onClose}>
          Abbrechen
        </Btn>
        <Btn
          variant="primary"
          className="h-16 text-lg"
          disabled={n <= 0}
          onClick={() => {
            onSubmit(n)
            onClose()
          }}
        >
          Hinzufügen
        </Btn>
      </div>
    </Modal>
  )
}

export function ConfirmNewGame({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <h2 className="text-2xl font-bold">Neues Spiel starten?</h2>
      <p className="mt-2 text-slate-400">Der aktuelle Spielstand geht verloren. Namen und Regeln bleiben erhalten.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Btn variant="ghost" className="h-16 text-lg" onClick={onClose}>
          Weiterspielen
        </Btn>
        <Btn variant="danger" className="h-16 text-lg" onClick={onConfirm}>
          Zum Setup
        </Btn>
      </div>
    </Modal>
  )
}

const MEDALS = ['🥇', '🥈', '🥉', '4.']

interface WinnerProps {
  state: GameCore
  canUndo: boolean
  onRematch: () => void
  onNewGame: () => void
  onUndo: () => void
  onShowHistory: () => void
  records: GameRecord[]
}

export function WinnerModal({ state, canUndo, onRematch, onNewGame, onUndo, onShowHistory, records }: WinnerProps) {
  const ranked = ranking(state.players)
  const winners = ranked.filter((r) => r.place === 1)
  const title =
    winners.length > 1 ? `Unentschieden: ${winners.map((w) => w.name).join(' & ')}` : `${winners[0].name} gewinnt!`

  return (
    <Modal>
      <div className="text-center">
        <div className="text-6xl">🏆</div>
        <h2 className="mt-2 text-3xl font-black">{title}</h2>
        <p className="text-slate-400">Ziel: {fmt(state.settings.target)} Punkte</p>
      </div>
      <ol className="mt-6 space-y-2">
        {ranked.map((r) => (
          <li
            key={r.index}
            className={cx(
              'flex items-center gap-3 rounded-2xl px-4 py-3',
              r.place === 1 ? 'bg-emerald-500/15 ring-2 ring-emerald-400' : 'bg-slate-800',
            )}
          >
            <span className="w-9 text-center text-2xl">{MEDALS[r.place - 1]}</span>
            <span className={cx('h-3 w-3 rounded-full', ACCENTS[r.index].dot)} />
            <span className="flex-1 truncate text-lg font-bold">{r.name}</span>
            <span className="text-2xl font-black tabular-nums">{fmt(r.score)}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <TallyLine records={records} />
      </div>
      <div className="mt-4 grid gap-3">
        <Btn variant="primary" className="h-16 text-xl" onClick={onRematch}>
          🔁 Revanche mit gleichen Spielern
        </Btn>
        <div className="grid grid-cols-3 gap-3">
          <Btn variant="ghost" className="h-14" onClick={onUndo} disabled={!canUndo}>
            ↶ Rückgängig
          </Btn>
          <Btn variant="ghost" className="h-14" onClick={onShowHistory}>
            📜 Historie
          </Btn>
          <Btn variant="ghost" className="h-14" onClick={onNewGame}>
            Neues Spiel
          </Btn>
        </div>
      </div>
    </Modal>
  )
}
