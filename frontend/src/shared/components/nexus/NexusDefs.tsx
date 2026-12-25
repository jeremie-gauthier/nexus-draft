/** Gradients shared by the Nexus effects (vortex, summon, bonds). Render once per page, inside an <svg>. */
export default function NexusDefs() {
  return (
    <defs>
      <radialGradient id="void">
        <stop offset="0" stopColor="#1e2470" />
        <stop offset="1" stopColor="#0b0d29" />
      </radialGradient>
      <radialGradient id="nebula">
        <stop offset="0" stopColor="var(--lilac)" stopOpacity=".9" />
        <stop offset=".35" stopColor="var(--nexus)" stopOpacity=".55" />
        <stop offset=".7" stopColor="var(--arcane)" stopOpacity=".25" />
        <stop offset="1" stopColor="var(--arcane)" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}
