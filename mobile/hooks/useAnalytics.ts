import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { analytics } from '../services/analytics';

export function useAnalytics(screenName: string) {
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      analytics.trackScreenView(screenName);
    });

    return unsubscribe;
  }, [navigation, screenName]);
}


