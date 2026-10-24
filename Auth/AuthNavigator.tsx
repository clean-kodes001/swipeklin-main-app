// src/components/Auth/AuthNavigator.tsx
// Thin re-export so screens/auth imports keep working from either path.
export { default } from '../Customer/src/navigation/AuthStack';
export type { AuthStackParamList } from '../Customer/src/navigation/types';