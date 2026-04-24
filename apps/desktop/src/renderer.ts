let mediaRecorder: MediaRecorder | null = null;
let audioChunks: Blob[] = [];
let audioStream: MediaStream | null = null; // Track the stream so we can kill it

window.electronAPI.onStartRecording(async () => {
  try {
    // 1. Grab the microphone ONLY when recording starts
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(audioStream, { mimeType: "audio/webm" });

    mediaRecorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
      audioChunks = [];

      const arrayBuffer: ArrayBuffer = await audioBlob.arrayBuffer();
      window.electronAPI.sendAudioData(arrayBuffer);

      // 2. CRITICAL FIX: Kill the microphone tracks to release the headset
      if (audioStream) {
        audioStream.getTracks().forEach((track) => track.stop());
        audioStream = null;
      }
    };

    // Start recording immediately after getting permissions
    mediaRecorder.start();
  } catch (err: unknown) {
    console.error("Microphone access denied or failed:", err);
  }
});

window.electronAPI.onStopRecording(() => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    // The onstop event will fire, sending the data and releasing the mic
  }
});
