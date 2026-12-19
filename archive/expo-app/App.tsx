import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { Sky } from './src/Sky'
import { Welcome } from './src/Welcome'
import { Ask, Question } from './src/Question'
import { Analyzing } from './src/Analyzing'
import { Answers, Plan } from './src/Plan'

const ASKS: Ask[] = [
  { title: 'When do you usually fall asleep?', options: ['Before 11 pm', '11 pm to 1 am', 'After 1 am'] },
  { title: 'How do you feel in the morning?', options: ['Rested', 'A bit groggy', 'Tired all day'] },
  { title: 'What keeps you awake?', options: ['Scrolling in bed', 'Racing thoughts', 'Noise', 'Late coffee'], many: true },
]

function Flow() {
  const top = Math.max(useSafeAreaInsets().top, 12)
  const [step, setStep] = useState(-1)
  const [answers, setAnswers] = useState<Answers>([])
  const screen = step < 0 ? <Welcome top={top} onStart={() => setStep(0)} />
    : step < 3 ? <Question key={step} top={top} ask={ASKS[step]} step={step} onBack={() => setStep(step - 1)} onNext={p => { const a = [...answers]; a[step] = p; setAnswers(a); setStep(step + 1) }} />
    : step === 3 ? <Analyzing top={top} onDone={() => setStep(4)} />
    : <Plan top={top} answers={answers} />
  return <Screen id={step}>{screen}</Screen>
}

// Each screen rises a few pixels and fades in.
function Screen({ id, children }: { id: number; children: React.ReactNode }) {
  const v = useSharedValue(0)
  useEffect(() => { v.value = 0; v.value = withTiming(1, { duration: 420, easing: Easing.bezier(0.22, 1, 0.36, 1) }) }, [id])
  const style = useAnimatedStyle(() => ({ flex: 1, opacity: v.value, transform: [{ translateY: 12 * (1 - v.value) }] }))
  return <Animated.View style={style}>{children}</Animated.View>
}

export default function App() {
  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <Sky />
        <Flow />
        <StatusBar style="light" />
      </View>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#4C8FE8' } })
