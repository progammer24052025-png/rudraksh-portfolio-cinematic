import { MAX_IMAGE_BYTES } from './certificates'

export type Prepared = { blob: Blob; url: string; width: number; height: number }

const LONG_SIDE = 2000

/** Turns a photo, screenshot or PDF into one web-sized image, right here in the browser. */
export async function prepareImage(file: File): Promise<Prepared> {
  const canvas = file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? await fromPdf(file) : await fromImage(file)
  const { width, height } = canvas
  for (const quality of [0.9, 0.8, 0.65]) {
    let blob = await encode(canvas, 'image/webp', quality)
    // Browsers that can't write WebP hand back a PNG instead
    if (blob.type !== 'image/webp') blob = await encode(canvas, 'image/jpeg', quality)
    if (blob.size <= MAX_IMAGE_BYTES) return { blob, url: URL.createObjectURL(blob), width, height }
  }
  throw new Error('This file is too detailed to fit in 4 MB. Try a smaller export.')
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Could not convert this file.'))), type, quality))

function blank(w: number, h: number, grow: boolean) {
  const long = Math.max(w, h)
  const k = grow ? LONG_SIDE / long : Math.min(1, LONG_SIDE / long)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  const ctx = canvas.getContext('2d')!
  // Transparent files would turn black without paper behind them
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { canvas, ctx, k }
}

async function fromImage(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Could not open this file. Use a PDF, PNG, JPG or WebP.')
  })
  const { canvas, ctx } = blank(bitmap.width, bitmap.height, false)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

async function fromPdf(file: File) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  try {
    const page = await (await task.promise).getPage(1)
    const size = page.getViewport({ scale: 1 })
    const { canvas, k } = blank(size.width, size.height, true)
    await page.render({ canvas, viewport: page.getViewport({ scale: k }) }).promise
    return canvas
  } catch (err) {
    if ((err as Error).name === 'PasswordException') throw new Error('This PDF has a password. Save a copy without one and try again.')
    console.error(err)
    throw new Error('Could not read this PDF. Try exporting it as a PNG.')
  } finally {
    void task.destroy()
  }
}
