import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { Button } from './Button'
import { Icon } from './Icon'
import { Stepper } from './Stepper'
import { color, font } from './theme'

export type Ask = { title: string; options: string[]; many?: boolean }
export function Question({ ask, step, onBack, onNext, top }: { ask: Ask; step: number; onBack: () => void; onNext: (picked: string[]) => void; top: number }) {
  const [picked, setPicked] = useState<string[]>([])
  const toggle = (o: string) => setPicked(p => (ask.many ? (p.includes(o) ? p.filter(x => x !== o) : [...p, o]) : [o]))
  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <Stepper value={step + (picked.length ? 0.5 : 0)} onBack={onBack} />
      <Text style={styles.title}>{ask.title}</Text>
      {ask.many && <Text style={styles.hint}>Pick all that fit</Text>}
      <View style={styles.list}>
        {ask.options.map(o => <Option key={o} label={o} on={picked.includes(o)} onPress={() => toggle(o)} />)}
      </View>
      <View style={styles.foot}><Button label="Continue" disabled={!picked.length} onPress={() => onNext(picked)} /></View>
    </View>
  )
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const press = useSharedValue(1)
  const tick = useSharedValue(on ? 1 : 0)
  tick.value = withTiming(on ? 1 : 0, { duration: 180 })
  const box = useAnimatedStyle(() => ({ transform: [{ scale: press.value }], borderColor: on ? color.accent : 'transparent' }))
  const mark = useAnimatedStyle(() => ({ opacity: tick.value, transform: [{ scale: 0.6 + 0.4 * tick.value }] }))
  return (
    <Pressable onPress={onPress} onPressIn={() => (press.value = withSpring(0.97))} onPressOut={() => (press.value = withSpring(1))}>
      <Animated.View style={[styles.option, box]}>
        <Text style={styles.optionText}>{label}</Text>
        <View style={styles.circle}>
          <Animated.View style={[styles.fill, mark]}><Icon name="check" size={14} tint={color.white} /></Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  title: { ...font.title, color: color.white, marginHorizontal: 24, marginTop: 24 },
  hint: { ...font.body, color: 'rgba(255,255,255,0.8)', marginHorizontal: 24, marginTop: 8 },
  list: { marginTop: 32, marginHorizontal: 24, gap: 12 },
  option: { height: 64, borderRadius: 20, borderWidth: 2, backgroundColor: color.white, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
  optionText: { flex: 1, fontSize: 17, fontWeight: '600', color: color.ink },
  circle: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.accentSoft, overflow: 'hidden' },
  fill: { flex: 1, borderRadius: 12, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  foot: { marginTop: 'auto', marginHorizontal: 24, marginBottom: 32 },
})
