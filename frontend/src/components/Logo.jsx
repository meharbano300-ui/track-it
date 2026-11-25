import { useId } from 'react'

// Track IT mark: a location pin carrying a 3D asset box (tracked asset). Same drawing as /logo.svg and the favicon.
export default function Logo({ size = 46 }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Track IT logo" className="logo-mark">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9333ea" /><stop offset=".5" stopColor="#4f46e5" /><stop offset="1" stopColor="#2563eb" /></linearGradient>
        <radialGradient id={`${id}s`} cx=".2" cy=".1" r=".95"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#e4defc" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id}b)`} />
      <rect width="64" height="64" rx="18" fill={`url(#${id}s)`} />
      <ellipse cx="32" cy="54" rx="15" ry="4" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.8" />
      <ellipse cx="32" cy="54" rx="8" ry="2.2" fill="#fff" fillOpacity=".55" />
      <path d="M32 9C22.3 9 14.5 16.7 14.5 26.2 14.5 38.5 32 53 32 53S49.5 38.5 49.5 26.2C49.5 16.7 41.7 9 32 9z" fill={`url(#${id}p)`} />
      <path d="M32 17.5 40.5 22.3v9.4L32 36.5 23.5 31.7v-9.4z" fill="#6d3fd8" />
      <path d="M32 17.5 40.5 22.3 32 27.1 23.5 22.3z" fill="#c4b5fd" />
      <path d="M32 27.1 40.5 22.3v9.4L32 36.5z" fill="#3b82f6" />
      <circle cx="45.5" cy="14.5" r="3.2" fill="#f472b6" stroke="#fff" strokeWidth="1.8" />
    </svg>
  )
}
