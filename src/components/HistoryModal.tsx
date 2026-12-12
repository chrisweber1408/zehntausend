import { useState } from 'react'
import { fmt, tally, type GameRecord } from '../game'
import { Btn, Modal, cx } from './ui'

type Scope = 'today' | 'all'

const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString()

function formatWhen(ts: number) {
  const d = new Date(ts)
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  if (isToday(ts)) return `Heute, ${time}`
  return `${d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' })}, ${time}`
}

const MEDALS = ['🥇', '🥈', '🥉']

/** Kompakte Siegbilanz, z. B. für das Sieger-Modal. */
export function TallyLine({ records }: { records: GameRecord[] }) {
  const today = records.filter((r) => isToday(r.finishedAt))
  if (today.length < 2) return null
  return (
    <p className="text-center text-sm text-slate-400">
      Bilanz heute ({today.length} Spiele):{' '}
      {tally(today)
        .map((t) => `${t.name} ${t.wins}`)
        .join(' · ')}
    </p>
  )
}

export function HistoryModal({
  records,
  onClose,
  onClear,
}: {
  records: GameRecord[]
  onClose: () => void
  onClear: () => void
}) {
  const hasToday = records.some((r) => isToday(r.finishedAt))
  const [scope, setScope] = useState<Scope>(hasToday ? 'today' : 'all')
  const [confirmClear, setConfirmClear] = useState(false)

  const shown = (scope === 'today' ? records.filter((r) => isToday(r.finishedAt)) : records)
    .slice()
    .sort((a, b) => a.finishedAt - b.finishedAt)
  const stats = tally(shown)
  // Spielnummer bezieht sich auf die gezeigte Auswahl, neueste zuerst.
  const games = shown.map((r, i) => ({ r, no: i + 1 })).reverse()

  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center gap-3">
        <h2 className="text-2xl font-black">📜 Historie</h2>
        <div className="ml-auto grid grid-cols-2 gap-1 rounded-2xl bg-slate-800 p-1">
          {(
            [
              ['today', 'Heute'],
              ['all', 'Alle'],
            ] as const
          ).map(([s, label]) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={cx(
                'h-10 rounded-xl px-4 font-bold transition',
                scope === s ? 'bg-emerald-500 text-emerald-950' : 'text-slate-300 hover:bg-slate-700',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-center text-slate-400">
          {scope === 'today' ? 'Heute wurde noch kein Spiel beendet.' : 'Noch keine beendeten Spiele.'}
        </p>
      ) : (
        <>
          {/* Bilanz */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800">
            <table className="w-full text-left">
              <thead className="bg-slate-800/60 text-sm uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-2">Spieler</th>
                  <th className="px-4 py-2 text-right">Siege</th>
                  <th className="px-4 py-2 text-right">Spiele</th>
                  <th className="px-4 py-2 text-right">Ø Punkte</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((t) => (
                  <tr key={t.name} className="border-t border-slate-800 text-lg">
                    <td className="px-4 py-2 font-bold">
                      <span className="mr-2">{t.wins > 0 && t.wins === stats[0].wins ? '👑' : ''}</span>
                      {t.name}
                    </td>
                    <td className="px-4 py-2 text-right text-2xl font-black tabular-nums text-emerald-400">{t.wins}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-slate-300">{t.games}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-slate-300">
                      {fmt(Math.round(t.points / t.games / 10) * 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Spiele */}
          <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {games.map(({ r, no }) => {
              const ranked = [...r.players].sort((a, b) => b.score - a.score)
              const best = ranked[0].score
              return (
                <div key={r.id} className="rounded-2xl bg-slate-800/70 px-4 py-3">
                  <div className="mb-1.5 flex flex-wrap items-baseline gap-x-3 text-sm text-slate-400">
                    <span className="text-base font-bold text-slate-200">Spiel {no}</span>
                    <span>{formatWhen(r.finishedAt)}</span>
                    <span>
                      Ziel {fmt(r.target)} · {r.rounds} {r.rounds === 1 ? 'Runde' : 'Runden'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ranked.map((p, i) => (
                      <span
                        key={i}
                        className={cx(
                          'rounded-xl px-3 py-1 font-semibold tabular-nums',
                          p.score === best ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/60' : 'bg-slate-900 text-slate-300',
                        )}
                      >
                        {p.score === best ? '🏆' : MEDALS[i] ?? `${i + 1}.`} {p.name} {fmt(p.score)}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        {confirmClear ? (
          <Btn
            variant="danger"
            className="h-14"
            onClick={() => {
              onClear()
              setConfirmClear(false)
            }}
          >
            Wirklich alles löschen?
          </Btn>
        ) : (
          <Btn variant="ghost" className="h-14" disabled={records.length === 0} onClick={() => setConfirmClear(true)}>
            🗑 Historie löschen
          </Btn>
        )}
        <Btn variant="primary" className="h-14 text-lg" onClick={onClose}>
          Schließen
        </Btn>
      </div>
    </Modal>
  )
}
