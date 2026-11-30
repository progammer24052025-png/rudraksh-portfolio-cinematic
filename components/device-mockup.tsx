'use client'

import Image from 'next/image'
import { motion, useTransform, type MotionValue } from 'framer-motion'
import type { ProjectImages } from '@/lib/projects'

/**
 * Laptop + phone frames drawn in CSS around real project screenshots.
 * `progress` (0→1 as the row scrolls through the viewport) drives a light
 * parallax: the phone / floating card travels faster than the laptop.
 */
export function DeviceMockup({
  images,
  title,
  progress,
  flip,
}: {
  images: ProjectImages
  title: string
  progress: MotionValue<number>
  flip?: boolean
}) {
  const laptopY = useTransform(progress, [0, 1], [30, -30])
  const sideY = useTransform(progress, [0, 1], [90, -70])
  const sideRotate = useTransform(progress, [0, 1], [flip ? 4 : -4, flip ? -2 : 2])

  return (
    <div className="relative mx-auto w-full max-w-2xl pb-10 pt-4">
      {/* Laptop */}
      <motion.div style={{ y: laptopY }} className="relative">
        <div className="rounded-t-xl border border-foreground/15 bg-[#0b0c0b] p-[1.6%] shadow-[0_30px_80px_-20px_oklch(0.77_0.17_162/0.25)]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] bg-card">
            {images.desktop && (
              <Image
                src={images.desktop}
                alt={`${title}: screenshot of the live app`}
                fill
                sizes="(min-width: 1024px) 640px, 92vw"
                className="object-cover object-top"
              />
            )}
          </div>
        </div>
        {/* Hinge + base */}
        <div className="relative mx-auto h-3 w-[112%] -translate-x-[5.4%] rounded-b-xl border border-t-0 border-foreground/15 bg-gradient-to-b from-[#2a2c2a] to-[#121312]">
          <div className="absolute left-1/2 top-0 h-1.5 w-[16%] -translate-x-1/2 rounded-b-md bg-black/60" />
        </div>
      </motion.div>

      {/* Phone */}
      {images.mobile && (
        <motion.div
          style={{ y: sideY, rotate: sideRotate }}
          className={`absolute bottom-0 w-[27%] min-w-[96px] ${flip ? '-left-2 md:-left-8' : '-right-2 md:-right-8'}`}
        >
          <div className="rounded-[1.6rem] border border-foreground/20 bg-[#0b0c0b] p-[5%] shadow-2xl shadow-black/60">
            <div className="relative aspect-[9/19.5] overflow-hidden rounded-[1.15rem] bg-card">
              <Image
                src={images.mobile}
                alt={`${title}: mobile view`}
                fill
                sizes="(min-width: 1024px) 180px, 28vw"
                className="object-cover object-top"
              />
              <div className="absolute left-1/2 top-[1.5%] h-[2.4%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
            </div>
          </div>
        </motion.div>
      )}

      {/* Floating card (desktop apps have no phone view) */}
      {!images.mobile && images.extra && (
        <motion.div
          style={{ y: sideY, rotate: sideRotate }}
          className={`absolute -bottom-2 w-[46%] overflow-hidden rounded-xl border border-foreground/15 shadow-2xl shadow-black/60 ${flip ? '-left-2 md:-left-10' : '-right-2 md:-right-10'}`}
        >
          <div className="relative aspect-[2/1]">
            <Image src={images.extra} alt="" fill sizes="(min-width: 1024px) 300px, 45vw" className="object-cover" />
          </div>
        </motion.div>
      )}
    </div>
  )
}
