import { Car, GitMerge, Leaf, Route, Scale, ShieldAlert, Signpost, Siren, Wrench, type LucideIcon } from 'lucide-react'

/** One icon per KET syllabus category (topic identity comes from icons, not colours). */
export const TOPIC_ICON: Record<number, LucideIcon> = {
  1: ShieldAlert,
  2: Car,
  3: Signpost,
  4: GitMerge,
  5: Route,
  6: Siren,
  7: Leaf,
  8: Scale,
  9: Wrench,
}
