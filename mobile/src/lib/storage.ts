import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { JoinedProject, ProjectBundle } from './types';

const KEYS = {
  deviceKey: 'classidy:deviceKey',
  name: 'classidy:displayName',
  projects: 'classidy:projects',
  bundle: (code: string) => `classidy:bundle:${code}`,
};

/**
 * A random secret that identifies this device to the API instead of an account.
 * Only its hash is stored on the server.
 */
export async function getDeviceKey(): Promise<string> {
  const existing = await AsyncStorage.getItem(KEYS.deviceKey);
  if (existing) return existing;
  const key = `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replace(/-/g, '');
  await AsyncStorage.setItem(KEYS.deviceKey, key);
  return key;
}

export async function getDisplayName(): Promise<string> {
  return (await AsyncStorage.getItem(KEYS.name)) ?? '';
}

export async function setDisplayName(name: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.name, name.trim());
}

export async function getJoinedProjects(): Promise<JoinedProject[]> {
  const raw = await AsyncStorage.getItem(KEYS.projects);
  try {
    return raw ? (JSON.parse(raw) as JoinedProject[]) : [];
  } catch {
    return [];
  }
}

export async function saveJoinedProjects(list: JoinedProject[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.projects, JSON.stringify(list));
}

export async function getCachedBundle(code: string): Promise<ProjectBundle | null> {
  const raw = await AsyncStorage.getItem(KEYS.bundle(code));
  try {
    return raw ? (JSON.parse(raw) as ProjectBundle) : null;
  } catch {
    return null;
  }
}

export async function cacheBundle(bundle: ProjectBundle): Promise<void> {
  await AsyncStorage.setItem(KEYS.bundle(bundle.project.code), JSON.stringify(bundle));
}

export async function forgetBundle(code: string): Promise<void> {
  await AsyncStorage.removeItem(KEYS.bundle(code));
}
