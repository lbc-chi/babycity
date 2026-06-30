const express = require('express');

module.exports = function () {
    const router = express.Router();
    const controller = require('../controller/ai-assistant.controller');

    router.post('/chat', (req, res) => controller.chat(req, res));
    router.get('/history/:sessionId', (req, res) => controller.getHistory(req, res));
    router.get('/sessions', (req, res) => controller.getSessions(req, res));
    router.post('/session', (req, res) => controller.createSession(req, res));
    router.delete('/session/:sessionId', (req, res) => controller.deleteSession(req, res));
    router.get('/recommendations', (req, res) => controller.getRecommendations(req, res));
    router.get('/suggestions', (req, res) => controller.getSuggestedQuestions(req, res));

    return router;
};