

import { useState } from "react";
import {
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { COLORS, LANGUAGES } from "../constants";

export default function LanguagePicker({ value, onSelect, label = "I WANT TO HEAR", prefix = "🇮🇳" }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = LANGUAGES.filter(l =>
    l.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <TouchableOpacity style={styles.box} onPress={() => setOpen(true)}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{prefix} {value}</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.title}>Select Language</Text>
            <TextInput
              placeholder="Search language..."
              style={styles.input}
              value={search}
              onChangeText={setSearch}
            />

            <FlatList
              data={filtered}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.item}
                  onPress={() => {
                    onSelect(item);
                    setOpen(false);
                  }}
                >
                  <Text style={styles.itemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />

            <TouchableOpacity onPress={() => setOpen(false)} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE6F5",
  },
  label: { color: COLORS.muted, fontSize: 12, fontWeight: "900" },
  value: { fontSize: 18, fontWeight: "800", marginTop: 8 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "75%",
  },
  title: { fontSize: 24, fontWeight: "900", marginBottom: 12 },
  input: {
    backgroundColor: "#F1F5F9",
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },
  item: { padding: 16, borderBottomWidth: 1, borderColor: "#E5E7EB" },
  itemText: { fontSize: 17, fontWeight: "700" },
  close: {
    backgroundColor: COLORS.blue,
    padding: 15,
    borderRadius: 16,
    marginTop: 10,
  },
  closeText: { color: "#fff", textAlign: "center", fontWeight: "900" },
});