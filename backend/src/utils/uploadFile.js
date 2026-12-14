import path from "path";
import { v4 as uuidv4 } from "uuid";
import cloudinary from "../config/cloudinary.js";

/**
 * Upload a multer memory file buffer to Cloudinary and return its secure URL.
 */
export const uploadFile = (file, folder = "images") => {
  return new Promise((resolve, reject) => {
    const ext = path.extname(file.originalname);
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_");

    const mime = file.mimetype || "";
    let resourceType = "raw";
    let publicId = `${uuidv4()}-${baseName}${ext}`;

    if (mime.startsWith("image/")) {
      resourceType = "image";
      publicId = `${uuidv4()}-${baseName}`;
    } else if (mime.startsWith("video/")) {
      resourceType = "video";
      publicId = `${uuidv4()}-${baseName}`;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `vitistudy/${folder}`,
        resource_type: resourceType,
        public_id: publicId,
      },
      (err, result) => {
        if (err) return reject(err);
        resolve(result.secure_url);
      }
    );

    uploadStream.end(file.buffer);
  });
};

// Alias kept for existing controller imports
export const uploadToGCS = uploadFile;
