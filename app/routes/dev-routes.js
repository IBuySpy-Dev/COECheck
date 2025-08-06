// This file implements route handlers that bypass authentication in development mode
const express = require('express');

// Set up DocDB
const client = require('../config/data').docDbClient();
const config = {
    database: require('../config/data').db
};

console.log('Using development routes with no authentication');

// Groups API - Skip authentication in development and serve local file
function getGroups(req, res) {
    try {
        // In development mode, serve the local groups.json file
        const path = require('path');
        const fs = require('fs');
        const groupsPath = path.join(__dirname, '../config/documents/groups.json');
        
        if (fs.existsSync(groupsPath)) {
            const groupsData = fs.readFileSync(groupsPath, 'utf8');
            const groups = JSON.parse(groupsData);
            res.json(groups);
        } else {
            res.status(404).send('Groups file not found');
        }
    } catch (error) {
        console.error('Error reading groups file:', error);
        res.status(500).send('Error reading groups file: ' + error.message);
    }
}

// Schema API - Skip authentication in development and serve local file
function getSchema(req, res) {
    try {
        // In development mode, serve the local schema.json file
        const path = require('path');
        const fs = require('fs');
        const schemaPath = path.join(__dirname, '../config/documents/schema.json');
        
        if (fs.existsSync(schemaPath)) {
            const schemaData = fs.readFileSync(schemaPath, 'utf8');
            const schema = JSON.parse(schemaData);
            res.json(schema);
        } else {
            res.status(404).send('Schema file not found');
        }
    } catch (error) {
        console.error('Error reading schema file:', error);
        res.status(500).send('Error reading schema file: ' + error.message);
    }
}

// A basic placeholder for assessments route
async function getAssessments(req, res) {
    try {
        // Get the client
        const cosmosClient = await client;
        const database = cosmosClient.database(config.database);
        const container = database.container('Assessments');

        const querySpec = {
            query: 'SELECT * FROM c WHERE c.deleted = false'
        };

        const { resources: documents } = await container.items.query(querySpec).fetchAll();
        res.json(documents);
    } catch (error) {
        console.error('Error querying assessments:', error);
        res.status(500).send('Error querying assessments: ' + error.message);
    }
}

// Get assessments for a specific user (development mode)
async function getMyAssessments(req, res) {
    try {
        // Get the client
        const cosmosClient = await client;
        const database = cosmosClient.database(config.database);
        const container = database.container('Assessments');

        // In development, get all assessments or filter by upn if provided
        let query = 'SELECT * FROM c WHERE c.deleted = false';
        if (req.body && req.body.upn) {
            query += ` AND c.author.upn = "${req.body.upn}"`;
        }

        const querySpec = {
            query: query
        };

        const { resources: documents } = await container.items.query(querySpec).fetchAll();
        res.json(documents);
    } catch (error) {
        console.error('Error querying my assessments:', error);
        res.status(500).send('Error querying my assessments: ' + error.message);
    }
}

// For documentation, just return a success message
function getDocumentation(req, res) {
    res.json({ message: 'Documentation API is available but not implemented in dev mode' });
}

module.exports = {
    getGroups,
    getSchema,
    getAssessments,
    getMyAssessments,
    getDocumentation
};
