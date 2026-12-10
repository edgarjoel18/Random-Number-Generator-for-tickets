import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AuthSession from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { setAuthToken } from '../api';

// Closes the in-app browser once Google redirects back.
WebBrowser.maybeCompleteAuthSession();

const TOKEN_KEY = 'numbers.idToken';

const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
const REVERSED_IOS_CLIENT_ID = IOS_CLIENT_ID.replace(
  /^(.*)\.apps\.googleusercontent\.com$/,
  'com.googleusercontent.apps.$1',
);

/**
 * Where Google sends the browser back to.
 *
 * Stated literally rather than via makeRedirectUri, which returns the Metro
 * dev-server URL (exp://10.0.0.x:8081) whenever the app is served by a dev
 * server — true of a development build, not just Expo Go. Google rejects that
 * with invalid_request, since a native client's redirect must be the reversed
 * client id registered in Info.plist.
 *
 * Web redirects back to the page it started from, so that origin has to be an
 * Authorized redirect URI on the web client.
 */
const redirectUri =
  Platform.OS === 'web'
    ? AuthSession.makeRedirectUri()
    : `${REVERSED_IOS_CLIENT_ID}:/oauthredirect`;

const AuthContext = createContext(null);

/** A JWT's expiry, read without verifying — the server does the real checking. */
function claims(idToken) {
  try {
    const [, payload] = idToken.split('.');
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

const isUsable = (idToken) => {
  const exp = claims(idToken ?? '')?.exp;
  return !!exp && exp * 1000 > Date.now() + 60_000;
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState(null);

  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
    // Web asks Google for the ID token directly. The authorization-code flow
    // used natively needs a client secret to exchange, which a public client
    // must not carry — Google answers that attempt with
    // unsupported_response_type. Native keeps the code + PKCE default, which
    // the hook exchanges itself.
    responseType: Platform.OS === 'web' ? AuthSession.ResponseType.IdToken : undefined,
    // Always show the account chooser, so someone who picks the wrong account
    // isn't stuck with it being silently reused on every retry.
    selectAccount: true,
  });

  /** Restore a still-valid token so sign-in isn't needed on every launch. */
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (isUsable(stored)) {
          setToken(stored);
          setAuthToken(stored);
        } else if (stored) {
          await AsyncStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        // Storage unavailable (Safari private mode): sign in again this session.
      } finally {
        setRestoring(false);
      }
    })();
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    setAuthToken(null);
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clean up */
    }
  }, []);

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = response.params?.id_token ?? response.authentication?.idToken;
      if (!idToken) {
        setError('Google did not return an ID token.');
        return;
      }
      setError(null);
      setToken(idToken);
      setAuthToken(idToken);
      AsyncStorage.setItem(TOKEN_KEY, idToken).catch(() => {});
    } else if (response.type === 'error') {
      setError(response.error?.message ?? 'Sign-in failed.');
    }
    // "dismiss" and "cancel" are someone backing out; not an error.
  }, [response]);

  const value = useMemo(() => {
    const profile = token ? claims(token) : null;
    return {
      token,
      signedIn: !!token,
      email: profile?.email ?? null,
      name: profile?.name ?? null,
      // The request object is null until the Google config is ready.
      canSignIn: !!request,
      restoring,
      error,
      signIn: () => {
        setError(null);
        return promptAsync();
      },
      signOut,
    };
  }, [token, request, restoring, error, promptAsync, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
