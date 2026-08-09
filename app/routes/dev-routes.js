// This file implements route handlers that bypass authentication in development mode
const express = require('express');
const path = require('path');
const fs = require('fs');
const { resolvePathWithin, isSafeRouteKey } = require('../utility/safe-path');

console.log('Using development routes with no authentication');

// Assessment APIs - Skip authentication in development
function getAssessments(req, res) {
    try {
        const path = require('path');
        const fs = require('fs');
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);
            
            // Filter out deleted assessments
            const activeAssessments = assessments.filter(assessment => !assessment.deleted);
            res.json(activeAssessments);
        } else {
            res.json([]); // Return empty array if no assessments file
        }
    } catch (error) {
        console.error('Error reading assessments:', error);
        res.status(500).json({ error: 'Error reading assessments: ' + error.message });
    }
}

function getMyAssessments(req, res) {
    try {
        const upn = req.body.upn;
        const path = require('path');
        const fs = require('fs');
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        const assessmentTypesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);
            
            // Load assessment types for transformation
            let assessmentTypes = [];
            if (fs.existsSync(assessmentTypesPath)) {
                const assessmentTypesData = fs.readFileSync(assessmentTypesPath, 'utf8');
                assessmentTypes = JSON.parse(assessmentTypesData);
            }
            
            // Filter by upn and not deleted - for dev mode, return all assessments regardless of user
            const myAssessments = assessments.filter(assessment => 
                !assessment.deleted
            ).map(assessment => {
                // Transform legacy assessments to include assessmentType object
                if (!assessment.assessmentType && assessment.type) {
                    // Try to find matching assessment type by section (legacy 'type' field)
                    const matchingType = assessmentTypes.find(at => 
                        at.sections && at.sections.some(section => section.key === assessment.type)
                    );
                    
                    if (matchingType) {
                        assessment.assessmentType = {
                            id: matchingType.id,
                            name: matchingType.title,
                            title: matchingType.title
                        };
                    } else {
                        // Fallback to coecheck if no specific match
                        const coecheckType = assessmentTypes.find(at => at.id === 'coecheck');
                        if (coecheckType) {
                            assessment.assessmentType = {
                                id: coecheckType.id,
                                name: coecheckType.title,
                                title: coecheckType.title
                            };
                        }
                    }
                }
                
                return assessment;
            });
            
            res.json(myAssessments);
        } else {
            res.json([]); // Return empty array if no assessments file
        }
    } catch (error) {
        console.error('Error reading my assessments:', error);
        res.status(500).json({ error: 'Error reading my assessments: ' + error.message });
    }
}

function getAssessment(req, res) {
    try {
        const assessmentId = req.params.id;
        const path = require('path');
        const fs = require('fs');
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);
            
            // Find the specific assessment
            const assessment = assessments.find(a => a.id === assessmentId && !a.deleted);
            if (assessment) {
                res.json(assessment);
            } else {
                res.status(404).json({ error: 'Assessment not found' });
            }
        } else {
            res.status(404).json({ error: 'Assessments file not found' });
        }
    } catch (error) {
        console.error('Error reading assessment:', error);
        res.status(500).json({ error: 'Error reading assessment: ' + error.message });
    }
}

