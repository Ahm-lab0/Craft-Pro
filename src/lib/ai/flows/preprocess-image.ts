// lib/ai/flows/preprocess-image.ts
'use server'; // Mark this for server-side execution

import sharp from 'sharp';

/**
 * Preprocesses an image (provided as a base64 data URI) for potentially better OCR results.
 * Converts the image to grayscale and normalizes it.
 *
 * @param base64ImageDataUri The image data URI (e.g., "data:image/jpeg;base64,...").
 * @returns A promise that resolves to the preprocessed image as a base64 data URI (PNG format), or null if an error occurs.
 * @throws {Error} If the input is not a valid data URI or if processing fails.
 */
export async function preprocessImage(base64ImageDataUri: string): Promise<string | null> {
  if (!base64ImageDataUri || !base64ImageDataUri.startsWith('data:image/')) {
    console.error('Invalid input: Input must be a base64 image data URI.');
    // Depending on requirements, you might return null or throw an error
    // throw new Error('Invalid input: Must be a base64 image data URI.');
     return null;
  }

  try {
    // Extract base64 data and determine format (optional, sharp often infers)
    const parts = base64ImageDataUri.match(/^data:image\/([a-zA-Z+]+);base64,(.*)$/);
    if (!parts || parts.length !== 3) {
      throw new Error('Could not parse base64 data URI.');
    }
    const base64Data = parts[2];
    // const imageFormat = parts[1]; // e.g., 'jpeg', 'png'

    // Decode base64 string to buffer
    const imageBuffer = Buffer.from(base64Data, 'base64');

    // Process the image using sharp
    const processedBuffer = await sharp(imageBuffer)
      .grayscale() // Convert to grayscale
      .normalize() // Enhance contrast
      // .threshold(128) // Optional: Binarize the image (adjust threshold as needed)
      // .sharpen() // Optional: Sharpen the image
      .png() // Output as PNG (often good for OCR)
      .toBuffer();

    // Convert the processed buffer back to a base64 data URI
    const processedDataUri = `data:image/png;base64,${processedBuffer.toString('base64')}`;

    console.log("Image preprocessed successfully.");
    return processedDataUri;

  } catch (error: any) {
    console.error('Error during image preprocessing:', error);
    return null; // Return null on error
  }
}

// --- Example Usage ---
/*
import { preprocessImage } from './preprocess-image';

async function handleImageUpload(file: File) {
  const reader = new FileReader();
  reader.onload = async (e) => {
    const originalDataUri = e.target?.result as string;
    if (originalDataUri) {
      const processedDataUri = await preprocessImage(originalDataUri);
      if (processedDataUri) {
        console.log('Processed Image Data URI:', processedDataUri);
        // Use the processedDataUri for OCR or display
      } else {
        console.error('Image preprocessing failed.');
      }
    }
  };
  reader.readAsDataURL(file);
}
*/
