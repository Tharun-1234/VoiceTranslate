
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "./src/screens/HomeScreen";
import ConversationScreen from "./src/screens/ConversationScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import LanguagesScreen from "./src/screens/LanguagesScreen";

const Stack = createNativeStackNavigator();

export default function App() {
    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen name="Conversation" component={ConversationScreen} />
                <Stack.Screen name="History" component={HistoryScreen} />
                <Stack.Screen name="Languages" component={LanguagesScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}