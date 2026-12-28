import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { env } from "../config/env.js";
import AppError from "../utils/appError.js";
import { buildUpdateClauses } from "../utils/helpers.js";

const DEFAULT_AVATAR =
  "https://cdn.pixabay.com/photo/2023/02/18/11/00/icon-7797704_640.png";

const USER_PUBLIC_FIELDS =
  "id, username, email, phone_number, role, avatar, created_at, updated_at";

const register = async ({ username, email, password, role }) => {
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email,
  ]);
  if (existing.rowCount > 0) {
    throw new AppError("Email đã được sử dụng", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (username, email, password, role, avatar)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, username, email, role, avatar`,
    [username, email, hashedPassword, role, DEFAULT_AVATAR]
  );

  return result.rows[0];
};

const login = async ({ email, password }) => {
  const result = await pool.query(
    "SELECT id, username, email, password, role FROM users WHERE email = $1",
    [email]
  );
  if (result.rowCount === 0) {
    throw new AppError("Email không tồn tại", 401);
  }

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError("Password không đúng", 401);
  }

  const payload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  return { token, user: payload };
};

const updateUser = async (userId, { username, email, avatar, phone_number }) => {
  const existing = await pool.query(
    "SELECT id, email FROM users WHERE id = $1",
    [userId]
  );
  if (existing.rowCount === 0) {
    throw new AppError("User không tồn tại", 404);
  }

  if (email && email !== existing.rows[0].email) {
    const emailTaken = await pool.query(
      "SELECT id FROM users WHERE email = $1 AND id != $2",
      [email, userId]
    );
    if (emailTaken.rowCount > 0) {
      throw new AppError("Email đã được sử dụng", 409);
    }
  }

  const { clauses, values } = buildUpdateClauses(
    { username, email, phone_number, avatar },
    { skipFalsy: true }
  );

  if (clauses.length === 0) {
    throw new AppError("No fields to update", 400);
  }

  values.push(userId);
  const result = await pool.query(
    `UPDATE users
     SET ${clauses.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length}
     RETURNING ${USER_PUBLIC_FIELDS}`,
    values
  );

  return result.rows[0];
};

const getUserById = async (userId) => {
  const result = await pool.query(
    `SELECT ${USER_PUBLIC_FIELDS} FROM users WHERE id = $1`,
    [userId]
  );
  if (result.rowCount === 0) {
    throw new AppError("User không tồn tại", 404);
  }
  return result.rows[0];
};

const getAllUsers = async () => {
  const result = await pool.query(
    `SELECT ${USER_PUBLIC_FIELDS}
     FROM users
     WHERE role IN ('teacher', 'student')
     ORDER BY created_at DESC`
  );
  return result.rows;
};

export default { register, login, updateUser, getUserById, getAllUsers };

