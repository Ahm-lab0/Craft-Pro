
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { v4 as uuidv4 } from 'uuid'; // Import uuid

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Converts an image File object into a Base64 encoded data URI.
 * @param file The image File object.
 * @returns A promise that resolves with the data URI string.
 */
export function convertImageToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      return reject(new Error('File is not an image.'));
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        return reject(new Error('Failed to read file as data URI.'));
      }
      resolve(reader.result);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generates a secure random string suitable for use as a public token.
 * Uses UUID v4 for randomness.
 * @param length The desired length of the token (default: 32). UUID provides enough randomness.
 * @returns A random string.
 */
export function generatePublicToken(length: number = 32): string {
   // Using UUID v4 is generally strong enough for unique tokens.
   // Remove hyphens and take a substring if a specific length is strictly needed,
   // but UUID itself is recommended for uniqueness.
   const token = uuidv4().replace(/-/g, '');
   return token.substring(0, length); // Adjust length if needed, but full UUID is better
}
