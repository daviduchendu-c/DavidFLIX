import express from 'express';
import { getShowcase } from '../controllers/public.controller.js';

const router = express.Router();

router.get('/showcase', getShowcase);

export default router;
