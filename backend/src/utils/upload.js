import path from "path";
import { v4 as uuidv4 } from "uuid";
import cloudinary from "../config/cloudinary.js";

const getUploadOptions = (file, folder) => {
  const ext = path.extname(file.originalname);
  const baseName = path
    .basename(file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const mime = file.mimetype || "";

  if (mime.startsWith("image/")) {
    return {
      folder: `vitistudy/${folder}`,
      resource_type: "image",
      public_id: `${uuidv4()}-${baseName}`,
    };
  }

  if (mime.startsWith("video/")) {
    return {
      folder: `vitistudy/${folder}`,
      resource_type: "video",
      public_id: `${uuidv4()}-${baseName}`,
    };
  }

  return {
    folder: `vitistudy/${folder}`,
    resource_type: "raw",
    public_id: `${uuidv4()}-${baseName}${ext}`,
  };
};

/**
 * Upload a multer memory file buffer to Cloudinary and return its secure URL.
 */
export const uploadToCloudinary = (file, folder = "images") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      getUploadOptions(file, folder),
      (err, result) => {
        if (err) return reject(err);
        resolve(result.secure_url);
      }
    );

    uploadStream.end(file.buffer);
  });
};

