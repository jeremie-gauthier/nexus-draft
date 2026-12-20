import type { CSSProperties } from 'react'

/** Inline CSS custom properties (e.g. { '--d': '20ms' }), which React's style type does not accept as is. */
export const cssVars = (v: Record<string, string | number>) => v as CSSProperties
