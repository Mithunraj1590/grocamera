import { LocationData, formatDateTime } from "./geolocation";

/**
 * Add watermark to image with geolocation and date/time
 */
export async function addWatermarkToImage(
  imageFile: File,
  location: LocationData
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      reject(new Error("Could not get canvas context"));
      return;
    }

    img.onload = () => {
      // Set canvas size to match image
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw the original image
      ctx.drawImage(img, 0, 0);

      // Watermark settings
      const padding = 20;
      const fontSize = Math.max(16, img.width / 30); // Responsive font size
      const lineHeight = fontSize * 1.4;
      
      ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
      ctx.lineWidth = 2;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";

      // Prepare watermark text
      const dateTime = formatDateTime();
      const locationText = location.address 
        ? location.address 
        : `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
      
      const watermarkLines = [
        `📍 ${locationText}`,
        `🕐 ${dateTime}`,
      ];

      // Calculate text position (bottom left)
      const x = padding;
      let y = canvas.height - padding;

      // Draw watermark with shadow/outline effect
      watermarkLines.reverse().forEach((line) => {
        // Draw text outline (shadow)
        ctx.strokeText(line, x, y);
        // Draw text fill
        ctx.fillText(line, x, y);
        y -= lineHeight;
      });

      // Convert canvas to blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to create blob from canvas"));
          }
        },
        "image/jpeg",
        0.95 // Quality
      );
    };

    img.onerror = () => {
      reject(new Error("Failed to load image"));
    };

    // Load image from file
    img.src = URL.createObjectURL(imageFile);
  });
}

/**
 * Convert blob to File object
 */
export function blobToFile(blob: Blob, fileName: string): File {
  return new File([blob], fileName, { type: blob.type });
}

