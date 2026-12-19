import { useEffect } from 'react'
import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { Icon } from './Icon'
import { color } from './theme'

const R = 9, C = 2 * Math.PI * R
// Fills with the percentage, then turns into a check that pops once.
export function Ring({ value, done }: { value: number; done: boolean }) {
  const pop = useSharedValue(0)
  useEffect(() => { pop.value = done ? withSequence(withTiming(0, { duration: 0 }), withSpring(1, { damping: 9, stiffness: 260 })) : withTiming(0, { duration: 120 }) }, [done])
  const check = useAnimatedStyle(() => ({ opacity: pop.value > 0.02 ? 1 : 0, transform: [{ scale: pop.value }] }))
  const ring = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, pop.value * 2) }))
  return (
    <View style={{ width: 24, height: 24 }}>
      <Animated.View style={[{ position: 'absolute' }, ring]}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={R} stroke={color.accentSoft} strokeWidth={2.4} fill="none" />
          <Circle cx={12} cy={12} r={R} stroke={color.accent} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - value / 100)} transform="rotate(-90 12 12)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' }, check]}>
        <Icon name="check" size={16} tint={color.white} />
      </Animated.View>
    </View>
  )
}
