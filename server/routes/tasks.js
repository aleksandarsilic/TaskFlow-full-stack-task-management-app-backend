import { Router } from 'express';
import { db, rowToTask } from '../db.js';

export const tasksRouter = Router();

const STATUSES = new Set(['todo', 'in_progress', 'done']);
const PRIORITIES = new Set(['low', 'medium', 'high']);
const SORTS = {
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  due: 'due_date IS NULL, due_date ASC, id DESC',
  priority: "CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, id DESC",
  title: 'title COLLATE NOCASE ASC',
};

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanString(value, field, max, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new ApiError(400, `"${field}" is required.`);
    return undefined;
  }
  if (typeof value !== 'string') throw new ApiError(400, `"${field}" must be a string.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ApiError(400, `"${field}" cannot be empty.`);
  if (trimmed.length > max) throw new ApiError(400, `"${field}" must be at most ${max} characters.`);
  return trimmed;
}

function validatePayload(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const data = {};
  const requireField = (field) => !partial && body[field] === undefined;

  const title = cleanString(body.title, 'title', 200, { required: requireField('title') });
  if (title !== undefined) data.title = title;

  const description = cleanString(body.description, 'description', 2000);
  if (description !== undefined) data.description = description;
  else if (!partial) data.description = '';

  const category = cleanString(body.category, 'category', 50);
  if (category !== undefined) data.category = category;
  else if (!partial) data.category = 'General';

  if (body.status !== undefined || !partial) {
    const status = body.status === undefined ? 'todo' : body.status;
    if (!STATUSES.has(status)) throw new ApiError(400, '"status" must be todo, in_progress or done.');
    data.status = status;
  }

  if (body.priority !== undefined || !partial) {
    const priority = body.priority === undefined ? 'medium' : body.priority;
    if (!PRIORITIES.has(priority)) throw new ApiError(400, '"priority" must be low, medium or high.');
    data.priority = priority;
  }

  if (body.dueDate !== undefined || !partial) {
    const dueDate = body.dueDate === undefined || body.dueDate === '' ? null : body.dueDate;
    if (dueDate !== null && (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate))) {
      throw new ApiError(400, '"dueDate" must be in YYYY-MM-DD format.');
    }
    if (dueDate !== null && Number.isNaN(Date.parse(`${dueDate}T00:00:00Z`))) {
      throw new ApiError(400, '"dueDate" is not a valid date.');
    }
    data.due_date = dueDate;
  }

  if (!partial && Object.keys(data).length === 0) throw new ApiError(400, 'No task data provided.');
  return data;
}

function getTask(id) {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!row) throw new ApiError(404, 'Task not found.');
  return row;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'Invalid task id.');
  return id;
}

// GET /api/tasks — list, search, filter and sort
tasksRouter.get('/', (req, res) => {
  const clauses = [];
  const values = [];

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    clauses.push("(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')");
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    values.push(pattern, pattern, pattern);
  }
  if (STATUSES.has(req.query.status)) {
    clauses.push('status = ?');
    values.push(req.query.status);
  }
  if (PRIORITIES.has(req.query.priority)) {
    clauses.push('priority = ?');
    values.push(req.query.priority);
  }
  if (typeof req.query.category === 'string' && req.query.category.trim()) {
    clauses.push('category = ?');
    values.push(req.query.category.trim());
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const order = SORTS[req.query.sort] ?? SORTS.newest;
  const rows = db.prepare(`SELECT * FROM tasks ${where} ORDER BY ${order}`).all(...values);
  res.json({ tasks: rows.map(rowToTask), total: rows.length });
});

// GET /api/stats — counts used by the dashboard
export function statsHandler(req, res, next) {
  try {
    const rows = db.prepare('SELECT status, priority, due_date FROM tasks').all();
    const today = new Date().toISOString().slice(0, 10);
    const stats = {
      total: rows.length,
      todo: rows.filter((r) => r.status === 'todo').length,
      inProgress: rows.filter((r) => r.status === 'in_progress').length,
      done: rows.filter((r) => r.status === 'done').length,
      overdue: rows.filter((r) => r.status !== 'done' && r.due_date && r.due_date < today).length,
      highPriority: rows.filter((r) => r.status !== 'done' && r.priority === 'high').length,
      completionRate: rows.length ? Math.round((rows.filter((r) => r.status === 'done').length / rows.length) * 100) : 0,
    };
    res.json(stats);
  } catch (error) {
    next(error);
  }
}

// GET /api/categories — distinct categories for filter dropdown
export function categoriesHandler(req, res, next) {
  try {
    const rows = db.prepare('SELECT DISTINCT category FROM tasks ORDER BY category COLLATE NOCASE').all();
    res.json({ categories: rows.map((r) => r.category) });
  } catch (error) {
    next(error);
  }
}

// GET /api/tasks/:id
tasksRouter.get('/:id', (req, res, next) => {
  try {
    res.json(rowToTask(getTask(parseId(req.params.id))));
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks
tasksRouter.post('/', (req, res, next) => {
  try {
    const data = validatePayload(req.body);
    const timestamp = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO tasks (title, description, status, priority, category, due_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.title, data.description, data.status, data.priority,
      data.category, data.due_date ?? null, timestamp, timestamp,
    );
    const task = rowToTask(getTask(Number(result.lastInsertRowid)));
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

// PUT /api/tasks/:id — full replacement
tasksRouter.put('/:id', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    getTask(id);
    const data = validatePayload(req.body);
    db.prepare(`
      UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, category = ?, due_date = ?, updated_at = ?
      WHERE id = ?
    `).run(
      data.title, data.description, data.status, data.priority,
      data.category, data.due_date ?? null, new Date().toISOString(), id,
    );
    res.json(rowToTask(getTask(id)));
  } catch (error) {
    next(error);
  }
});

// PATCH /api/tasks/:id — partial update (e.g. drag and drop status change)
tasksRouter.patch('/:id', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    getTask(id);
    const data = validatePayload(req.body, { partial: true });
    const entries = Object.entries(data);
    if (!entries.length) throw new ApiError(400, 'No valid fields to update.');

    const assignments = entries.map(([key]) => `${key} = ?`).join(', ');
    const values = entries.map(([key, value]) => (key === 'due_date' ? value ?? null : value));
    db.prepare(`UPDATE tasks SET ${assignments}, updated_at = ? WHERE id = ?`)
      .run(...values, new Date().toISOString(), id);
    res.json(rowToTask(getTask(id)));
  } catch (error) {
    next(error);
  }
});

// DELETE /api/tasks/:id
tasksRouter.delete('/:id', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    getTask(id);
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export { ApiError };
