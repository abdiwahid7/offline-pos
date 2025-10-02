// TypeScript declaration for window.electron (preload API)
declare interface Window {
  electron: {
    invoke: (channel: string, ...args: any[]) => Promise<any>;
    // Add more methods if your preload exposes them
  };
}

declare let window: Window;