function getGroupAssessments(req, res) {
    try {
        const groupName = req.params.name;
        const path = require('path');
        const fs = require('fs');
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);
            
            // Filter by group name and not deleted
            const groupAssessments = assessments.filter(assessment => 
                assessment.group === groupName && !assessment.deleted
            ).sort((a, b) => new Date(b.created) - new Date(a.created)); // Sort by created date desc
            
            res.json(groupAssessments);
        } else {
            res.json([]); // Return empty array if no assessments file
        }
    } catch (error) {
        console.error('Error reading group assessments:', error);
        res.status(500).json({ error: 'Error reading group assessments: ' + error.message });
    }
}
function getGroups(req, res) {
    try {
        // In development mode, serve the local groups.json file
        const path = require('path');
        const fs = require('fs');
        const groupsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/groups.json');
        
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

// Add new group - Development mode implementation
function addGroup(req, res) {
    try {
        const groupName = req.body.groupName;
        
        // Validate group name
        if (!groupName || groupName.trim() === '') {
            return res.status(400).json({ error: 'Group name is required' });
        }
        
        const path = require('path');
        const fs = require('fs');
        const groupsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/groups.json');
        
        // Read existing groups
        let groups = [];
        if (fs.existsSync(groupsPath)) {
            const groupsData = fs.readFileSync(groupsPath, 'utf8');
            groups = JSON.parse(groupsData);
        }
        
        // Check if group already exists
        const existingGroup = groups.find(g => g.title.toLowerCase() === groupName.trim().toLowerCase());
        if (existingGroup) {
            return res.status(400).json({ error: 'Group name already exists' });
        }
        
        // Create new group
        const newGroup = {
            id: Date.now().toString(), // Simple ID generation for development
            title: groupName.trim(),
            type: 'Group'
        };
        
        // Add to groups array
        groups.push(newGroup);
        
        // Write back to file
        fs.writeFileSync(groupsPath, JSON.stringify(groups, null, 2));
        
        console.log('Added new group:', newGroup);
        res.json(newGroup);
        
    } catch (error) {
        console.error('Error adding group:', error);
        res.status(500).json({ error: 'Error adding group: ' + error.message });
    }
}

// Schema API - Skip authentication in development and serve local file
function getSchema(req, res) {
    try {
        const assessmentType = req.params.assessmentType || 'coecheck'; // Default to coecheck
        if (!isSafeRouteKey(assessmentType)) {
            return res.status(400).json({ error: 'Invalid assessment type' });
        }

        const assessmentTypesDir = path.resolve(__dirname, '../config/assessment-types');
        const schemaPath = resolvePathWithin(assessmentTypesDir, assessmentType, 'schemas', 'schema.json');
        
        console.log('Schema request for assessment type:', assessmentType);
        console.log('Schema path:', schemaPath);
        
        if (fs.existsSync(schemaPath)) {
            const schemaData = fs.readFileSync(schemaPath, 'utf8');
            const schema = JSON.parse(schemaData);
            res.json(schema);
        } else {
            console.warn('Schema not found for assessment type:', assessmentType, 'at path:', schemaPath);
            // Fallback to default coecheck schema
            const fallbackPath = resolvePathWithin(assessmentTypesDir, 'coecheck', 'schemas', 'schema.json');
            if (fs.existsSync(fallbackPath)) {
                const schemaData = fs.readFileSync(fallbackPath, 'utf8');
                const schema = JSON.parse(schemaData);
                res.json(schema);
            } else {
                res.status(404).json({ error: 'Schema not found for assessment type: ' + assessmentType });
            }
        }
    } catch (error) {
        console.error('Error reading schema:', error);
        res.status(500).json({ error: 'Error reading schema: ' + error.message });
    }
}

// A basic placeholder for assessments route
function getAssessments(req, res) {
    try {
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);
            
            // Filter out deleted assessments
            const activeAssessments = assessments.filter(assessment => !assessment.deleted);
            res.json(activeAssessments);
        } else {
            res.json([]); // Return empty array if no assessments file
        }
    } catch (error) {
        console.error('Error reading assessments:', error);
        res.status(500).json({ error: 'Error reading assessments: ' + error.message });
    }
}

// Get assessments for a specific user (development mode)
function getMyAssessments(req, res) {
    try {
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');

        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            const assessments = JSON.parse(assessmentsData);

            // In development, ignore UPN and return all non-deleted assessments for a richer home page
            const myAssessments = assessments.filter(assessment => !assessment.deleted);
            res.json(myAssessments);
        } else {
            res.json([]); // Return empty array if no assessments file
        }
    } catch (error) {
        console.error('Error reading my assessments:', error);
        res.status(500).json({ error: 'Error reading my assessments: ' + error.message });
    }
}

