import { Pressable, StyleSheet, Text } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { color } from './theme'

export function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const press = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }))
  return (
    <Pressable disabled={disabled} onPress={onPress} onPressIn={() => (press.value = withSpring(0.96, { damping: 18, stiffness: 400 }))} onPressOut={() => (press.value = withSpring(1, { damping: 14, stiffness: 300 }))}>
      <Animated.View style={[styles.button, disabled && { opacity: 0.5 }, style]}>
        <Text style={styles.label}>{label}</Text>
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { height: 56, borderRadius: 28, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600', color: color.ink },
})
