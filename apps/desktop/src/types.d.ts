export interface IElectronAPI {
  onStartRecording: (callback: () => void) => void;
  onStopRecording: (callback: () => void) => void;
  sendAudioData: (buffer: ArrayBuffer) => void;
}

// Augment the global Window object for the renderer
declare global {
  interface Window {
    electronAPI: IElectronAPI;
  }
}
