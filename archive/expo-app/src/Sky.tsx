import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import { color } from './theme'

export function Sky() {
  return <LinearGradient colors={[color.skyTop, color.skyMid, color.skyLow]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
}
