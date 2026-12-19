import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Image } from 'expo-image'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

export type Mood = 'calm' | 'think' | 'happy'
const art = {
  calm: require('../assets/char/base.png'),
  blink: require('../assets/char/blink.png'),
  think: require('../assets/char/think.png'),
  happy: require('../assets/char/happy.png'),
}
const RATIO = 951 / 1024

// All four drawings share one pose, so swapping them only changes the face.
export function Character({ mood, width }: { mood: Mood; width: number }) {
  const [blink, setBlink] = useState(false)
  const breathe = useSharedValue(0)

  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true)
  }, [])

  useEffect(() => {
    if (mood !== 'calm') return
    let timer: ReturnType<typeof setTimeout>
    const next = () => { timer = setTimeout(() => { setBlink(true); timer = setTimeout(() => { setBlink(false); next() }, 130) }, 2400 + Math.random() * 1800) }
    next()
    return () => clearTimeout(timer)
  }, [mood])

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * breathe.value }, { scale: 1 + 0.008 * breathe.value }] }))
  const shown = mood === 'calm' && blink ? 'blink' : mood

  return (
    <Animated.View style={[{ width, height: width * RATIO }, style]}>
      {(Object.keys(art) as (keyof typeof art)[]).map(key => (
        <Image key={key} source={art[key]} style={{ position: 'absolute', left: 0, top: 0, width, height: width * RATIO, opacity: key === shown ? 1 : 0 }} contentFit="contain" />
      ))}
    </Animated.View>
  )
}

export function preload() { return art }
export const Holder = View
