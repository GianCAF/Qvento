const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'click', 'keydown']

export function enableInvitationAudio(audio, interactionRoot) {
  audio.autoplay = true
  audio.loop = true
  audio.preload = 'auto'
  audio.volume = 1
  let hasPlayed = false

  const removeUnlockListeners = () => {
    UNLOCK_EVENTS.forEach((eventName) => interactionRoot.removeEventListener(eventName, tryPlay, true))
  }

  const tryPlay = async () => {
    if (hasPlayed && !audio.isConnected) return false
    try {
      await audio.play()
      hasPlayed = true
      removeUnlockListeners()
      return true
    } catch {
      return false
    }
  }

  UNLOCK_EVENTS.forEach((eventName) => interactionRoot.addEventListener(eventName, tryPlay, { capture: true, passive: true }))
  audio.addEventListener('canplay', tryPlay)
  audio.addEventListener('pause', () => {
    if (hasPlayed && audio.isConnected) window.setTimeout(tryPlay, 0)
  })

  return { play: tryPlay, dispose: removeUnlockListeners }
}
