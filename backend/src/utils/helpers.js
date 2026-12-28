import AppError from "./appError.js";

/**
 * Parse a value into a positive integer or throw a 400 AppError.
 */
export const parsePositiveInt = (value, label = "ID") => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return parsed;
};

/**
 * Group an array of objects by a key selector into a Map.
 */
export const groupBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(item);
  }
  return map;
};

/**
 * Strip optional markdown code fences (```json ... ```) and parse JSON safely.
 */
export const parseJsonFromAI = (rawText) => {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
};

/**
 * Build parameterized SET clauses for dynamic UPDATE queries.
 * Only keys with defined values (not undefined, and optionally not null/empty) are included.
 */
export const buildUpdateClauses = (entries, { skipFalsy = false } = {}) => {
  const clauses = [];
  const values = [];

  for (const [column, value] of Object.entries(entries)) {
    const shouldSkip = skipFalsy ? !value : value === undefined || value === null;
    if (shouldSkip) continue;

    values.push(value);
    clauses.push(`${column} = $${values.length}`);
  }

  return { clauses, values };
};

/**
 * Verify that a teacher user exists and has role "teacher".
 */
export const assertTeacherExists = async (dbClient, teacherId) => {
  const result = await dbClient.query(
    `SELECT id, username, role FROM users WHERE id = $1`,
    [teacherId]
  );

  if (result.rowCount === 0) {
    throw new AppError("Giáo viên không tồn tại", 404);
  }

  if (result.rows[0].role !== "teacher") {
    throw new AppError("User này không phải là giáo viên", 400);
  }

  return result.rows[0];
};

