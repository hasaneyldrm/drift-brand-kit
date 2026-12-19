import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Button } from './Button'
import { Character } from './Character'
import { Icon, IconName } from './Icon'
import { color, font } from './theme'

export type Answers = string[][]
// The plan is written from the three answers.
export function plan(a: Answers): [IconName, string, string][] {
  const night = { 'Before 11 pm': 'Wind down at 10:15 pm', '11 pm to 1 am': 'Wind down at 11:30 pm', 'After 1 am': 'Go to bed 15 minutes earlier each week' }[a[0]?.[0]] ?? 'Wind down at 10:45 pm'
  const morning = { Rested: 'Keep the same wake-up time on weekends', 'A bit groggy': 'Get daylight within 10 minutes of waking', 'Tired all day': 'A 20-minute nap before 3 pm' }[a[1]?.[0]] ?? 'Keep the same wake-up time'
  const keeps = { 'Scrolling in bed': 'Your phone sleeps in the hallway', 'Racing thoughts': 'A two-minute worry list before bed', Noise: 'Soft rain for the first 30 minutes', 'Late coffee': 'Last coffee before 2 pm' }[a[2]?.[0]] ?? 'A quiet last hour'
  return [['moon', 'Tonight', night], ['spark', 'Before bed', keeps], ['sun', 'In the morning', morning]]
}

export function Plan({ answers, top }: { answers: Answers; top: number }) {
  const { width } = useWindowDimensions()
  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <View style={styles.hero}><Character mood="happy" width={Math.min(width, 430) * 0.62} /></View>
      <Text style={styles.title}>Your bedtime plan</Text>
      <View style={styles.list}>
        {plan(answers).map(([icon, when, what], i) => (
          <Animated.View key={when} entering={FadeInDown.delay(160 + i * 90).duration(420)} style={styles.row}>
            <View style={styles.badge}><Icon name={icon} size={18} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.when}>{when}</Text>
              <Text style={styles.what}>{what}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
      <View style={styles.foot}><Button label="Start tonight" onPress={() => {}} /></View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 8 },
  title: { ...font.title, color: color.white, textAlign: 'center', marginTop: 8 },
  list: { marginTop: 24, marginHorizontal: 24, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: color.white },
  badge: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' },
  when: { ...font.small, color: color.muted },
  what: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: color.ink, marginTop: 2 },
  foot: { marginTop: 'auto', marginHorizontal: 24, marginBottom: 32 },
})
