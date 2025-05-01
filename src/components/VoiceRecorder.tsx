'use client';

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button'; // Import ShadCN Button
import { Mic, MicOff, Loader2, AlertCircle } from 'lucide-react'; // Import icons
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components

export default function VoiceRecorder({ onRecordingComplete }: { onRecordingComplete: (audioBlob: Blob | null) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // Keep loading for stopping indication
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null); // Keep track of the stream

  // Function to safely stop media tracks
  const stopMediaTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null; // Clear the ref
      console.log("Media stream tracks stopped.");
    }
  }, []);

  const startRecording = async () => {
    setError(null);
    audioChunksRef.current = [];
    setIsLoading(false); // Ensure loading is off when starting

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Media Devices API not supported in this browser.");
      return;
    }

    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = { mimeType: 'audio/webm' }; // Prioritize webm
      let recorder: MediaRecorder;

       try {
         recorder = new MediaRecorder(streamRef.current, options);
       } catch (e) {
         console.warn("WebM mimeType not supported, trying default");
         recorder = new MediaRecorder(streamRef.current);
       }

       mediaRecorderRef.current = recorder;

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        setIsLoading(true); // Show loading while blob is created/passed
        console.log("Recording stopped. Creating Blob...");
        if (audioChunksRef.current.length === 0) {
             console.warn("No audio chunks recorded.");
             setError("No audio was recorded. Please try again.");
             setIsLoading(false);
             stopMediaTracks(); // Clean up stream
             onRecordingComplete(null); // Notify parent that no blob is available
             return;
        }

        const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = []; // Clear chunks after creating blob

        console.log(`Audio Blob created (${mimeType}, size: ${audioBlob.size}). Passing to parent.`);
        onRecordingComplete(audioBlob); // Pass the blob to the parent component

        // Reset state after passing blob
        setIsLoading(false);
        stopMediaTracks(); // Clean up stream tracks
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      console.log("Recording started...");

    } catch (err: any) {
      console.error('Error accessing microphone or starting recording:', err);
      let errorMessage = `Could not access microphone: ${err.message}. Please ensure permission is granted.`;
      if (err.name === 'NotAllowedError') {
          errorMessage = 'Microphone access denied. Please grant permission in your browser settings.';
      } else if (err.name === 'NotFoundError') {
          errorMessage = 'No microphone found. Please ensure a microphone is connected and enabled.';
      }
      setError(errorMessage);
      setIsRecording(false);
      stopMediaTracks(); // Clean up if stream was partially obtained
      onRecordingComplete(null); // Notify parent of failure
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop(); // This triggers the onstop event handler
      console.log("Stop recording requested.");
    }
    // Don't set isRecording=false here, let onstop handle it
    setIsLoading(true); // Show loading while stopping and processing
    setIsRecording(false); // Update UI immediately
  };

  // Cleanup effect on component unmount
  React.useEffect(() => {
    return () => {
      stopMediaTracks();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
      }
    };
  }, [stopMediaTracks]);


  return (
    <div className="space-y-3 flex flex-col items-start">
       <Button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isLoading} // Disable button while processing stop/start
          variant={isRecording ? "destructive" : "default"}
          className={`flex items-center gap-2 w-full justify-center ${isRecording ? '' : 'bg-accent hover:bg-accent/90 text-accent-foreground'} disabled:opacity-70`}
          size="lg"
        >
          {isRecording ? (
            <>
              <MicOff className="h-5 w-5" /> Stop Recording
            </>
          ) : isLoading ? (
             <>
               <Loader2 className="h-5 w-5 animate-spin" />
                Processing... {/* Indicate stop processing */}
             </>
           ) : (
            <>
              <Mic className="h-5 w-5" /> Start Voice Input
            </>
          )}
        </Button>
      {error && (
        <Alert variant="destructive" className="w-full">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
