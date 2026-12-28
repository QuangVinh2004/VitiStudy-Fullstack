import multer from "multer";

const storage = multer.memoryStorage();

const createUploader = (maxSizeMB) =>
  multer({
    storage,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  });

export const uploadImage = createUploader(5);
export const uploadLessonMedia = createUploader(500);

