

import React from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { LANGUAGES, COLORS } from "../constants";

export default function LanguagesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Supported Languages</Text>

      <FlatList
        data={LANGUAGES}
        keyExtractor={(item) => item}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.lang}>{item}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 24, paddingTop: 60 },
  title: { fontSize: 30, fontWeight: "900", marginBottom: 15 },
  card: { backgroundColor: "#fff", padding: 18, borderRadius: 16, marginBottom: 10 },
  lang: { fontSize: 18, fontWeight: "800", color: COLORS.text },
});