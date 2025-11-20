import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "./MainTabNavigator";
import AddTaskScreen from "@/screens/AddTaskScreen";

export type RootStackParamList = {
  MainTabs: undefined;
  AddTaskModal: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen
        name="AddTaskModal"
        component={AddTaskScreen}
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "New Task",
          headerLeft: () => null,
        }}
      />
    </Stack.Navigator>
  );
}
