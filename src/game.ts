// Spiellogik für "10.000" (Zehntausend / Farkle) – reiner Reducer, keine UI.

export type EntryThreshold = 0 | 350 | 500 | 1000
export type EndMode = 'instant' | 'finalRound'
/** 'entry' = nur zum Kontoeröffnen, 'everyTurn' = in jedem Zug Mindestpunkte nötig. */
export type ThresholdMode = 'entry' | 'everyTurn'

export interface Settings {
  target: number
  entryThreshold: EntryThreshold
  thresholdMode: ThresholdMode
  endMode: EndMode
  exactTarget: boolean
}

export interface Player {
  name: string
  score: number
  /** Konto eröffnet (Einstiegshürde geknackt). */
  opened: boolean
  turns: number
}

export interface FinalRound {
  /** Spieler, der das Ziel zuerst erreicht hat. */
  triggeredBy: number
  /** Spieler (Indizes, in Zugreihenfolge), die noch ihren letzten Zug haben. */
  remaining: number[]
}

export type NoticeKind = 'bank' | 'bust' | 'overshoot' | 'finalRound' | 'info'
export interface Notice {
  kind: NoticeKind
  text: string
}

export type Phase = 'setup' | 'playing' | 'finished'

export interface GameCore {
  version: 1
  phase: Phase
  settings: Settings
  playerCount: number
  playerNames: string[]
  players: Player[]
  current: number
  startPlayer: number
  turnPoints: number
  turnLog: number[]
  finalRound: FinalRound | null
  notice: Notice | null
}

/** Ergebnis eines beendeten Spiels für die Historie. */
export interface GameRecord {
  id: string
  finishedAt: number
  target: number
  rounds: number
  players: { name: string; score: number }[]
}

export interface GameState extends GameCore {
  /** Undo-Stapel des laufenden Spiels. */
  history: GameCore[]
  /** Beendete Spiele (bleibt über Revanche/Neues Spiel hinweg erhalten). */
  results: GameRecord[]
}

export type Action =
  | { type: 'SET_PLAYER_COUNT'; count: number }
  | { type: 'SET_PLAYER_NAME'; index: number; name: string }
  | { type: 'SET_SETTINGS'; settings: Partial<Settings> }
  | { type: 'START' }
  | { type: 'ADD'; points: number }
  | { type: 'BANK' }
  | { type: 'BUST' }
  | { type: 'UNDO' }
  | { type: 'REMATCH' }
  | { type: 'NEW_GAME' }
  | { type: 'DISMISS_NOTICE' }
  | { type: 'CLEAR_RESULTS' }

export const MAX_PLAYERS = 4
export const POINT_BUTTONS = [50, 100, 200, 300, 400, 500, 600, 1000]
export const ENTRY_OPTIONS: EntryThreshold[] = [0, 350, 500, 1000]
export const TARGET_PRESETS = [5000, 10000, 15000, 20000]
export const STORAGE_KEY = 'zehntausend-state-v1'
const HISTORY_LIMIT = 200

export const defaultName = (i: number) => `Spieler ${i + 1}`

export const fmt = (n: number) => n.toLocaleString('de-DE')

export function createInitialState(): GameState {
  return {
    version: 1,
    phase: 'setup',
    settings: { target: 10000, entryThreshold: 0, thresholdMode: 'everyTurn', endMode: 'finalRound', exactTarget: false },
    playerCount: 2,
    playerNames: Array.from({ length: MAX_PLAYERS }, (_, i) => defaultName(i)),
    players: [],
    current: 0,
    startPlayer: 0,
    turnPoints: 0,
    turnLog: [],
    finalRound: null,
    notice: null,
    history: [],
    results: [],
  }
}

// ---------- Abgeleitete Werte ----------

/** Darf der aktive Spieler seine Zugpunkte sichern? */
export function bankBlockReason(s: GameCore): string | null {
  if (s.phase !== 'playing') return 'Spiel nicht aktiv'
  if (s.turnPoints <= 0) return 'Erst Punkte sammeln'
  const p = s.players[s.current]
  const threshold = s.settings.entryThreshold
  if (thresholdApplies(s, p) && s.turnPoints < threshold) {
    const label = s.settings.thresholdMode === 'everyTurn' ? 'Minimum' : 'Einstieg'
    return `${label}: noch ${fmt(threshold - s.turnPoints)} nötig`
  }
  return null
}

/** Muss dieser Spieler in diesem Zug die Mindestpunktzahl erreichen? */
export function thresholdApplies(s: GameCore, p: Player): boolean {
  if (s.settings.entryThreshold <= 0) return false
  return s.settings.thresholdMode === 'everyTurn' || !p.opened
}

/** Würde Sichern bei "Exakt treffen" überwerfen? */
export function wouldOvershoot(s: GameCore): boolean {
  if (!s.settings.exactTarget || s.phase !== 'playing') return false
  return s.players[s.current].score + s.turnPoints > s.settings.target
}

export interface RankedPlayer extends Player {
  index: number
  place: number
}

