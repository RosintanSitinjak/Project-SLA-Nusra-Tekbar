/**
 * Kompresi gambar di sisi browser (client-side) untuk mendukung Mode Hemat Data (F6)
 * agar orang tua di daerah jaringan terbatas tetap bisa mengunggah berkas dengan cepat.
 */
export async function compressImageFile(file, { maxWidth = 1024, quality = 0.72 } = {}) {
  if (!file) return null

  // Jika bukan gambar (misal PDF), kembalikan metadata ringkas tanpa konversi canvas
  if (!file.type.startsWith('image/')) {
    return {
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
      uploaded: true,
      preview: '',
      file,
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = (e) => {
      const img = new Image()
      img.onerror = () => reject(new Error('Format gambar tidak valid.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        const approxBytes = Math.round((dataUrl.length * 3) / 4)

        canvas.toBlob(
          (blob) => {
            const compressedFile = blob
              ? new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' })
              : file
            resolve({
              name: compressedFile.name,
              sizeKb: Math.max(1, Math.round((blob?.size || approxBytes) / 1024)),
              originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
              uploaded: true,
              preview: dataUrl,
              file: compressedFile,
            })
          },
          'image/jpeg',
          quality
        )
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  })
}
