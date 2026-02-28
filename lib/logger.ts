const isDev = import.meta.env.DEV;

export const log = (...args: unknown[]): void => {
  if (isDev) {
    console.log(...args);
  }
};
