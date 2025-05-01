'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button'; // Import ShadCN Button
import { Mic, MicOff } from 'lucide-react'; // Import icons

export default function VoiceRecorder({ onTranscribe }: { onTranscribe: (text: string) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // Add loading state for transcription
  const [error, setError] = useState<string | null>(null); // Add error state
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]); // Use ref to accumulate chunks

  const startRecording = async () => {
    setError(null); // Clear previous errors
    audioChunksRef.current = []; // Reset chunks
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Ensure mediaRecorderRef.current is set only once per start
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
         mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' }); // Specify mimeType if possible

         mediaRecorderRef.current.ondataavailable = (event) => {
           if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
           }
         };

         mediaRecorderRef.current.onstop = async () => {
           setIsLoading(true); // Start loading indicator
           const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
           const formData = new FormData();
           formData.append('audio', audioBlob, 'recording.webm');

           try {
             // --- Replace with actual API call ---
             // This is a placeholder API endpoint. You'll need to create this.
             console.log("Sending audio blob to /api/voice-to-text (placeholder)...");
             // const res = await fetch('/api/voice-to-text', {
             //   method: 'POST',
             //   body: formData,
             // });

             // if (!res.ok) {
             //   throw new Error(`API Error: ${res.statusText}`);
             // }

             // const data = await res.json();
             // if (data.error) {
             //    throw new Error(data.error);
             // }
             // console.log("Transcription response:", data);
             // onTranscribe(data.text || ''); // Pass transcribed text or empty string

             // --- Placeholder Logic ---
              await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API call delay
              const simulatedText = "This is a simulated transcription of the recorded audio.";
              console.log("Simulated transcription:", simulatedText);
              onTranscribe(simulatedText);
             // --- End Placeholder Logic ---

           } catch (apiError: any) {
             console.error('Transcription API Error:', apiError);
             setError(`Transcription failed: ${apiError.message}`);
             onTranscribe(''); // Clear transcription on error
           } finally {
             setIsLoading(false); // Stop loading indicator
             // Clean up the stream tracks
             stream.getTracks().forEach(track => track.stop());
           }
         };
       }
        // Start recording
        mediaRecorderRef.current.start();
        setIsRecording(true);

    } catch (err: any) {
      console.error('Error accessing microphone:', err);
       setError(`Could not access microphone: ${err.message}. Please ensure permission is granted.`);
      setIsRecording(false); // Ensure recording state is false on error
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop(); // This triggers the onstop event
    }
    setIsRecording(false);
     // Stream tracks are stopped in the 'onstop' handler after processing
  };

  return (
    <div className="space-y-2 flex flex-col items-start">
       <Button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isLoading} // Disable button while transcribing
          variant={isRecording ? "destructive" : "outline"} // Use destructive variant when recording
          className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-accent-foreground disabled:opacity-70"
        >
          {isLoading ? (
             <>
               <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Transcribing...
             </>
          ) : isRecording ? (
            <>
              <MicOff className="h-4 w-4 mr-1" /> Stop Recording
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 mr-1" /> Start Voice Input
            </>
          )}
        </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
