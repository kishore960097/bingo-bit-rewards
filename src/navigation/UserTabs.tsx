// src/navigation/UserTabs.tsx
import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../screens/main/HomeScreen";
import CameraScanScreen from "../screens/main/CameraScanScreen";
import ProfileStack from "./ProfileStack";
import GobinTabBar from "../components/GobinTabBar";

export type UserTabParamList = {
    Home: undefined;
    Camera: undefined;
    Profile: undefined;
};

const Tab = createBottomTabNavigator<UserTabParamList>();

export default function UserTabs() {
    return (
        <Tab.Navigator
            tabBar={(props) => <GobinTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarHideOnKeyboard: true,
            }}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Camera" component={CameraScanScreen} />
            <Tab.Screen name="Profile" component={ProfileStack} />
        </Tab.Navigator>
    );
}
