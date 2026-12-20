import type { SVGProps } from 'react'

type Props = SVGProps<SVGSVGElement> & { size?: number }

/** Speech bubble used by the explicit hero-voice action on desktop and mobile. */
export default function VoiceIcon({ size = 20, className = 'voice-icon', ...props }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      aria-hidden="true"
      {...props}
    >
      <rect x="3.5" y="4" width="17" height="13" rx="3.5" />
      <path d="M8 17l-3 4 7-4" fill="var(--panel)" strokeLinejoin="round" />
      <circle cx="8" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}
