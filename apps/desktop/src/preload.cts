import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type { IElectronAPI } from "./types.js";

const api: IElectronAPI = {
  onStartRecording: (callback: () => void) => {
    ipcRenderer.on("start-recording", (_event: IpcRendererEvent) => callback());
  },
  onStopRecording: (callback: () => void) => {
    ipcRenderer.on("stop-recording", (_event: IpcRendererEvent) => callback());
  },
  sendAudioData: (buffer: ArrayBuffer) => {
    ipcRenderer.send("audio-data", buffer);
  },
};

contextBridge.exposeInMainWorld("electronAPI", api);
