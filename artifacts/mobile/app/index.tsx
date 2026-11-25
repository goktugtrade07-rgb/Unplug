import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingScreen } from '@/components/Primitives';
import { useApp } from '@/context/AppContext';

export default function IndexRoute() {
  const { ready, data } = useApp();
  if (!ready) return <LoadingScreen />;
  return <Redirect href={data.profile ? '/(tabs)' : '/welcome'} />;
}