// Create assessment - Development mode implementation
function createAssessment(req, res) {
    try {
        const documentData = req.body;
        
        console.log('🔐 Dev Routes: Creating assessment in development mode');
        console.log('🔐 Dev Routes: Current mock user:', currentMockUser);
        
        // In development mode, override author information with current mock user data
        const mockUserInfo = MOCK_USERS[currentMockUser];
        documentData.author = {
            userName: mockUserInfo.upn,
            name: mockUserInfo.displayName,
            upn: mockUserInfo.upn
        };
        
        console.log('🔐 Dev Routes: Set author to:', documentData.author);
        
        // Add metadata for the assessment
        documentData.created = new Date().toISOString();
        documentData.deleted = false;
        if (!documentData.id) {
            documentData.id = require('crypto').randomUUID();
        }

        // Read existing assessments
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        let assessments = [];
        
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            assessments = JSON.parse(assessmentsData);
        }
        
        // Add the new assessment
        assessments.push(documentData);
        
        // Write back to file
        fs.writeFileSync(assessmentsPath, JSON.stringify(assessments, null, 2));
        
        console.log('🔐 Dev Routes: Successfully created assessment:', documentData.id);
        console.log('🔐 Dev Routes: Assessment author:', documentData.author);
        res.json(documentData);
    } catch (error) {
        console.error('🔐 Dev Routes: Error creating assessment:', error);
        res.status(500).json({ error: 'Error creating assessment: ' + error.message });
    }
}

// Delete assessment - Development mode implementation (soft delete)
function deleteAssessment(req, res) {
    try {
        const assessmentId = req.params.id;
        
        if (!assessmentId) {
            return res.status(400).json({ error: 'Assessment ID is required' });
        }
        
        const path = require('path');
        const fs = require('fs');
        const assessmentsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessments.json');
        
        // Read existing assessments
        let assessments = [];
        if (fs.existsSync(assessmentsPath)) {
            const assessmentsData = fs.readFileSync(assessmentsPath, 'utf8');
            assessments = JSON.parse(assessmentsData);
        } else {
            return res.status(404).json({ error: 'Assessments file not found' });
        }
        
        // Find the assessment to delete
        const assessmentIndex = assessments.findIndex(a => a.id === assessmentId);
        if (assessmentIndex === -1) {
            return res.status(404).json({ error: 'Assessment not found' });
        }
        
        // Soft delete - mark as deleted instead of removing
        assessments[assessmentIndex].deleted = true;
        
        // Write back to file
        fs.writeFileSync(assessmentsPath, JSON.stringify(assessments, null, 2));
        
        console.log('🔐 Dev Routes: Successfully deleted assessment:', assessmentId);
        res.send(true);
        
    } catch (error) {
        console.error('🔐 Dev Routes: Error deleting assessment:', error);
        res.send(false);
    }
}

// Edit group - Development mode implementation
function editGroup(req, res) {
    try {
        const groupId = req.body.id;
        const newGroupName = req.body.groupName || req.body.title;
        
        // Validate group data
        if (!groupId) {
            return res.status(400).json({ error: 'Group ID is required' });
        }
        
        if (!newGroupName || newGroupName.trim() === '') {
            return res.status(400).json({ error: 'Group name is required' });
        }
        
        const path = require('path');
        const fs = require('fs');
        const groupsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/groups.json');
        
        // Read existing groups
        let groups = [];
        if (fs.existsSync(groupsPath)) {
            const groupsData = fs.readFileSync(groupsPath, 'utf8');
            groups = JSON.parse(groupsData);
        } else {
            return res.status(404).json({ error: 'Groups file not found' });
        }
        
        // Find the group to edit
        const groupIndex = groups.findIndex(g => g.id === groupId);
        if (groupIndex === -1) {
            return res.status(404).json({ error: 'Group not found' });
        }
        
        // Check if new name already exists (but not for the current group)
        const existingGroup = groups.find(g => g.id !== groupId && g.title.toLowerCase() === newGroupName.trim().toLowerCase());
        if (existingGroup) {
            return res.status(400).json({ error: 'Group name already exists' });
        }
        
        // Update the group
        groups[groupIndex].title = newGroupName.trim();
        
        // Write back to file
        fs.writeFileSync(groupsPath, JSON.stringify(groups, null, 2));
        
        console.log('Updated group:', groups[groupIndex]);
        res.json(groups[groupIndex]);
        
    } catch (error) {
        console.error('Error editing group:', error);
        res.status(500).json({ error: 'Error editing group: ' + error.message });
    }
}

// For documentation, just return a success message
function getDocumentation(req, res) {
    res.json({ message: 'Documentation API is available but not implemented in dev mode' });
}

