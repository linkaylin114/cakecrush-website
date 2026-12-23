/** Local stand-in for firebase/auth inside the Admin Portal: always "signed in", no password involved. */
const USER = { uid: 'local', email: 'local@cakecrush.test' };

export type User = typeof USER;
export function onAuthStateChanged(_auth: unknown, onUser: (user: User | null) => void) {
  const timer = setTimeout(() => onUser(USER));
  return () => clearTimeout(timer);
}
export const signOut = async () => location.assign('/tin-tuc');
export const signInWithEmailAndPassword = async () => {};
export const signInWithPopup = async () => {};
