type DemoOtpListener = (otp: string | null) => void;

const listeners = new Set<DemoOtpListener>();
let currentOtp: string | null = null;

export const demoOtpNotifier = {
  show(otp: string): void {
    const clean = otp.trim();
    if (!clean) return;
    currentOtp = clean;
    listeners.forEach((listener) => {
      try {
        listener(currentOtp);
      } catch {
        // Ignore subscriber errors
      }
    });
  },

  clear(): void {
    if (currentOtp === null) return;
    currentOtp = null;
    listeners.forEach((listener) => {
      try {
        listener(null);
      } catch {
        // Ignore subscriber errors
      }
    });
  },

  getCurrent(): string | null {
    return currentOtp;
  },

  subscribe(listener: DemoOtpListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
