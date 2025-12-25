import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function RoutePlanningScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Route Planning Screen</Text>
      <Text style={styles.subtext}>Coming soon...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtext: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 8,
  },
});

