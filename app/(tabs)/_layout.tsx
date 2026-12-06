import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Tabs } from 'expo-router';
import { Gauge, Library, Settings as SettingsIcon } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { DriveContextProvider } from '@/context/DriveContext';

function TabIcon({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  return (
    <View style={{ opacity: focused ? 1 : 0.5 }}>
      {children}
    </View>
  );
}

export default function TabLayout() {
  return (
    <DriveContextProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: Colors.surface,
              borderTopColor: Colors.border,
              borderTopWidth: 1,
              height: 88,
              paddingTop: 8,
            },
            tabBarActiveTintColor: Colors.accent,
            tabBarInactiveTintColor: Colors.textMuted,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
            sceneStyle: { backgroundColor: Colors.background },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Moteur',
              tabBarIcon: ({ focused }) => (
                <TabIcon focused={focused}><Gauge size={24} color={focused ? Colors.accent : Colors.textMuted} /></TabIcon>
              ),
            }}
          />
          <Tabs.Screen
            name="library"
            options={{
              title: 'Moteurs',
              tabBarIcon: ({ focused }) => (
                <TabIcon focused={focused}><Library size={24} color={focused ? Colors.accent : Colors.textMuted} /></TabIcon>
              ),
            }}
          />
          <Tabs.Screen
            name="settings"
            options={{
              title: 'Réglages',
              tabBarIcon: ({ focused }) => (
                <TabIcon focused={focused}><SettingsIcon size={24} color={focused ? Colors.accent : Colors.textMuted} /></TabIcon>
              ),
            }}
          />
        </Tabs>
      </View>
    </DriveContextProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
});
