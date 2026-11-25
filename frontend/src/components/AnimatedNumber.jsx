import { useEffect, useRef, useState } from 'react'

/** Counts smoothly from the previous number to the new one whenever the real value changes. */
export default function AnimatedNumber({ value = 0, duration = 700 }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = from.current, delta = value - start
    if (!delta) return
    let raf; const t0 = performance.now()
    const step = (t) => {
      const p = Math.min(1, (t - t0) / duration)
      const v = Math.round(start + delta * (1 - Math.pow(1 - p, 3)))
      from.current = v; setShown(v)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{shown}</>
}
