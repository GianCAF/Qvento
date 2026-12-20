const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'click', 'keydown']

export function enableInvitationAudio(audio, interactionRoot) {
  audio.autoplay = true
  audio.loop = true
  audio.preload = 'auto'
  audio.volume = 1
  let hasPlayed = false
  let suspended = false
  const isHidden = () => audio.ownerDocument.visibilityState === 'hidden'

  const removeUnlockListeners = () => {
    UNLOCK_EVENTS.forEach((eventName) => interactionRoot.removeEventListener(eventName, tryPlay, true))
  }

  const tryPlay = async () => {
    if (suspended || isHidden()) return false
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

  const suspend = () => {
    suspended = true
    audio.pause()
  }

  const resume = () => {
    if (!suspended) return
    suspended = false
    if (hasPlayed && audio.isConnected) tryPlay()
  }

  const handleVisibility = () => { if (isHidden()) suspend(); else resume() }
  const resumeWhenVisible = () => { if (!isHidden()) resume() }
  const ownerWindow = audio.ownerDocument.defaultView

  UNLOCK_EVENTS.forEach((eventName) => interactionRoot.addEventListener(eventName, tryPlay, { capture: true, passive: true }))
  audio.addEventListener('canplay', tryPlay)
  audio.addEventListener('pause', () => {
    if (hasPlayed && audio.isConnected && !suspended) ownerWindow.setTimeout(tryPlay, 0)
  })
  audio.ownerDocument.addEventListener('visibilitychange', handleVisibility)
  ownerWindow.addEventListener('blur', suspend)
  ownerWindow.addEventListener('focus', resumeWhenVisible)
  ownerWindow.addEventListener('pagehide', suspend)
  ownerWindow.addEventListener('pageshow', resumeWhenVisible)

  return {
    play: tryPlay,
    dispose: () => {
      removeUnlockListeners()
      audio.ownerDocument.removeEventListener('visibilitychange', handleVisibility)
      ownerWindow.removeEventListener('blur', suspend)
      ownerWindow.removeEventListener('focus', resumeWhenVisible)
      ownerWindow.removeEventListener('pagehide', suspend)
      ownerWindow.removeEventListener('pageshow', resumeWhenVisible)
    },
  }
}
