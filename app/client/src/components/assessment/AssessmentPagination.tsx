import { TablePagination } from '@mui/material';

const STORAGE_KEY = 'nextrung-page-size';

export function getStoredPageSize(): number {
  const stored = localStorage.getItem(STORAGE_KEY);
  const parsed = stored ? parseInt(stored, 10) : NaN;
  if ([10, 25, 50, 100].includes(parsed)) return parsed;
  return 10;
}

interface AssessmentPaginationProps {
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export default function AssessmentPagination({
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: AssessmentPaginationProps) {
  return (
    <TablePagination
      component="div"
      count={totalCount}
      page={page}
      onPageChange={(_, newPage) => onPageChange(newPage)}
      rowsPerPage={pageSize}
      onRowsPerPageChange={(e) => {
        const newSize = parseInt(e.target.value, 10);
        localStorage.setItem(STORAGE_KEY, String(newSize));
        onPageSizeChange(newSize);
      }}
      rowsPerPageOptions={[10, 25, 50, 100]}
      labelRowsPerPage="Per page:"
    />
  );
}