// Development fallback for public FAQs
function getFaqs(req, res) {
    try {
        const faqsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/faqs.json');
        if (fs.existsSync(faqsPath)) {
            const data = fs.readFileSync(faqsPath, 'utf8');
            const faqs = JSON.parse(data).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            return res.json(faqs);
        }
        res.json([]);
    } catch (error) {
        console.error('Error reading FAQs:', error);
        res.status(500).json({ error: 'Failed to load FAQs' });
    }
}

// Development fallback for help content
function getHelp(req, res) {
    const helpContent = `
        <h2>NextRung Assessment Tool Help</h2>
        <p>Welcome to the NextRung assessment tool. This tool helps you evaluate your Azure Center of Excellence capabilities across three key areas:</p>
        
        <h3>Assessment Areas</h3>
        <ul>
            <li><strong>Readiness:</strong> Evaluate your team's skills and knowledge</li>
            <li><strong>Delivery:</strong> Assess your delivery processes and methodologies</li>
            <li><strong>Business Development:</strong> Review your business development and growth strategies</li>
        </ul>
        
        <h3>Getting Started</h3>
        <ol>
            <li>Navigate to "New Assessment" to create a new assessment</li>
            <li>Select or create a group for your assessment</li>
            <li>Choose the assessment type that best fits your needs</li>
            <li>Complete the assessment questions</li>
            <li>Review your results and recommendations</li>
        </ol>
        
        <h3>Managing Groups</h3>
        <p>Use the Groups section to organize your assessments by team, project, or department. You can create new groups and manage existing ones from the Groups page.</p>
        
        <h3>Administration</h3>
        <p>Administrators can use the Admin panel to manage groups, view all assessments, and configure system settings.</p>
        
        <p><strong>Note:</strong> This is development mode with mock data for testing purposes.</p>
    `;
    
    res.send(helpContent);
}

// Assessment Types APIs - Development mode
function getAssessmentTypes(req, res) {
    try {
        const assessmentTypesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
        
        if (fs.existsSync(assessmentTypesPath)) {
            const assessmentTypesData = fs.readFileSync(assessmentTypesPath, 'utf8');
            const assessmentTypes = JSON.parse(assessmentTypesData);
            res.json(assessmentTypes);
        } else {
            // Return default assessment types if file doesn't exist
            const defaultTypes = [
                {
                    id: "coecheck",
                    title: "COE Readiness Assessment",
                    description: "Comprehensive assessment of Center of Excellence readiness",
                    schema: "coecheck/schemas/schema.json",
                    isDefault: true,
                    isActive: true,
                    created: new Date().toISOString(),
                    creator: "system@default.com",
                    sections: [
                        {
                            key: "readiness",
                            title: "Readiness",
                            description: "Technical readiness activities"
                        },
                        {
                            key: "delivery", 
                            title: "Delivery",
                            description: "Delivery capability activities"
                        },
                        {
                            key: "business development",
                            title: "Business Development", 
                            description: "Business development activities"
                        }
                    ]
                }
            ];
            res.json(defaultTypes);
        }
    } catch (error) {
        console.error('Error reading assessment types:', error);
        res.status(500).json({ error: 'Error reading assessment types: ' + error.message });
    }
}

function getAvailableAssessmentTypes(req, res) {
    try {
        const assessmentTypesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
        
        if (fs.existsSync(assessmentTypesPath)) {
            const assessmentTypesData = fs.readFileSync(assessmentTypesPath, 'utf8');
            const assessmentTypes = JSON.parse(assessmentTypesData);
            const availableTypes = assessmentTypes.filter(type => type.isActive === true);
            res.json(availableTypes);
        } else {
            res.json([]);
        }
    } catch (error) {
        console.error('Error reading available assessment types:', error);
        res.status(500).json({ error: 'Error reading available assessment types: ' + error.message });
    }
}

