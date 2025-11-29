import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home.jsx';

describe('Home page', () => {
  it('renders hero content and call to action', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(screen.getByText(/Build Your Resume Smarter with AI/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link').some(link => link.getAttribute('href')?.includes('login'))).toBe(true);
  });
});
