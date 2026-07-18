

import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import BottomNav from "../components/BottomNav";
import LanguagePicker from "../components/LanguagePicker";
import MicButton from "../components/MicButton";
import Waveform from "../components/Waveform";
import { COLORS } from "../constants";
import useConversationTranslator from "../hooks/useConversationTranslator";


export default function HomeScreen({ navigation }) {
  const [speakerLanguage, setSpeakerLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("Telugu");

  const {
    listening,
    processing,
    speaking,
    detectedText,
    detectedLanguage,
    translatedText,
    error,
    start,
    stop,
    replayTranslation,
  } = useConversationTranslator({
    sourceLanguageLabel: speakerLanguage,
    targetLanguageLabel: targetLanguage,
  });


  return (
    <LinearGradient colors={["#0B5CFF", "#7C3AED"]} style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>Speak<Text style={{ color: "#FFD43B" }}>Sync</Text></Text>
            <Text style={styles.subtitle}>AI Live Voice Translator</Text>
          </View>

          <View style={styles.status}>
            <View
              style={[
                styles.dot,
                listening
                  ? { backgroundColor: COLORS.green }
                  : speaking
                    ? { backgroundColor: COLORS.pink }
                    : null,
              ]}
            />
            <Text style={styles.statusText}>
              {listening ? (processing ? "Listening & Translating" : "Listening") : speaking ? "Playing" : "Online"}
            </Text>
          </View>


          <Ionicons name="settings-sharp" size={30} color="#fff" />
        </View>

        <View style={styles.card}>
          <View style={styles.langRow}>
            <LanguagePicker
              value={speakerLanguage}
              onSelect={setSpeakerLanguage}
              label="SPEAKER"
              prefix="🗣️"
            />

            <View style={styles.flash}>
              <Ionicons name="flash" size={25} color={COLORS.blue} />
            </View>

            <LanguagePicker
              value={targetLanguage}
              onSelect={setTargetLanguage}
            />
          </View>

          <View style={styles.micArea}>
            <Waveform color="#60A5FA" />
            <View style={styles.micStack}>
              <View style={styles.autoTranslateBadge}>
                <Ionicons name="flash" size={16} color="#166534" />
                <Text style={styles.autoTranslateText}>Auto Translate ON</Text>
              </View>
              <MicButton
                active={listening}
                onPress={async () => {
                  if (listening) {
                    await stop();
                  } else {
                    await start();
                  }
                }}
              />
            </View>
            <Waveform color="#F472B6" />
          </View>


          <Text style={styles.tapText}>
            {listening
              ? "Listening..."
              : processing
                ? "Auto Translating..."
                : speaking
                  ? `Playing ${targetLanguage}`
                  : "Tap Mic to Auto Translate"}
          </Text>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          <View style={styles.originalBox}>
            <Text style={styles.blueTitle}>DETECTED SPEECH</Text>
            <Text style={styles.bigText}>
              {detectedText || "Tap the mic and speak to detect the other person's language."}
            </Text>
            <Text style={styles.smallText}>
              Detected Language: {detectedLanguage || "Detecting..."}
            </Text>
          </View>

          <View style={styles.translationBox}>
            <Text style={styles.greenTitle}>AUDIO TRANSLATION</Text>
            <Text style={styles.bigText}>
              {translatedText || "Translated speech will appear here."}
            </Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.playBtn}
                onPress={replayTranslation}
                disabled={!translatedText}
              >
                <Ionicons name="volume-high" size={22} color="#fff" />
                <Text style={styles.playText}>
                  {translatedText
                    ? speaking
                      ? `Speaking ${targetLanguage}`
                      : `Repeat ${targetLanguage}`
                    : `Waiting for translation...`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.infoBox}
            onPress={() => navigation.navigate("Conversation")}
          >
            <MaterialIcons name="groups" size={46} color={COLORS.purple} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Travel Conversation Mode</Text>
              <Text style={styles.infoText}>
                Other person speaks any language. You hear {targetLanguage} automatically.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <BottomNav navigation={navigation} />
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 45 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    marginBottom: 22,
  },
  logo: { fontSize: 34, color: "#fff", fontWeight: "900" },
  subtitle: { color: "#fff", fontSize: 15 },
  status: {
    backgroundColor: "rgba(0,0,0,0.25)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
  },
  dot: { width: 12, height: 12, backgroundColor: COLORS.green, borderRadius: 10, marginRight: 8 },
  statusText: { color: "#fff", fontWeight: "800" },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 14,
    borderRadius: 28,
    padding: 18,
  },
  langRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  langBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE6F5",
  },
  label: { color: COLORS.muted, fontSize: 12, fontWeight: "900" },
  lang: { fontSize: 18, fontWeight: "800", marginTop: 8 },
  flash: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#EEF4FF",
    justifyContent: "center",
    alignItems: "center",
  },
  micArea: {
    marginTop: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  micStack: {
    alignItems: "center",
    gap: 10,
  },
  autoTranslateBadge: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
    borderWidth: 1,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
  },
  autoTranslateText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "900",
  },
  tapText: { textAlign: "center", fontSize: 24, fontWeight: "900", marginTop: 20 },
  speed: { textAlign: "center", color: "#15803D", fontSize: 14, marginTop: 8 },
  originalBox: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
    borderWidth: 1,
    padding: 18,
    borderRadius: 18,
    marginTop: 25,
  },
  translationBox: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
    borderWidth: 1,
    padding: 18,
    borderRadius: 18,
    marginTop: 15,
  },
  blueTitle: { color: "#1D4ED8", fontWeight: "900" },
  greenTitle: { color: "#15803D", fontWeight: "900" },
  bigText: { fontSize: 24, fontWeight: "900", marginTop: 10 },
  smallText: { color: COLORS.muted, marginTop: 6 },
  actionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 18 },
  playBtn: {
    backgroundColor: COLORS.blue,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  playText: { color: "#fff", fontWeight: "800", marginLeft: 8 },
  audioHint: { color: COLORS.muted, fontSize: 12, marginTop: 10 },
  infoBox: {
    backgroundColor: "#F5F3FF",
    padding: 16,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 18,
  },
  errorText: {
    color: COLORS.red,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 12,
  },
  infoTitle: { fontSize: 18, fontWeight: "900", color: "#4C1D95" },
  infoText: { color: "#475569", marginTop: 5 },
});
