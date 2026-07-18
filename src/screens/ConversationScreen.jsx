

import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { COLORS } from "../constants";

export default function ConversationScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Conversation Mode</Text>
      <Text style={styles.desc}>
        Two-person bilingual mode. Person A speaks, Person B hears translated audio.
      </Text>

      <View style={styles.card}>
        <Text style={styles.name}>Person A</Text>
        <Text style={styles.text}>Auto Detect → Telugu</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.name}>Person B</Text>
        <Text style={styles.text}>Auto Detect → English</Text>
      </View>

      <TouchableOpacity style={styles.btn} onPress={() => navigation.goBack()}>
        <Text style={styles.btnText}>Back Home</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 24, paddingTop: 60 },
  title: { fontSize: 32, fontWeight: "900", color: COLORS.text },
  desc: { color: COLORS.muted, fontSize: 16, marginVertical: 14 },
  card: {
    backgroundColor: "#fff",
    padding: 22,
    borderRadius: 22,
    marginTop: 16,
  },
  name: { fontSize: 22, fontWeight: "900" },
  text: { color: COLORS.muted, marginTop: 8 },
  btn: { backgroundColor: COLORS.blue, padding: 16, borderRadius: 18, marginTop: 30 },
  btnText: { color: "#fff", textAlign: "center", fontWeight: "900" },
});