import React from "react";
import { View, StyleSheet } from "react-native";

export default function Waveform({ color = "#60A5FA" }) {
  const bars = [18, 30, 45, 28, 55, 35, 22];

  return (
    <View style={styles.row}>
      {bars.map((h, i) => (
        <View key={i} style={[styles.bar, { height: h, backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 5 },
  bar: { width: 6, borderRadius: 20 }
});