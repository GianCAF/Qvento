export async function removeImageBackground(file, onProgress = () => {}) {
  const { default: removeBackground } = await import('@imgly/background-removal')
  const blob = await removeBackground(file, {
    model: 'isnet_quint8',
    output: { format: 'image/webp', quality: 0.92 },
    progress: (key, current, total) => onProgress({ key, current, total }),
  })
  const basename = file.name.replace(/\.[^.]+$/, '') || 'imagen'
  return new File([blob], `${basename}-sin-fondo.webp`, { type: 'image/webp' })
}
