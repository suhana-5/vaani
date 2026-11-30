import { Router } from 'express';
import { classify, createComplaint, getComplaint, health, listComplaints, updateStatus } from '../controllers/complaintController.js';

const router = Router();
router.get('/health', health);
router.post('/complaints/classify', classify);
router.post('/complaints', createComplaint);
router.get('/complaints', listComplaints);
router.get('/complaints/:ticketId', getComplaint);
router.patch('/complaints/:ticketId/status', updateStatus);
export default router;
