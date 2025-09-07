var express = require('express');
var router = express.Router();
const marked = require("marked");

const axios = require('axios');

/* GET rubric */
router.get('/help', function (req, res) {

    // Check if DOCUMENTATION_URL environment variable is set
    //TODO: Make this more dynamic and pull help ui from the ui framework. Common help should be provided and other assessment types can plug in specific help
    const url = process.env.DOCUMENTATION_URL;
    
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