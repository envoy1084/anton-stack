// oxlint-disable promise/always-return
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { initWhisper, type WhisperContext } from "@fugood/whisper.node";

import {
  app,
  screen,
  BrowserWindow,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  type IpcMainEvent,
} from "electron";
import ffmpeg from "fluent-ffmpeg";

const __filename: string = fileURLToPath(import.meta.url);
const __dirname: string = path.dirname(__filename);

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

let tray: Tray | null = null;
let context: WhisperContext | null = null;
let overlayWindow: BrowserWindow | null = null;
let isRecording = false;

if (process.platform === "darwin") {
  app.dock?.hide();
}

app.whenReady().then(async () => {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);

  tray.setToolTip("Whisper Recorder");

  overlayWindow = new BrowserWindow({
    width: 200,
    height: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      // Note: In dist/, preload.js is compiled alongside main.js
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load HTML from the src folder since it isn't compiled by TS
  overlayWindow.loadFile(path.join(__dirname, "../src/index.html"));

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  overlayWindow.setPosition(Math.floor(width / 2 - 100), height - 100);
  overlayWindow.webContents.openDevTools({ mode: "detach" });

  globalShortcut.register("CommandOrControl+L", () => {
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  });

  context = await initWhisper(
    {
      filePath: "/Users/envoy1084/Projects/Anton/anton-stack/apps/desktop/ggml-small.bin",
      useGpu: true,
    },
    "default",
  );
});

function startRecording(): void {
  isRecording = true;
  overlayWindow?.show();
  overlayWindow?.webContents.send("start-recording");
}

function stopRecording(): void {
  isRecording = false;
  overlayWindow?.webContents.send("stop-recording");
  overlayWindow?.hide();
}

// Strongly typed IPC listener
ipcMain.on("audio-data", async (_event: IpcMainEvent, arrayBuffer: ArrayBuffer) => {
  console.log("Audio data received");
  const buffer = Buffer.from(arrayBuffer);
  const tempWebmPath: string = path.join(os.tmpdir(), "recording.webm");
  const tempWavPath: string = path.join(os.tmpdir(), "recording.wav");

  fs.writeFileSync(tempWebmPath, buffer);
  console.log("Converting audio to 16kHz WAV...");

  ffmpeg(tempWebmPath)
    .output(tempWavPath)
    .audioFrequency(16000)
    .audioChannels(1)
    .format("wav")
    .on("end", async () => {
      console.log("Conversion complete. Running Whisper...");
      if (!context) return;
      try {
        const { promise } = context.transcribeFile("audio1.wav", {
          language: "en",
        });

        const transcript = await promise;
        console.log("--- TRANSCRIPT ---");
        console.log(transcript);
        console.log("------------------");

        fs.unlinkSync(tempWebmPath);
        fs.unlinkSync(tempWavPath);
      } catch (error) {
        console.error("Whisper Error:", error);
      }
    })
    .on("error", (err: Error) => {
      console.error("FFmpeg Error:", err);
    })
    .run();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  context?.release();
});
