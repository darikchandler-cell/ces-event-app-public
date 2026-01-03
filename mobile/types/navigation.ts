import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: undefined;
  Search: undefined;
  NearestEvent: undefined;
  EventDetail: { event: any };
  ConflictResolution: { conflicts: any[]; onResolve: (eventId: string) => void };
  Settings: undefined;
};

export type MainTabParamList = {
  Events: undefined;
  Map: { route?: any };
  Plan: { selectedEventId?: string };
  Notifications: undefined;
  Settings: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  AccessCode: undefined;
  EmailRegistration: { accessCode: string };
  EmailSignIn: { email?: string };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}


