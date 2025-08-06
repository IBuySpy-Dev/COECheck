var express = require('express');
var router = express.Router();
const marked = require("marked");

var request = require('request');

/* GET rubric */
router.get('/help', function (req, res) {

    // Check if DOCUMENTATION_URL environment variable is set
    const url = process.env.DOCUMENTATION_URL;
    
    if (!url) {
        return res.status(500).json({
            error: 'Documentation not configured',
            message: 'Sorry, the documentation URL is not configured. Please contact your system administrator.'
        });
    }

    // GET the Markdown file
    request(url, function (error, response, body) {
      
        // Check for request errors
        if (error) {
            console.error('Error fetching documentation:', error);
            return res.status(500).json({
                error: 'Failed to fetch documentation',
                message: 'Sorry, there was an error fetching the documentation. Please try again later.'
            });
        }

        // Check status code to ensure successful response
        if (response && response.statusCode == 200) {

            // Parse Markdown content into HTML
            const parsedContent = marked(body); 

            // Return HTML
            res.send(parsedContent);

        } else {
            console.error('Documentation request failed with status:', response ? response.statusCode : 'unknown');
            return res.status(500).json({
                error: 'Documentation not available',
                message: 'Sorry, the documentation could not be retrieved at this time.'
            });
        }

    });

});

module.exports = router;