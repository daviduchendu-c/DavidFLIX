import express from 'express';
import {
    addToSearchHistory,
    getSearchHistory,
    removeItemFromSearchHistory,
    searchMovie,
    searchPerson,
    searchTv,
    suggest,
} from '../controllers/search.controller.js';

const router = express.Router();

// Live results while typing: no history is written.
router.get("/suggest/:type/:query", suggest);

router.get("/person/:query", searchPerson);
router.get("/movie/:query", searchMovie);
router.get("/tv/:query", searchTv);

router.get("/history", getSearchHistory);
router.post("/history", addToSearchHistory);
router.delete("/history/:id", removeItemFromSearchHistory);

export default router;
