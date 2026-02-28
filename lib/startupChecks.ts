export const runStartupChecks = async (): Promise<void> => {
  if (!('indexedDB' in window)) {
    throw new Error('Browser not supported');
  }

  const storage = navigator.storage;
  if (storage?.estimate) {
    const estimate = await storage.estimate();
    if ((estimate.quota || 0) < 50_000_000) {
      console.warn('Low storage environment');
    }
  }
};
