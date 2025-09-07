var express = require('express');
var router = express.Router();
const marked = require("marked");
const path = require('path');
const fs = require('fs');
const axios = require('axios');

// Dynamic documentation resolver
function getDocumentationSources() {
    const sources = [];
    
    // Assessment-specific documentation
    const assessmentTypes = ['coecheck', 'ghskills'];
    
    assessmentTypes.forEach(type => {
        const docPath = path.join(__dirname, `../config/assessments/${type}/docs`);
        if (fs.existsSync(docPath)) {
            sources.push({
                type: type,
                path: docPath,
                priority: 1
            });
        }
    });
    
    // Common documentation fallback
    const commonDocPath = path.join(__dirname, '../config/assessments/common/docs');
    if (fs.existsSync(commonDocPath)) {
        sources.push({
            type: 'common',
            path: commonDocPath,
            priority: 2
        });
    }
    
    // External documentation URL (legacy)
    if (process.env.DOCUMENTATION_URL) {
        sources.push({
            type: 'external',
            url: process.env.DOCUMENTATION_URL,
            priority: 3
        });
    }
    
    return sources.sort((a, b) => a.priority - b.priority);
}

/* GET help documentation */
router.get('/help', function (req, res) {
    const sources = getDocumentationSources();
    
    if (sources.length === 0) {
        return res.status(500).json({
            error: 'Documentation not configured',
            message: 'Sorry, no documentation sources are available. Please contact your system administrator.'
        });
    }

    // Check if specific assessment type is requested
    const assessmentType = req.query.type;
    
    // Try to find assessment-specific documentation first
    if (assessmentType) {
        const specificSource = sources.find(s => s.type === assessmentType);
        if (specificSource && specificSource.path) {
            const helpFile = path.join(specificSource.path, 'help.md');
            if (fs.existsSync(helpFile)) {
                try {
                    const content = fs.readFileSync(helpFile, 'utf8');
                    const html = marked.parse(content);
                    return res.json({
                        content: html,
                        source: `${assessmentType} assessment documentation`,
                        type: assessmentType
                    });
                } catch (error) {
                    console.error(`Error reading ${assessmentType} help documentation:`, error);
                }
            }
        }
    }
    
    if (!url) {
        return res.status(500).json({
            error: 'Documentation not configured',
            message: 'Sorry, the documentation URL is not configured. Please contact your system administrator.'
        });
    }

    // GET the Markdown file using axios
    axios.get(url)
        .then(response => {
            // Parse Markdown content into HTML
            const parsedContent = marked(response.data); 

            // Return HTML
            res.send(parsedContent);
        })
        .catch(error => {
            console.error('Error fetching documentation:', error.message);
            return res.status(500).json({
                error: 'Failed to fetch documentation',
                message: 'Sorry, there was an error fetching the documentation. Please try again later.'
            });
        });

});

module.exports = router;