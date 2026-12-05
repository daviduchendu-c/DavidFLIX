import express from 'express';
import { getShowcase, searchPreview } from '../controllers/public.controller.js';

const router = express.Router();

router.get('/showcase', getShowcase);
router.get('/search/:type/:query', searchPreview);

export default router;