function getDefaultAssessmentType(req, res) {
    try {
        const assessmentTypesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
        
        if (fs.existsSync(assessmentTypesPath)) {
            const assessmentTypesData = fs.readFileSync(assessmentTypesPath, 'utf8');
            const assessmentTypes = JSON.parse(assessmentTypesData);
            const defaultType = assessmentTypes.find(type => type.isDefault === true);
            
            if (!defaultType) {
                // If no default is set, return the first active assessment type
                const firstActive = assessmentTypes.find(type => type.isActive === true);
                res.json(firstActive || null);
            } else {
                res.json(defaultType);
            }
        } else {
            res.json(null);
        }
    } catch (error) {
        console.error('Error reading default assessment type:', error);
        res.status(500).json({ error: 'Error reading default assessment type: ' + error.message });
    }
}

// Assessment Types CRUD - Development mode (file-based storage)
function readAssessmentTypes() {
    const typesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
    if (fs.existsSync(typesPath)) {
        return JSON.parse(fs.readFileSync(typesPath, 'utf8'));
    }
    return [];
}

function writeAssessmentTypes(types) {
    const typesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');
    fs.writeFileSync(typesPath, JSON.stringify(types, null, 2), 'utf8');
}

function createAssessmentType(req, res) {
    try {
        const { id, title, description, isActive, isDefault, sections } = req.body;
        console.log('📝 Creating assessment type:', { id, title });

        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const types = readAssessmentTypes();
        const typeId = id || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

        if (types.find(t => t.id === typeId)) {
            return res.status(409).json({ error: 'Assessment type with this ID already exists' });
        }

        if (isDefault) {
            types.forEach(t => { t.isDefault = false; });
        }

        const newType = {
            id: typeId,
            title,
            description: description || '',
            schema: `${typeId}/schemas/schema.json`,
            isDefault: isDefault || false,
            isActive: isActive !== undefined ? isActive : false,
            created: new Date().toISOString(),
            creator: 'admin@test.com',
            sections: sections || []
        };

        types.push(newType);
        writeAssessmentTypes(types);
        console.log('✅ Assessment type created:', typeId);
        res.status(201).json(newType);
    } catch (error) {
        console.error('❌ Error creating assessment type:', error);
        res.status(500).json({ error: 'Failed to create assessment type: ' + error.message });
    }
}

function updateAssessmentType(req, res) {
    try {
        const { id } = req.params;
        const updates = req.body;
        console.log('📝 Updating assessment type:', id, Object.keys(updates));

        const types = readAssessmentTypes();
        const index = types.findIndex(t => t.id === id);

        if (index === -1) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }

        // Prevent changing the ID
        delete updates.id;
        delete updates.created;
        delete updates.creator;

        if (updates.isDefault) {
            types.forEach(t => { t.isDefault = false; });
        }

        types[index] = { ...types[index], ...updates, updated: new Date().toISOString() };
        writeAssessmentTypes(types);
        console.log('✅ Assessment type updated:', id);
        res.json({ message: 'Assessment type updated successfully', assessmentType: types[index] });
    } catch (error) {
        console.error('❌ Error updating assessment type:', error);
        res.status(500).json({ error: 'Failed to update assessment type: ' + error.message });
    }
}

function publishAssessmentType(req, res) {
    try {
        const { id } = req.params;
        console.log('📢 Publishing assessment type:', id);

        const types = readAssessmentTypes();
        const index = types.findIndex(t => t.id === id);

        if (index === -1) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }

        if (types[index].isActive) {
            return res.status(400).json({ error: 'Assessment type is already published' });
        }

        types[index].isActive = true;
        types[index].status = 'published';
        types[index].publishedDate = new Date().toISOString();
        types[index].publishedBy = 'admin@test.com';
        writeAssessmentTypes(types);
        console.log('✅ Assessment type published:', id);
        res.json({ message: 'Assessment type published successfully', assessmentType: types[index] });
    } catch (error) {
        console.error('❌ Error publishing assessment type:', error);
        res.status(500).json({ error: 'Failed to publish assessment type: ' + error.message });
    }
}

function setDefaultAssessmentType(req, res) {
    try {
        const { id } = req.params;
        console.log('⭐ Setting default assessment type:', id);

        const types = readAssessmentTypes();
        const index = types.findIndex(t => t.id === id);

        if (index === -1) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }

        types.forEach(t => { t.isDefault = false; });
        types[index].isDefault = true;
        types[index].updated = new Date().toISOString();
        writeAssessmentTypes(types);
        console.log('✅ Default assessment type set:', id);
        res.json({ message: `${types[index].title} set as default`, assessmentType: types[index] });
    } catch (error) {
        console.error('❌ Error setting default assessment type:', error);
        res.status(500).json({ error: 'Failed to set default assessment type: ' + error.message });
    }
}

