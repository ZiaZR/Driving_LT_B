/** Text-to-speech for Lithuanian / Russian terms, only when the device has a matching voice. */
const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  return canSpeak() ? window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) : undefined
}

export function speak(text: string, lang: 'lt' | 'ru') {
  const voice = voiceFor(lang)
  if (!voice) return
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}
