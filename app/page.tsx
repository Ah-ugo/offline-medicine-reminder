/** @format */

// This file is not needed for Expo Router apps
// The main entry point is app/_layout.tsx and the tabs are in app/(tabs)/
// Redirecting to the main tab layout

import { Redirect } from 'expo-router';

export default function Page() {
  return <Redirect href='/(tabs)' />;
}
