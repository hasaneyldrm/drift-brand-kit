import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated'
import { Icon } from './Icon'
import { color } from './theme'

// Four stops joined by lines; `value` runs 0..4 and may be fractional while a step fills.
export function Stepper({ value, onBack }: { value: number; onBack?: () => void }) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onBack} disabled={!onBack} hitSlop={12} style={[styles.back, !onBack && { opacity: 0 }]}>
        <Icon name="back" tint={color.white} size={20} />
      </Pressable>
      <View style={styles.track}>
        {[0, 1, 2, 3].map(i => <Segment key={i} fill={Math.max(0, Math.min(1, value - i))} last={i === 3} />)}
      </View>
      <View style={styles.back} />
    </View>
  )
}

function Segment({ fill, last }: { fill: number; last: boolean }) {
  const w = useSharedValue(fill)
  useEffect(() => { w.value = withTiming(fill, { duration: 420, easing: Easing.bezier(0.22, 1, 0.36, 1) }) }, [fill])
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }))
  const dot = useAnimatedStyle(() => ({ backgroundColor: w.value > 0.98 ? color.white : 'rgba(255,255,255,0.45)', transform: [{ scale: w.value > 0.98 ? 1 : 0.8 }] }))
  return (
    <View style={styles.segment}>
      <View style={styles.line}><Animated.View style={[styles.fill, bar]} /></View>
      {!last && <Animated.View style={[styles.dot, dot]} />}
      {last && <Animated.View style={[styles.dot, dot]} />}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 44 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 12 },
  segment: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden', marginRight: 4 },
  fill: { height: 3, backgroundColor: color.white },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
})
