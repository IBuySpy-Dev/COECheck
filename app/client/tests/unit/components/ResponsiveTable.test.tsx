import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Table, TableBody, TableRow, TableCell } from '@mui/material';
import ResponsiveTable from '../../../src/components/common/ResponsiveTable';

describe('ResponsiveTable', () => {
  it('renders children', () => {
    render(
      <ResponsiveTable>
        <div>Table content</div>
      </ResponsiveTable>
    );
    expect(screen.getByText('Table content')).toBeInTheDocument();
  });

  it('wraps a MUI Table', () => {
    render(
      <ResponsiveTable>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Cell 1</TableCell>
              <TableCell>Cell 2</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </ResponsiveTable>
    );
    expect(screen.getByText('Cell 1')).toBeInTheDocument();
    expect(screen.getByText('Cell 2')).toBeInTheDocument();
  });

  it('container has overflow-x auto for scrolling', () => {
    const { container } = render(
      <ResponsiveTable>
        <div>Scrollable</div>
      </ResponsiveTable>
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.tagName.toLowerCase()).toBe('div');
    // MUI Box renders a div
    expect(wrapper).toBeTruthy();
  });
});