function deleteAssessmentType(req, res) {
    try {
        const { id } = req.params;
        console.log('🗑️ Deleting assessment type:', id);

        const types = readAssessmentTypes();
        const index = types.findIndex(t => t.id === id);

        if (index === -1) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }

        const deleted = types.splice(index, 1)[0];
        writeAssessmentTypes(types);
        console.log('✅ Assessment type deleted:', id);
        res.json({ message: `${deleted.title} deleted successfully` });
    } catch (error) {
        console.error('❌ Error deleting assessment type:', error);
        res.status(500).json({ error: 'Failed to delete assessment type: ' + error.message });
    }
}

// Mock users for development testing
let currentMockUser = 'admin'; // Default to admin user

const MOCK_USERS = {
    admin: {
        id: 'dev-admin-id',
        displayName: 'Admin User',
        upn: 'admin.user@example.com',
        email: 'admin.user@example.com',
        roles: ['Assessment.Admin'],
        profile: {
            upn: 'admin.user@example.com',
            name: 'Admin User',
            roles: ['Assessment.Admin']
        }
    },
    contributor: {
        id: 'dev-contributor-id',
        displayName: 'Contributor User',
        upn: 'contributor.user@example.com',
        email: 'contributor.user@example.com',
        roles: ['Assessment.Contributor'],
        profile: {
            upn: 'contributor.user@example.com',
            name: 'Contributor User',
            roles: ['Assessment.Contributor']
        }
    },
    reader: {
        id: 'dev-reader-id',
        displayName: 'Reader User',
        upn: 'reader.user@example.com',
        email: 'reader.user@example.com',
        roles: ['Assessment.Reader'],
        profile: {
            upn: 'reader.user@example.com',
            name: 'Reader User',
            roles: ['Assessment.Reader']
        }
    }
};

// User information API for development (provides mock user based on selection)
function getUserInfo(req, res) {
    console.log('🔐 Dev Routes: User info requested in development mode');
    
    const mockUserInfo = MOCK_USERS[currentMockUser];
    console.log(`🔐 Dev Routes: Sending mock user info for "${currentMockUser}":`, mockUserInfo);
    res.json(mockUserInfo);
}

// API to switch between mock users in development
function switchMockUser(req, res) {
    const { userType } = req.body;
    
    if (!userType || !MOCK_USERS[userType]) {
        return res.status(400).json({ 
            error: 'Invalid user type. Valid types: admin, contributor, reader',
            availableUsers: Object.keys(MOCK_USERS)
        });
    }
    
    const previousUser = currentMockUser;
    currentMockUser = userType;
    
    console.log(`🔐 Dev Routes: Switched mock user from "${previousUser}" to "${currentMockUser}"`);
    
    res.json({
        success: true,
        previousUser: previousUser,
        currentUser: currentMockUser,
        userInfo: MOCK_USERS[currentMockUser]
    });
}

// API to get available mock users
function getMockUsers(req, res) {
    console.log('🔐 Dev Routes: Available mock users requested');
    
    const userList = Object.keys(MOCK_USERS).map(key => ({
        key: key,
        name: MOCK_USERS[key].displayName,
        roles: MOCK_USERS[key].roles,
        isCurrent: key === currentMockUser
    }));
    
    res.json({
        currentUser: currentMockUser,
        users: userList
    });
}

module.exports = {
    getGroups,
    addGroup,
    editGroup,
    getSchema,
    getAssessments,
    getMyAssessments,
    getAssessment,
    getGroupAssessments,
    createAssessment,
    deleteAssessment,
    getDocumentation,
    getHelp,
    getAssessmentTypes,
    getAvailableAssessmentTypes,
    getDefaultAssessmentType,
    createAssessmentType,
    updateAssessmentType,
    publishAssessmentType,
    setDefaultAssessmentType,
    deleteAssessmentType,
    getUserInfo,
    switchMockUser,
    getMockUsers,
    getFaqs
};
