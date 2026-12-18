export {};

declare global {
  interface Window {
    agentVillageDesktop?: {
      app: {
        info(): Promise<{ name: string; version: string; platform: string; arch: string; packaged: boolean; userData: string; appData: string; backupDirectory: string; url?: string }>;
        quit(): Promise<{ accepted: boolean }>;
        notify(payload: { title?: string; body?: string }): Promise<{ supported: boolean }>;
      };
      files: {
        chooseFile(options?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<{ canceled: boolean; path?: string; token?: string }>;
        chooseDirectory(options?: { title?: string }): Promise<{ canceled: boolean; path?: string; token?: string }>;
        readSelectedFile(token: string): Promise<{ path: string; content: string }>;
        saveText(payload: { title?: string; suggestedName?: string; content: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<{ canceled: boolean; path?: string }>;
        openSelectedDirectory(token: string): Promise<{ path: string }>;
      };
      backups: {
        writeLatest(content: string): Promise<{ path: string; bytes: number; updatedAt: string }>;
        list(): Promise<Array<{ name: string; path: string; bytes: number; updatedAt: string }>>;
        openDirectory(): Promise<{ path: string }>;
      };
      window: {
        bounds(): Promise<{ x?: number; y?: number; width: number; height: number } | undefined>;
        saveBounds(bounds: { x?: number; y?: number; width: number; height: number }): Promise<unknown>;
      };
      onMenuAction(callback: (action: string) => void): () => void;
    };
  }
}
