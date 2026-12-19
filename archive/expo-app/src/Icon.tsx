import Svg, { Circle, Path } from 'react-native-svg'
import { color } from './theme'

export type IconName = 'moon' | 'sun' | 'spark' | 'back' | 'check'
export function Icon({ name, size = 20, tint = color.accent }: { name: IconName; size?: number; tint?: string }) {
  const p = { stroke: tint, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'moon' && <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" {...p} />}
      {name === 'sun' && <><Circle cx={12} cy={12} r={4} {...p} /><Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...p} /></>}
      {name === 'spark' && <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" {...p} />}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'check' && <Path d="M6 12.5l4 4 8-9" {...p} strokeWidth={2.6} />}
    </Svg>
  )
}
