import { Car, GitMerge, Leaf, Route, Scale, ShieldAlert, Signpost, Siren, Wrench, type LucideIcon } from 'lucide-react'

/** One icon per KET syllabus category. */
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

/**
 * A vivid colour per topic, so the topic list reads like a colourful learning path rather than a grey
 * settings list. Each tile pairs a soft background with a strong icon colour (light and dark).
 */
export const TOPIC_TINT: Record<number, string> = {
  1: 'bg-[#FFE6DE] text-[#D9451E] dark:bg-[#D9451E]/20 dark:text-[#FF8F6E]',
  2: 'bg-[#DDF3E7] text-[#0A7D4F] dark:bg-[#34C486]/20 dark:text-[#5BD89F]',
  3: 'bg-[#E0EBFF] text-[#2560E0] dark:bg-[#4F86F5]/20 dark:text-[#8DB2FF]',
  4: 'bg-[#FFF1C7] text-[#A86F00] dark:bg-[#FDB913]/20 dark:text-[#FDCB4A]',
  5: 'bg-[#D7F4F2] text-[#0B8C86] dark:bg-[#19B5AD]/20 dark:text-[#5ED6CF]',
  6: 'bg-[#FCE1E3] text-[#C1272D] dark:bg-[#F0646A]/20 dark:text-[#FF8A8F]',
  7: 'bg-[#E8F5D5] text-[#4E8A10] dark:bg-[#8BC34A]/20 dark:text-[#A9DB6E]',
  8: 'bg-[#ECE4FF] text-[#6A3FE0] dark:bg-[#8F6BFF]/20 dark:text-[#B9A2FF]',
  9: 'bg-[#E4E9EF] text-[#405468] dark:bg-[#8AA0B8]/20 dark:text-[#B5C6D8]',
}

/** The same topic colours as solid fills (progress bars). */
export const TOPIC_FILL: Record<number, string> = {
  1: 'bg-[#E8572F]',
  2: 'bg-[#0A7D4F] dark:bg-[#34C486]',
  3: 'bg-[#2F6EEB]',
  4: 'bg-[#E5A300]',
  5: 'bg-[#11A39C]',
  6: 'bg-[#C1272D] dark:bg-[#F0646A]',
  7: 'bg-[#5E9E1A]',
  8: 'bg-[#7A52EC]',
  9: 'bg-[#52677D]',
}
