export interface ExamItem {
  id: string
  selected: number[]
  correct: boolean
}

export interface ExamSummary {
  at: string
  score: number
  total: number
  passed: boolean
  timedOut: boolean
  secondsUsed: number
  mode?: 'standard' | 'adaptive'
  byCategory: { id: number; total: number; correct: number }[]
}

export interface ExamResult extends ExamSummary {
  items: ExamItem[]
}

export type Mode = 'home' | 'exam' | 'learn' | 'junctions' | 'hazards' | 'cards' | 'signs' | 'more'
/** Learning-mode study set. */
export type LearnFilter = 'all' | 'due' | 'new' | 'mistakes' | 'drill' | number
