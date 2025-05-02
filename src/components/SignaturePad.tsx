
'use client';
import React, { useRef, useEffect, useState } from 'react';
import { Button } from './ui/button'; // Assuming ShadCN Button
import { Eraser, Save } from 'lucide-react';

interface SignaturePadProps {
  onSave: (dataUrl: string) => void;
  width?: number;
  height?: number;
  backgroundColor?: string; // Allow setting background color via prop
  penColor?: string;
  penWidth?: number;
}

export default function SignaturePad({
  onSave,
  width = 300,
  height = 150,
  backgroundColor = 'hsl(var(--input))', // Default to input background HSL variable
  penColor = 'hsl(var(--foreground))', // Default to foreground HSL variable
  penWidth = 2,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true); // Track if canvas has drawing

  // Function to get mouse/touch position relative to canvas
  const getPosition = (event: MouseEvent | TouchEvent): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    let clientX, clientY;
    if (event instanceof MouseEvent) {
      clientX = event.clientX;
      clientY = event.clientY;
    } else if (event.touches && event.touches.length > 0) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else {
      return null; // Should not happen in drawing events
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  // Start drawing
  const startDrawing = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
     event.preventDefault(); // Prevent scrolling on touch devices
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pos = getPosition(event.nativeEvent);
    if (!ctx || !pos) return;

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  // Draw
  const draw = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
     event.preventDefault(); // Prevent scrolling on touch devices
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pos = getPosition(event.nativeEvent);
    if (!ctx || !pos) return;

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setIsEmpty(false); // Mark canvas as not empty once drawing starts
  };

  // Stop drawing
  const stopDrawing = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
     event.preventDefault(); // Prevent scrolling on touch devices
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    if (isDrawing) {
        ctx.closePath();
        setIsDrawing(false);
    }
  };

  // Clear the canvas
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      // Re-apply background color if needed
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg').trim() || backgroundColor;
      ctx.fillRect(0, 0, width, height);
       setIsEmpty(true); // Mark canvas as empty
    }
  };

  // Save the signature
  const handleSave = () => {
    const canvas = canvasRef.current;
    if (canvas && !isEmpty) { // Only save if not empty
      const dataUrl = canvas.toDataURL('image/png'); // Save as PNG
      onSave(dataUrl);
      // Optionally clear after saving:
      // clearCanvas();
    } else {
       // Optionally notify user that signature is empty
       console.warn("Attempted to save an empty signature.");
       // You could use a toast notification here
    }
  };

  // Initialize canvas on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Get computed styles for colors to respect themes
       const computedBgColor = getComputedStyle(document.documentElement).getPropertyValue(backgroundColor.startsWith('hsl') ? '--input' : backgroundColor).trim();
       const computedPenColor = getComputedStyle(document.documentElement).getPropertyValue(penColor.startsWith('hsl') ? '--foreground' : penColor).trim();

      // Set canvas context properties
      canvas.width = width * (window.devicePixelRatio || 1); // Adjust for device pixel ratio
      canvas.height = height * (window.devicePixelRatio || 1);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1); // Scale context

      ctx.fillStyle = computedBgColor || 'white'; // Fallback to white
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = computedPenColor || 'black'; // Fallback to black
      ctx.lineWidth = penWidth;
      ctx.lineCap = 'round'; // Makes lines smoother
      ctx.lineJoin = 'round';
    }
  }, [width, height, backgroundColor, penColor, penWidth]);

  return (
    <div className="flex flex-col items-center space-y-2">
      <canvas
        ref={canvasRef}
        // Width and height are set in useEffect to handle devicePixelRatio
        className="border border-input rounded-md cursor-crosshair touch-none bg-[var(--canvas-bg)]" // Use CSS variable for background
        style={{ '--canvas-bg': backgroundColor } as React.CSSProperties} // Pass HSL variable or direct color
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing} // Stop drawing if mouse leaves canvas
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        onTouchCancel={stopDrawing} // Handle touch cancel
      />
      <div className="flex gap-2">
        <Button variant="outline" onClick={clearCanvas} size="sm">
           <Eraser className="mr-1 h-4 w-4" /> Clear
        </Button>
        {/* Save button is currently internal, remove if parent controls save */}
        {/* <Button onClick={handleSave} size="sm" disabled={isEmpty}>
           <Save className="mr-1 h-4 w-4" /> Save Signature
        </Button> */}
      </div>
    </div>
  );
}
