import authService from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/response.js";
import { uploadToCloudinary } from "../utils/upload.js";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  return success(res, user, "User registered successfully");
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return success(res, result, "Login successful");
});

export const updateUser = asyncHandler(async (req, res) => {
  const avatarUrl = req.file
    ? await uploadToCloudinary(req.file, "avatars")
    : null;

  const updatedUser = await authService.updateUser(req.user.id, {
    ...req.body,
    avatar: avatarUrl,
  });

  return success(res, updatedUser, "User updated successfully");
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await authService.getUserById(req.params.id);
  return success(res, user, "User fetched successfully");
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await authService.getAllUsers();
  return success(res, users, "Users fetched successfully");
});

