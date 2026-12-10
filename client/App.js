import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { GamesScreen } from './src/screens/GamesScreen';
import { GameScreen } from './src/screens/GameScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();

// The app is dark-only, so tell React Navigation rather than letting it paint
// its light defaults behind the screens during transitions.
const navTheme = {
  dark: true,
  colors: {
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.cardEdge,
    primary: colors.accent,
    notification: colors.accent,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  },
};

function Root() {
  const { signedIn, restoring } = useAuth();
  return (
    <>
      <NavigationContainer theme={navTheme}>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.accent,
            headerTitleStyle: { color: colors.text, fontWeight: '700' },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          {/* Signed out, the app's screens aren't in the stack at all — there
              is no route that reaches them unauthenticated. */}
          {signedIn && !restoring ? (
            <Stack.Group>
              <Stack.Screen
                name="Games"
                component={GamesScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Game"
                component={GameScreen}
                options={({ route }) => ({ title: route.params?.title ?? 'Game' })}
              />
              <Stack.Screen
                name="Session"
                component={SessionScreen}
                options={({ route }) => ({ title: route.params?.title ?? 'Session' })}
              />
            </Stack.Group>
          ) : (
            <Stack.Screen
              name="SignIn"
              component={SignInScreen}
              options={{ headerShown: false }}
            />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </AuthProvider>
  );
}
