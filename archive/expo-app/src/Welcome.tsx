import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Button } from './Button'
import { Character } from './Character'
import { color, font } from './theme'

export function Welcome({ onStart, top }: { onStart: () => void; top: number }) {
  const { width } = useWindowDimensions()
  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <Text style={styles.brand}>Drift</Text>
      <Text style={styles.title}>Sleep a little better,{'\n'}every night</Text>
      <Text style={styles.body}>Answer three questions and Drift builds a bedtime plan around you.</Text>
      <View style={styles.stage}><Character mood="calm" width={Math.min(width, 430) * 1.08} /></View>
      <View style={styles.foot}><Button label="Get started" onPress={onStart} /></View>
    </View>
  )
}

const styles = StyleSheet.create({
  brand: { fontSize: 20, fontWeight: '700', color: color.white, textAlign: 'center', marginTop: 12, letterSpacing: -0.3 },
  title: { ...font.title, color: color.white, textAlign: 'center', marginTop: 40 },
  body: { ...font.body, color: 'rgba(255,255,255,0.86)', textAlign: 'center', marginTop: 12, marginHorizontal: 40 },
  stage: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', marginBottom: -72 },
  foot: { marginHorizontal: 24, marginBottom: 32 },
})
