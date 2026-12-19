import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { Character, Mood } from './Character'
import { Icon, IconName } from './Icon'
import { Ring } from './Ring'
import { Stepper } from './Stepper'
import { color, font } from './theme'

const STAGES: [IconName, string][] = [['moon', 'Sleep pattern'], ['sun', 'Mornings'], ['spark', 'Your bedtime plan']]
const COUNT = 1700, HOLD = 520, SWAP = 300
const smooth = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)

export function Analyzing({ onDone, top }: { onDone: () => void; top: number }) {
  const { width } = useWindowDimensions()
  const [stage, setStage] = useState(0)
  const [pct, setPct] = useState(0)
  const [done, setDone] = useState(false)
  const [finished, setFinished] = useState(false)
  const out = useSharedValue(0), inn = useSharedValue(1)
  const raf = useRef(0)

  useEffect(() => {
    let alive = true
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
    const count = () => new Promise<void>(resolve => {
      const start = performance.now()
      const tick = (now: number) => { const p = Math.min(1, (now - start) / COUNT); setPct(Math.round(smooth(p) * 100)); p < 1 ? (raf.current = requestAnimationFrame(tick)) : resolve() }
      raf.current = requestAnimationFrame(tick)
    })
    ;(async () => {
      await wait(500)
      for (let i = 0; i < STAGES.length && alive; i++) {
        if (i > 0) {
          out.value = withTiming(1, { duration: SWAP, easing: Easing.in(Easing.cubic) }); await wait(SWAP)
          setStage(i); setPct(0); setDone(false); out.value = 0; inn.value = 0
          inn.value = withTiming(1, { duration: SWAP + 80, easing: Easing.out(Easing.cubic) }); await wait(SWAP)
        }
        await count(); if (!alive) return
        setDone(true); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        await wait(HOLD)
      }
      setFinished(true); await wait(1500); alive && onDone()
    })()
    return () => { alive = false; cancelAnimationFrame(raf.current) }
  }, [])

  const card = useAnimatedStyle(() => ({
    opacity: (1 - out.value) * inn.value,
    transform: [{ translateY: -14 * out.value + 18 * (1 - inn.value) }, { scale: 1 - 0.04 * out.value - 0.04 * (1 - inn.value) }],
  }))
  const mood: Mood = finished ? 'happy' : !done && pct > 30 && pct < 92 ? 'think' : 'calm'
  const [icon, label] = STAGES[stage]
  const progress = 3 + (stage + (done ? 1 : pct / 100)) / STAGES.length

  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <Stepper value={progress} />
      <Text style={styles.title}>{finished ? 'Your plan is ready' : 'Analyzing your\nanswers'}</Text>
      <Animated.View style={[styles.card, card]}>
        <View style={styles.badge}><Icon name={icon} size={18} /></View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.pct}>{pct}%</Text>
        <Ring value={pct} done={done} />
      </Animated.View>
      <View style={styles.stage}>
        <Character mood={mood} width={Math.min(width, 430) * 1.08} />
      </View>
      <View style={styles.note}>
        <Text style={styles.noteTitle}>Why these questions?</Text>
        <Text style={styles.noteBody}>Your answers set when Drift dims your evening and what it suggests each night.</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  title: { ...font.title, color: color.white, textAlign: 'center', marginTop: 24 },
  card: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 24, marginTop: 24, height: 64, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.white, shadowColor: '#16224A', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  badge: { width: 36, height: 36, borderRadius: 12, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: color.ink },
  pct: { width: 48, marginRight: 12, textAlign: 'right', fontSize: 15, fontWeight: '500', color: color.muted, fontVariant: ['tabular-nums'] },
  stage: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', marginBottom: -96 },
  note: { marginHorizontal: 24, marginBottom: 32, padding: 16, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.88)' },
  noteTitle: { fontSize: 14, fontWeight: '600', color: color.ink },
  noteBody: { ...font.small, color: color.muted, marginTop: 4 },
})
