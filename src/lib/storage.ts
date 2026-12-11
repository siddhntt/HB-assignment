import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * SecureStore enforces a 2048-byte limit per key on some native devices.
 * Supabase JWT sessions can exceed 2048 bytes, so we transparently chunk
 * payloads on native platforms while using Web Storage on browsers.
 */
const CHUNK_SIZE = 1800;
const CHUNK_COUNT_SUFFIX = '__chunks';

const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function setNativeItem(key: string, value: string): Promise<void> {
  await removeNativeItem(key);

  if (value.length <= CHUNK_SIZE) {
    await SecureStore.setItemAsync(key, value);
    return;
  }

  const chunkCount = Math.ceil(value.length / CHUNK_SIZE);
  for (let index = 0; index < chunkCount; index += 1) {
    const chunk = value.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE);
    await SecureStore.setItemAsync(`${key}__${index}`, chunk);
  }
  await SecureStore.setItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`, String(chunkCount));
}

async function getNativeItem(key: string): Promise<string | null> {
  const chunkCountRaw = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  if (!chunkCountRaw) {
    return SecureStore.getItemAsync(key);
  }

  const chunkCount = Number.parseInt(chunkCountRaw, 10);
  if (!Number.isFinite(chunkCount) || chunkCount <= 0) {
    return null;
  }

  const chunks: string[] = [];
  for (let index = 0; index < chunkCount; index += 1) {
    const chunk = await SecureStore.getItemAsync(`${key}__${index}`);
    if (chunk === null) {
      return null;
    }
    chunks.push(chunk);
  }

  return chunks.join('');
}

async function removeNativeItem(key: string): Promise<void> {
  const chunkCountRaw = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  if (chunkCountRaw) {
    const chunkCount = Number.parseInt(chunkCountRaw, 10);
    if (Number.isFinite(chunkCount) && chunkCount > 0) {
      for (let index = 0; index < chunkCount; index += 1) {
        await SecureStore.deleteItemAsync(`${key}__${index}`);
      }
    }
    await SecureStore.deleteItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
  }

  await SecureStore.deleteItemAsync(key);
}

export const crossPlatformStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      return storage ? storage.getItem(key) : (memoryFallback.get(key) ?? null);
    }

    return getNativeItem(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (storage) {
        storage.setItem(key, value);
      } else {
        memoryFallback.set(key, value);
      }
      return;
    }

    await setNativeItem(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (storage) {
        storage.removeItem(key);
      } else {
        memoryFallback.delete(key);
      }
      return;
    }

    await removeNativeItem(key);
  },
};