export function ranking(players: Player[]): RankedPlayer[] {
  const sorted = players
    .map((p, index) => ({ ...p, index }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
  let place = 0
  return sorted.map((p, k) => {
    if (k === 0 || p.score !== sorted[k - 1].score) place = k + 1
    return { ...p, place }
  })
}

export function roundNumber(s: GameCore): number {
  if (s.players.length === 0) return 1
  const totalTurns = s.players.reduce((sum, p) => sum + p.turns, 0)
  return Math.floor(totalTurns / s.players.length) + 1
}

// ---------- Reducer ----------

function core(s: GameState): GameCore {
  const { history, results, ...rest } = s
  return rest
}

function makeRecord(s: GameCore): GameRecord {
  const finishedAt = Date.now()
  return {
    id: `${finishedAt}-${Math.random().toString(36).slice(2, 7)}`,
    finishedAt,
    target: s.settings.target,
    rounds: Math.max(...s.players.map((p) => p.turns)),
    players: s.players.map((p) => ({ name: p.name, score: p.score })),
  }
}

/**
 * Neuer Zustand mit dem vorherigen Zustand auf dem Undo-Stapel.
 * Endet das Spiel mit diesem Schritt, wird das Ergebnis in die Historie geschrieben.
 */
function commit(prev: GameState, next: GameCore): GameState {
  const justFinished = next.phase === 'finished' && prev.phase !== 'finished'
  return {
    ...next,
    history: [...prev.history, core(prev)].slice(-HISTORY_LIMIT),
    results: justFinished ? [...prev.results, makeRecord(next)] : prev.results,
  }
}

export interface PlayerTally {
  name: string
  wins: number
  games: number
  points: number
}

/** Siegbilanz pro Spielername (Unentschieden zählt für alle Erstplatzierten als Sieg). */
export function tally(records: GameRecord[]): PlayerTally[] {
  const map = new Map<string, PlayerTally>()
  for (const r of records) {
    const best = Math.max(...r.players.map((p) => p.score))
    for (const p of r.players) {
      const t = map.get(p.name) ?? { name: p.name, wins: 0, games: 0, points: 0 }
      t.games += 1
      t.points += p.score
      if (p.score === best) t.wins += 1
      map.set(p.name, t)
    }
  }
  return [...map.values()].sort((a, b) => b.wins - a.wins || b.points - a.points)
}

function patchPlayer(players: Player[], index: number, patch: Partial<Player>): Player[] {
  return players.map((p, i) => (i === index ? { ...p, ...patch } : p))
}

/**
 * Spieler, die in der laufenden Runde nach `from` noch dran sind – also bis
 * vor den Startspieler. Wer in dieser Runde schon geworfen hat, ist nicht dabei.
 */
function restOfRound(from: number, startPlayer: number, count: number): number[] {
  const rest: number[] = []
  for (let i = (from + 1) % count; i !== startPlayer; i = (i + 1) % count) rest.push(i)
  return rest
}

/** Beendet den Zug des aktiven Spielers und bestimmt, wer als Nächstes dran ist. */
function endTurn(s: GameCore, players: Player[], notice: Notice | null): GameCore {
  const base: GameCore = { ...s, players, turnPoints: 0, turnLog: [], notice }
  if (s.finalRound) {
    const remaining = s.finalRound.remaining.filter((i) => i !== s.current)
    const finalRound = { ...s.finalRound, remaining }
    if (remaining.length === 0) return { ...base, finalRound, phase: 'finished' }
    return { ...base, finalRound, current: remaining[0] }
  }
  return { ...base, current: (s.current + 1) % players.length }
}

function buildPlayers(s: GameCore): Player[] {
  return Array.from({ length: s.playerCount }, (_, i) => ({
    name: s.playerNames[i]?.trim() || defaultName(i),
    score: 0,
    opened: false,
    turns: 0,
  }))
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    // ----- Setup -----
    case 'SET_PLAYER_COUNT': {
      if (state.phase !== 'setup') return state
      const count = Math.min(MAX_PLAYERS, Math.max(1, Math.round(action.count)))
      return { ...state, playerCount: count }
    }
    case 'SET_PLAYER_NAME': {
      if (state.phase !== 'setup') return state
      const playerNames = state.playerNames.map((n, i) => (i === action.index ? action.name.slice(0, 20) : n))
      return { ...state, playerNames }
    }
    case 'SET_SETTINGS': {
      if (state.phase !== 'setup') return state
      return { ...state, settings: { ...state.settings, ...action.settings } }
    }
    case 'START': {
      if (state.phase !== 'setup') return state
      const target = Math.max(100, Math.round(state.settings.target / 50) * 50 || 10000)
      const s: GameCore = { ...core(state), settings: { ...state.settings, target } }
      return {
        ...s,
        phase: 'playing',
        playerNames: state.playerNames.map((n, i) => n.trim() || defaultName(i)),
        players: buildPlayers(s),
        current: 0,
        startPlayer: 0,
        turnPoints: 0,
        turnLog: [],
        finalRound: null,
        notice: null,
        history: [],
        results: state.results,
      }
    }

    // ----- Zug -----
    case 'ADD': {
      if (state.phase !== 'playing') return state
      const points = Math.round(action.points)
      if (!Number.isFinite(points) || points <= 0) return state
      return commit(state, {
        ...core(state),
        turnPoints: state.turnPoints + points,
        turnLog: [...state.turnLog, points],
        notice: null,
      })
    }

    case 'BANK': {
      if (bankBlockReason(state)) return state
      const s = core(state)
      const { target, exactTarget, endMode, entryThreshold } = s.settings
      const idx = s.current
      const p = s.players[idx]
      const pts = s.turnPoints
      const newScore = p.score + pts

      if (exactTarget && newScore > target) {
        const players = patchPlayer(s.players, idx, { turns: p.turns + 1 })
        return commit(
          state,
          endTurn(s, players, {
            kind: 'overshoot',
            text: `Überworfen! ${p.name} wäre bei ${fmt(newScore)} – Zug verfällt.`,
          }),
        )
      }

      const players = patchPlayer(s.players, idx, { score: newScore, opened: true, turns: p.turns + 1 })
      const justOpened = !p.opened && entryThreshold > 0 && s.settings.thresholdMode === 'entry'
      const bankNotice: Notice = {
        kind: 'bank',
        text: justOpened
          ? `${p.name} ist eingestiegen: +${fmt(pts)}`
          : `${p.name} sichert +${fmt(pts)}`,
      }

      const reached = newScore >= target
      if (reached && endMode === 'instant') {
        return commit(state, { ...s, players, turnPoints: 0, turnLog: [], phase: 'finished', notice: null })
      }
      if (reached && !s.finalRound) {
        const remaining = restOfRound(idx, s.startPlayer, players.length)
        if (remaining.length === 0) {
          return commit(state, { ...s, players, turnPoints: 0, turnLog: [], phase: 'finished', notice: null })
        }
        return commit(state, {
          ...s,
          players,
          turnPoints: 0,
          turnLog: [],
          finalRound: { triggeredBy: idx, remaining },
          current: remaining[0],
          notice: {
            kind: 'finalRound',
            text: `${p.name} hat ${fmt(target)} erreicht! Die Runde wird zu Ende gespielt.`,
          },
        })
      }
      return commit(state, endTurn(s, players, bankNotice))
    }

    case 'BUST': {
      if (state.phase !== 'playing') return state
      const s = core(state)
      const p = s.players[s.current]
      const players = patchPlayer(s.players, s.current, { turns: p.turns + 1 })
      const text =
        s.turnPoints > 0 ? `Nullwurf! ${p.name} verliert ${fmt(s.turnPoints)} Punkte` : `Nullwurf für ${p.name}`
      return commit(state, endTurn(s, players, { kind: 'bust', text }))
    }

    case 'UNDO': {
      if (state.history.length === 0) return state
      const prev = state.history[state.history.length - 1]
      // Wird das Spielende zurückgenommen, verschwindet auch der Historien-Eintrag.
      const unfinishing = state.phase === 'finished' && prev.phase !== 'finished'
      return {
        ...prev,
        notice: { kind: 'info', text: 'Letzter Schritt rückgängig gemacht' },
        history: state.history.slice(0, -1),
        results: unfinishing ? state.results.slice(0, -1) : state.results,
      }
    }

    // ----- Spielende -----
    case 'REMATCH': {
      if (state.players.length === 0) return state
      const startPlayer = (state.startPlayer + 1) % state.players.length
      return {
        ...state,
        phase: 'playing',
        players: state.players.map((p) => ({ ...p, score: 0, opened: false, turns: 0 })),
        current: startPlayer,
        startPlayer,
        turnPoints: 0,
        turnLog: [],
        finalRound: null,
        notice: { kind: 'info', text: `Revanche! ${state.players[startPlayer].name} beginnt.` },
        history: [],
      }
    }
    case 'NEW_GAME': {
      return {
        ...state,
        phase: 'setup',
        players: [],
        current: 0,
        startPlayer: 0,
        turnPoints: 0,
        turnLog: [],
        finalRound: null,
        notice: null,
        history: [],
      }
    }
    case 'DISMISS_NOTICE':
      return state.notice ? { ...state, notice: null } : state
    case 'CLEAR_RESULTS':
      return { ...state, results: [] }
  }
}

// ---------- Persistenz ----------

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<GameState>
    if (parsed?.version !== 1 || !Array.isArray(parsed.players) || !parsed.settings) {
      return createInitialState()
    }
    const initial = createInitialState()
    // Ältere Spielstände kennen neue Einstellungen evtl. noch nicht → mit Standardwerten auffüllen.
    const settings = { ...initial.settings, ...parsed.settings }
    const history = (parsed.history ?? []).map((h) => ({ ...h, settings: { ...initial.settings, ...h.settings } }))
    const results = Array.isArray(parsed.results) ? parsed.results : []
    return { ...initial, ...parsed, settings, notice: null, history, results }
  } catch {
    return createInitialState()
  }
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, notice: null }))
  } catch {
    // Speicher voll oder deaktiviert – Spiel läuft trotzdem weiter.
  }
}
