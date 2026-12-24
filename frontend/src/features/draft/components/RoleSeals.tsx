import { roleIcon, roleKey } from '@/features/heroes'
import { REQUIRED_ROLES } from '../utils/engine'
import './RoleSeals.css'

const SHORT: Record<string, string> = { 'Offlaner/Bruiser': 'Bruiser', 'Ranged Assassin': 'Ranged' }

/** The required roles as tier-like gems: set when the team covers them, an empty socket when missing. */
export default function RoleSeals({ missing }: { missing: string[] }) {
  return (
    <span className="role-seals" role="group" aria-label="Composition">
      {REQUIRED_ROLES.map(([label, role]) => {
        const on = !missing.includes(label)
        return (
          // role-frame <key> gives the role's colour (RoleFrame.css).
          <span
            key={label}
            className={`seal role-frame ${roleKey(role)}${on ? ' on' : ''}`}
            role="img"
            aria-label={`${label} : ${on ? 'couvert' : 'manquant'}`}
            title={label}
          >
            {/* The PNG is used as a mask so the icon takes the seal's colour. */}
            <span className="gem">
              <span className="icon" style={{ maskImage: `url(${roleIcon(role)})` }} />
            </span>
            {SHORT[label] ?? label}
          </span>
        )
      })}
    </span>
  )
}
