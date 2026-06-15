'use client';

import type { FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

let emulatorsConnected = false;

export function connectFirebaseEmulators(firebaseApp: FirebaseApp) {
  if (
    emulatorsConnected ||
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS !== 'true' ||
    typeof window === 'undefined'
  ) {
    return;
  }

  const authHost = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099';
  const firestoreHost = process.env.NEXT_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';

  connectAuthEmulator(getAuth(firebaseApp), `http://${authHost}`, { disableWarnings: true });

  const [firestoreHostname, firestorePort] = firestoreHost.split(':');
  connectFirestoreEmulator(
    getFirestore(firebaseApp),
    firestoreHostname,
    Number(firestorePort ?? 8080)
  );

  emulatorsConnected = true;
}
