'use client';

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button'; // Import ShadCN Button
import { Mic, MicOff, Loader2, AlertCircle } from 'lucide-react'; // Import icons

export default function VoiceRecorder({ onTranscribe }: { onTranscribe: (text: string) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // Loading state for transcription API call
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
         // Fallback to default mimeType if webm is not supported
         recorder = new MediaRecorder(streamRef.current);
       }

       mediaRecorderRef.current = recorder;

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        console.log("Recording stopped. Processing chunks...");
        if (audioChunksRef.current.length === 0) {
             console.warn("No audio chunks recorded.");
             setError("No audio was recorded. Please try again.");
             setIsLoading(false);
             stopMediaTracks(); // Clean up stream
             return;
        }

        setIsLoading(true); // Indicate processing started
        // Use the actual mimeType if available, fallback to webm
        const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const formData = new FormData();
        // Use a filename that includes the extension derived from mimeType if possible
        const filename = `recording.${mimeType.split('/')[1] || 'webm'}`;
        formData.append('audio', audioBlob, filename);
        audioChunksRef.current = []; // Clear chunks after creating blob

        try {
          console.log(`Sending audio blob (${filename}, size: ${audioBlob.size}) to /api/voice-to-text...`);
          const res = await fetch('/api/voice-to-text', {
            method: 'POST',
            body: formData,
          });

          if (!res.ok) {
              const errorBody = await res.text(); // Get error details from response
              console.error('API Error Response:', errorBody);
              throw new Error(`Transcription service failed: ${res.statusText} - ${errorBody}`);
          }

          const data = await res.json();
           if (data.error) {
              console.error('API returned error:', data.error);
              throw new Error(data.error.details || data.error);
           }

          console.log("Transcription successful:", data.text);
          onTranscribe(data.text || ''); // Pass transcribed text

        } catch (apiError: any) {
          console.error('Transcription API Error:', apiError);
          setError(`Transcription failed: ${apiError.message}`);
          onTranscribe(''); // Clear transcription on error
        } finally {
          setIsLoading(false); // Stop loading indicator
          stopMediaTracks(); // Clean up stream tracks
        }
      };

      // Start recording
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
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop(); // This triggers the onstop event handler
      console.log("Stop recording requested.");
      // Stream tracks are stopped in the 'onstop' handler
    }
    setIsRecording(false);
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
          disabled={isLoading}
          variant={isRecording ? "destructive" : "default"} // Use destructive variant when recording
          className={`flex items-center gap-2 w-full justify-center ${isRecording ? '' : 'bg-accent hover:bg-accent/90 text-accent-foreground'} disabled:opacity-70`}
          size="lg"
        >
          {isLoading ? (
             <>
               <Loader2 className="h-5 w-5 animate-spin" />
                Processing Audio...
             </>
          ) : isRecording ? (
            <>
              <MicOff className="h-5 w-5" /> Stop Recording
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
