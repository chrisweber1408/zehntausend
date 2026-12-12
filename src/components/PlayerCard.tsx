import { fmt, type GameCore } from '../game'
import { ACCENTS, cx } from './ui'

export function PlayerCard({ state, index }: { state: GameCore; index: number }) {
  const p = state.players[index]
  const { target, thresholdMode } = state.settings
  // Bei "In jedem Zug" gibt es keinen Einstiegsstatus pro Spieler – die Regel steht in der Kopfzeile.
  const entryThreshold = thresholdMode === 'entry' ? state.settings.entryThreshold : 0
  const active = state.phase === 'playing' && state.current === index
  const accent = ACCENTS[index % ACCENTS.length]
  const pending = active ? state.turnPoints : 0
  const pct = Math.min(100, (p.score / target) * 100)
  const pendingPct = Math.min(100 - pct, (pending / target) * 100)
  const leader = Math.max(...state.players.map((x) => x.score))
  const isLeader = p.score > 0 && p.score === leader

  const fr = state.finalRound
  const frStatus = !fr
    ? null
    : fr.triggeredBy === index
      ? 'Hat das Ziel erreicht'
      : fr.remaining.includes(index)
        ? 'Letzter Zug offen'
        : 'Letzter Zug gespielt'

  return (
    <div
      className={cx(
        'relative flex min-w-0 flex-col gap-2 rounded-3xl border p-4 transition-all',
        active
          ? cx('border-transparent bg-slate-800 ring-4 shadow-xl', accent.ring, accent.glow)
          : 'border-slate-800 bg-slate-900 opacity-80',
      )}
    >
      <div className="flex items-center gap-2">
        <span className={cx('h-3.5 w-3.5 shrink-0 rounded-full', accent.dot)} />
        <span className="truncate text-lg font-bold">{p.name}</span>
        {isLeader && <span title="Führt">👑</span>}
        {active && (
          <span className={cx('ml-auto shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black uppercase text-slate-950', accent.bar)}>
            am Zug
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-black tabular-nums tracking-tight">{fmt(p.score)}</span>
        {pending > 0 && <span className={cx('text-lg font-bold tabular-nums', accent.text)}>+{fmt(pending)}</span>}
      </div>

      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-700/60">
        <div className="flex h-full">
          <div className={cx('h-full transition-all duration-300', accent.bar)} style={{ width: `${pct}%` }} />
          <div className={cx('h-full transition-all duration-300', accent.ghost)} style={{ width: `${pendingPct}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {entryThreshold > 0 &&
          (p.opened ? (
            <span className="font-semibold text-emerald-400">✓ Eingestiegen</span>
          ) : (
            <span className="font-semibold text-amber-300">🔒 Einstieg ab {fmt(entryThreshold)}</span>
          ))}
        <span className="text-slate-400">
          {p.score >= target ? 'Ziel erreicht' : `noch ${fmt(target - p.score)}`}
        </span>
      </div>

      {frStatus && <div className="text-xs font-bold uppercase tracking-wide text-orange-300">{frStatus}</div>}
    </div>
  )
}
