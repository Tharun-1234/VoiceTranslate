
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { COLORS } from "../constants";
import {
    clearTranslationHistory,
    loadTranslationHistory,
} from "../services/historyService";

export default function HistoryScreen() {
  const [history, setHistory] = useState([]);

  const refreshHistory = async () => {
    const stored = await loadTranslationHistory();
    setHistory(stored);
  };

  const onClearHistory = async () => {
    await clearTranslationHistory();
    setHistory([]);
  };

  useEffect(() => {
    refreshHistory();
  }, []);
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>History</Text>

      {history.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.item}>No translations yet</Text>
          <Text style={styles.text}>Your offline conversation history will appear here.</Text>
        </View>
      ) : (
        history.map((entry) => (
          <View key={entry.id} style={styles.card}>
            <Text style={styles.item}>
              {entry.sourceLanguage} → {entry.targetLanguage}
            </Text>
            <Text style={styles.text}>{entry.sourceText}</Text>
            <Text style={styles.text}>Translated: {entry.translatedText}</Text>
          </View>
        ))
      )}

      <TouchableOpacity style={styles.clearButton} onPress={onClearHistory}>
        <Text style={styles.clearText}>Clear History</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 32, fontWeight: "900" },
  card: { backgroundColor: "#fff", padding: 18, borderRadius: 18, marginTop: 14 },
  item: { fontSize: 18, fontWeight: "900" },
  text: { color: COLORS.muted, marginTop: 6 },
  clearButton: {
    marginTop: 26,
    backgroundColor: COLORS.blue,
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
  },
  clearText: { color: "#fff", fontWeight: "900" },
});