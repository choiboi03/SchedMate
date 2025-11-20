import React from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PlannerScreen from "@/screens/PlannerScreen";
import { useTheme } from "@/hooks/useTheme";

export type PlannerStackParamList = {
  Planner: undefined;
};

const Stack = createNativeStackNavigator<PlannerStackParamList>();

export default function PlannerStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTransparent: false,
        headerTintColor: theme.text,
        headerStyle: {
          backgroundColor: theme.backgroundRoot,
        },
        contentStyle: {
          backgroundColor: theme.backgroundRoot,
        },
      }}
    >
      <Stack.Screen name="Planner" component={PlannerScreen} />
    </Stack.Navigator>
  );
}
