import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Divider,
  Table, TableBody, TableCell, TableHead, TableRow, Paper,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import { assessmentApi } from '@/api/assessments';
import { useScoring } from '@/hooks/useScoring';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import type { Assessment } from '@/types/assessment';

export default function AssessmentPrint() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { calculateSectionAverage } = useScoring();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    assessmentApi.getById(id)
      .then(setAssessment)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!assessment) return <Typography>Assessment not found.</Typography>;

  const sections = Object.entries(assessment.sections || {});

  return (
    <Box>
      {/* Screen-only controls — hidden when printing */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, '@media print': { display: 'none' } }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Print
        </Button>
      </Box>

      {/* Printable content */}
      <Paper elevation={0} sx={{ p: 4 }}>
        <Typography variant="h3" fontWeight={700} gutterBottom>
          {assessment.title || 'Assessment Report'}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Author: {assessment.author} • Date:{' '}
          {new Date(assessment.created).toLocaleDateString()} • Status: {assessment.status}
        </Typography>
        <Divider sx={{ my: 3 }} />

        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>Section</strong></TableCell>
              <TableCell align="right"><strong>Average Score</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sections.map(([key, section]) => (
              <TableRow key={key}>
                <TableCell>
                  {key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </TableCell>
                <TableCell align="right">
                  {section?.scores
                    ? calculateSectionAverage(section.scores).toFixed(1)
                    : 'N/A'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
