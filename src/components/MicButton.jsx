

import React from "react";
import { TouchableOpacity, StyleSheet, View } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { COLORS } from "../constants";

export default function MicButton({ active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.outer, active && styles.outerActive]}>
        <View style={[styles.inner, { backgroundColor: active ? COLORS.red : COLORS.blue }]}>
          <FontAwesome5 name="microphone" size={42} color="#fff" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: 140,
    height: 140,
    borderRadius: 80,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },
  outerActive: { backgroundColor: "#FEE2E2" },
  inner: {
    width: 105,
    height: 105,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
  }
});