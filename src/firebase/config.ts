import type { FirebaseOptions } from 'firebase/app';

/** Legacy Firebase Studio auto-provisioned project — replace via .env.local */
const legacyStudioConfig: FirebaseOptions = {
  projectId: 'studio-9149615369-40f80',
  appId: '1:140972664538:web:6f8b93263d4679c4b7a7e3',
  apiKey: 'AIzaSyCmUdyEyF-p3shG-tWXIuPNlAmf6w8t9Iw',
  authDomain: 'studio-9149615369-40f80.firebaseapp.com',
  messagingSenderId: '140972664538',
};

function envOrLegacy(key: string, legacy: string): string {
  const value = process.env[key]?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      `[firebase] ${key} is unset — using legacy Studio project. ` +
        'Create your own Spark-plan project and set vars in .env.local (see .env.example).'
    );
  }
  return legacy;
}

export const firebaseConfig: FirebaseOptions = {
  apiKey: envOrLegacy('NEXT_PUBLIC_FIREBASE_API_KEY', legacyStudioConfig.apiKey!),
  authDomain: envOrLegacy('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', legacyStudioConfig.authDomain!),
  projectId: envOrLegacy('NEXT_PUBLIC_FIREBASE_PROJECT_ID', legacyStudioConfig.projectId!),
  appId: envOrLegacy('NEXT_PUBLIC_FIREBASE_APP_ID', legacyStudioConfig.appId!),
  messagingSenderId: envOrLegacy(
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    legacyStudioConfig.messagingSenderId!
  ),
};
