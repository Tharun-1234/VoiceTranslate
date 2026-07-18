
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { COLORS } from "../constants";

export default function BottomNav({ navigation }) {
  return (
    <View style={styles.nav}>
      <TouchableOpacity onPress={() => navigation.navigate("Home")}>
        <Text style={styles.active}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("History")}>
        <Text style={styles.text}>History</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Languages")}>
        <Text style={styles.text}>Languages</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Conversation")}>
        <Text style={styles.text}>Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    backgroundColor: "#fff",
    margin: 14,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  active: { color: COLORS.blue, fontWeight: "900" },
  text: { color: COLORS.muted, fontWeight: "700" },
});