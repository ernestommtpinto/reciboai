import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';

const AuthContext = createContext(null);

function firebaseErrorMessage(code, fallback) {
  const messages = {
    'auth/email-already-in-use': 'Este email já está registado.',
    'auth/invalid-email': 'O email não é válido.',
    'auth/weak-password': 'A palavra-passe deve ter pelo menos 6 caracteres.',
    'auth/user-not-found': 'Não existe nenhuma conta com este email.',
    'auth/wrong-password': 'A palavra-passe está incorreta.',
    'auth/invalid-credential': 'Email ou palavra-passe incorretos.',
    'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permite pop-ups para localhost.',
    'auth/cancelled-popup-request': 'Já existe uma janela de login Google aberta.',
    'auth/account-exists-with-different-credential': 'Já existe uma conta com este email usando outro método de entrada.',
    'auth/unauthorized-domain': 'Este domínio não está autorizado no Firebase Authentication.',
  };

  return messages[code] || fallback || 'Ocorreu um erro. Tenta novamente.';
}

async function ensureUserProfile(user, extra = {}) {
  if (!user?.uid) return false;

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);

    const profile = {
      uid: user.uid,
      name: extra.name || user.displayName || '',
      company: extra.company || '',
      email: user.email || '',
      photoURL: user.photoURL || '',
      plan: 'free',
      receiptsUsed: 0,
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        ...profile,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          name: extra.name || user.displayName || snap.data()?.name || '',
          email: user.email || snap.data()?.email || '',
          photoURL: user.photoURL || snap.data()?.photoURL || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    return true;
  } catch (error) {
    // IMPORTANTE: não bloquear login se o Firestore falhar/offline.
    // A conta já ficou autenticada no Firebase Auth; o perfil pode ser criado depois.
    console.warn('Perfil Firestore não foi criado/atualizado agora:', error?.code || error?.message || error);
    return false;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        ensureUserProfile(currentUser);
      }
    });

    return unsubscribe;
  }, []);

  async function login(email, password) {
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(result.user);
      ensureUserProfile(result.user);
      return result.user;
    } catch (error) {
      throw new Error(firebaseErrorMessage(error.code, error.message));
    }
  }

  async function register({ name, company, email, password }) {
    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);

      if (name) {
        await updateProfile(result.user, { displayName: name.trim() });
      }

      setUser(result.user);
      ensureUserProfile(result.user, {
        name: name?.trim(),
        company: company?.trim(),
      });

      return result.user;
    } catch (error) {
      throw new Error(firebaseErrorMessage(error.code, error.message));
    }
  }

  async function loginWithGoogle() {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setUser(result.user);
      ensureUserProfile(result.user);
      return result.user;
    } catch (error) {
      throw new Error(firebaseErrorMessage(error.code, error.message));
    }
  }

  async function resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(firebaseErrorMessage(error.code, error.message));
    }
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      loginWithGoogle,
      resetPassword,
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
