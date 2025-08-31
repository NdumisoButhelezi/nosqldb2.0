const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

/**
 * Route to handle file saving for the client-fix tool
 */
router.post('/save-file', async (req, res) => {
    try {
        // Get path and content from request
        const { path: filePath, content } = req.body;
        
        if (!filePath || !content) {
            return res.status(400).json({ error: 'Missing path or content' });
        }
        
        // Security: Only allow saving files in the public/js directory
        if (!filePath.startsWith('/js/') || filePath.includes('..')) {
            return res.status(403).json({ error: 'Invalid file path' });
        }
        
        // Construct absolute path
        const absolutePath = path.join(__dirname, '..', 'public', filePath);
        
        // Write the file
        await fs.promises.writeFile(absolutePath, content, 'utf8');
        
        res.json({ success: true, path: filePath });
    } catch (error) {
        console.error('Error saving file:', error);
        res.status(500).json({ error: error.message || 'Failed to save file' });
    }
});

module.exports = router;
