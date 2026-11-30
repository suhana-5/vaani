import crypto from 'crypto';
import { pool } from '../config/database.js';
import { classifyComplaint } from '../services/classifier.js';

const allowedStatuses = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];

function sendError(res, status, message, code = 'REQUEST_ERROR') {
  return res.status(status).json({ success: false, error: { code, message } });
}

export async function health(req, res) {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(503).json({ success: false, status: 'degraded', database: 'disconnected' });
  }
}

export async function classify(req, res) {
  const description = String(req.body.description || '').trim();
  if (!description) return sendError(res, 400, 'Please describe the civic problem.', 'DESCRIPTION_REQUIRED');
  const result = classifyComplaint(description);
  res.json({ success: true, data: result });
}

async function generateTicketId() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const number = crypto.randomInt(1000, 10000);
    const ticketId = `VN-${number}`;
    const exists = await pool.query('SELECT 1 FROM complaints WHERE ticket_id = $1', [ticketId]);
    if (exists.rowCount === 0) return ticketId;
  }
  throw new Error('Could not generate a unique ticket ID');
}

export async function createComplaint(req, res) {
  const { category, department, location, description, phone, confirmed } = req.body;
  if (confirmed !== true) return sendError(res, 400, 'The complaint must be confirmed before registration.', 'CONFIRMATION_REQUIRED');
  if (!String(description || '').trim()) return sendError(res, 400, 'Please add a complaint description.', 'DESCRIPTION_REQUIRED');
  if (!String(location || '').trim()) return sendError(res, 400, 'Please add a location or nearby landmark.', 'LOCATION_REQUIRED');
  if (!String(category || '').trim() || category === 'Unclear') return sendError(res, 400, 'Please select the issue type.', 'CATEGORY_REQUIRED');

  try {
    const ticketId = await generateTicketId();
    const query = `INSERT INTO complaints (ticket_id, category, department, location, phone, description, status)
      VALUES ($1,$2,$3,$4,$5,$6,'Submitted')
      RETURNING id, ticket_id, category, department, location, phone, description, status, created_at, updated_at`;
    const values = [ticketId, category, department || 'Unassigned', location.trim(), phone ? String(phone).trim() : null, description.trim()];
    const result = await pool.query(query, values);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error);
    sendError(res, 500, 'The complaint could not be saved. Please try again.', 'DATABASE_ERROR');
  }
}

export async function listComplaints(req, res) {
  try {
    const result = await pool.query('SELECT * FROM complaints ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    sendError(res, 500, 'Complaints could not be loaded.', 'DATABASE_ERROR');
  }
}

export async function getComplaint(req, res) {
  const ticketId = String(req.params.ticketId || '').toUpperCase().trim();
  if (!/^VN-\d{4}$/.test(ticketId)) return sendError(res, 400, 'Enter a valid ticket ID such as VN-4082.', 'INVALID_TICKET_ID');
  try {
    const result = await pool.query('SELECT * FROM complaints WHERE ticket_id = $1', [ticketId]);
    if (!result.rowCount) return sendError(res, 404, 'No complaint was found for this ticket ID.', 'NOT_FOUND');
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    sendError(res, 500, 'The complaint could not be retrieved.', 'DATABASE_ERROR');
  }
}

export async function updateStatus(req, res) {
  const ticketId = String(req.params.ticketId || '').toUpperCase().trim();
  const status = String(req.body.status || '').trim();
  if (!allowedStatuses.includes(status)) return sendError(res, 400, 'Choose a valid complaint status.', 'INVALID_STATUS');
  try {
    const result = await pool.query('UPDATE complaints SET status=$1, updated_at=CURRENT_TIMESTAMP WHERE ticket_id=$2 RETURNING *', [status, ticketId]);
    if (!result.rowCount) return sendError(res, 404, 'No complaint was found for this ticket ID.', 'NOT_FOUND');
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    sendError(res, 500, 'The status could not be updated.', 'DATABASE_ERROR');
  }
}
