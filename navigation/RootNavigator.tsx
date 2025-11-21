import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "./MainTabNavigator";
import AddTaskScreen from "@/screens/AddTaskScreen";
import { Task } from "@/types";

export type RootStackParamList = {
  MainTabs: undefined;
  AddTaskModal: { editTask?: Task } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen
        name="AddTaskModal"
        component={AddTaskScreen}
        initialParams={{ editTask: undefined }}
        options={({ route }) => ({
          presentation: "modal",
          headerShown: true,
          headerTitle: route.params?.editTask ? "Edit Task" : "New Task",
          headerLeft: () => null,
        })}
      />
    </Stack.Navigator>
  );
}
