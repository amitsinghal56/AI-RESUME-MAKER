import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PageNotFound from './pagenotfound.jsx';

describe('404 page', () => {
  it('links back to home', () => {
    render(
      <MemoryRouter>
        <PageNotFound />
      </MemoryRouter>
    );

    expect(screen.getByText('404 - Page Not Found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to home/i }).getAttribute('href')).toBe('/');
  });
});
