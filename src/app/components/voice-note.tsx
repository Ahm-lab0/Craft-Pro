
"use client";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Save } from "lucide-react";
import React, { useEffect } from "react"; // Import React
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { db, auth } from "@/lib/firebase/config"; // Import Firebase config
import { collection, addDoc } from 'firebase/firestore'; // Import Firestore functions
import { useToast } from "@/hooks/use-toast"; // Import useToast for feedback

// Note: This component requires the 'react-speech-recognition' package.
// Install it if you haven't: pnpm add react-speech-recognition @types/react-speech-recognition

export function VoiceNoteButton({ estimateId }: { estimateId: string }) {
  const { toast } = useToast();
  const {
    transcript,
    resetTranscript,
    listening, // Check if currently listening
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable
  } = useSpeechRecognition();

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      console.error("Browser doesn't support speech recognition.");
      toast({
        title: "Compatibility Issue",
        description: "Your browser does not support speech recognition.",
        variant: "destructive",
      });
    } else if (!isMicrophoneAvailable) {
       console.error("Microphone not available.");
       toast({
        title: "Microphone Issue",
        description: "Could not access the microphone. Please check permissions and connection.",
        variant: "destructive",
      });
    }
  }, [browserSupportsSpeechRecognition, isMicrophoneAvailable, toast]);

  const startRecording = () => {
    if (!listening) {
      // Reset transcript before starting a new recording session
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true, language: 'en-US' }); // Specify language if needed
       toast({ title: "Recording Started", description: "Speak into your microphone." });
    }
  };

  const stopRecording = () => {
     if (listening) {
        SpeechRecognition.stopListening();
        toast({ title: "Recording Stopped"});
     }
  };

  const saveNote = async () => {
    if (!transcript.trim()) {
      toast({ title: "Cannot Save Empty Note", description: "Please record something before saving.", variant: "default" });
      return;
    }
    if (!auth?.currentUser) {
        toast({ title: "Authentication Error", description: "You must be logged in to save notes.", variant: "destructive" });
        return;
    }
     if (!db) {
        toast({ title: "Database Error", description: "Cannot connect to the database.", variant: "destructive" });
        return;
    }

    stopRecording(); // Ensure recording is stopped before saving

    try {
      // Construct the Firestore path correctly
      const notesCollectionRef = collection(db, "users", auth.currentUser.uid, "estimates", estimateId, "voiceNotes");

      await addDoc(notesCollectionRef, {
        text: transcript,
        createdAt: new Date(), // Use server timestamp if preferred: serverTimestamp()
        userId: auth.currentUser.uid // Redundant if using user-specific path, but good practice
      });

      toast({ title: "Note Saved", description: "Your voice note has been saved successfully." });
      resetTranscript(); // Clear the transcript after successful save
    } catch (error: any) {
      console.error("Error saving note:", error);
      toast({
        title: "Save Failed",
        description: `Could not save the note: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  // Don't render the component if speech recognition is not supported or mic not available
  if (!browserSupportsSpeechRecognition || !isMicrophoneAvailable) {
     // Optionally return a message instead of null
     // return <p className="text-destructive text-sm">Speech recognition or microphone not available.</p>;
    return null;
  }

  return (
    <div className="space-y-4 p-4 border rounded-md shadow-sm bg-card">
        <h3 className="text-md font-semibold text-card-foreground">Add Voice Note</h3>
        <Textarea
            value={transcript}
            readOnly // Transcript is controlled by the hook
            placeholder={listening ? "Listening..." : "Click the microphone to start recording..."}
            className="min-h-[100px] bg-background"
            aria-live="polite" // Announce changes for screen readers
        />
        <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={startRecording} disabled={listening}>
            <Mic className="mr-2 h-4 w-4" /> Start Recording
            </Button>
            <Button variant="secondary" onClick={stopRecording} disabled={!listening}>
            Stop Recording
            </Button>
            <Button onClick={saveNote} disabled={listening || !transcript.trim()}>
            <Save className="mr-2 h-4 w-4" /> Save Note
            </Button>
        </div>
    </div>
  );
}
