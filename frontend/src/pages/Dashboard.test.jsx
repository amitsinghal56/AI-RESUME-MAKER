import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Dashboard from './Dashboard.jsx';

let mockCurrentUser = { email: 'user@example.com' };
const mockLogout = vi.fn();
const mockNavigate = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: mockCurrentUser, logout: mockLogout }),
  AuthProvider: ({ children }) => children
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../components/Preview', () => ({
  default: ({ onClose }) => (
    <div data-testid="preview">
      <button onClick={onClose}>Close Preview</button>
    </div>
  )
}));

describe('Dashboard', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockLogout.mockReset();
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('alert', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects to login when no user is available', () => {
    mockCurrentUser = null;
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(mockNavigate).toHaveBeenCalledWith('/login');
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('supports editing resume data and generating bullets', async () => {
    mockCurrentUser = { email: 'user@example.com', displayName: 'User' };
    fetch.mockResolvedValue({ json: () => Promise.resolve({ bullets: ['Generated bullet 1', 'Generated bullet 2'] }) });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Full Name'), { target: { value: 'Ada Lovelace' } });
    fireEvent.click(screen.getByText('Education'));
    fireEvent.change(screen.getByPlaceholderText('School Name'), { target: { value: 'Analytical Academy' } });
    fireEvent.click(screen.getByText('Add Education'));
    expect(screen.getAllByPlaceholderText('School Name')).toHaveLength(2);

    fireEvent.click(screen.getByText('Experience'));
    fireEvent.change(screen.getByPlaceholderText('Job Title (e.g., Software Engineer)'), { target: { value: 'Engineer' } });
    fireEvent.click(screen.getByText('+ Add Bullet Point'));
    expect(screen.getAllByPlaceholderText(/Responsibility or Achievement/)).toHaveLength(2);
    fireEvent.click(screen.getAllByText('×')[0]);

    fireEvent.click(screen.getByText('Projects'));
    fireEvent.change(screen.getByPlaceholderText('Project Name'), { target: { value: 'Analytical Engine' } });
    fireEvent.change(screen.getByPlaceholderText('Technologies (e.g., Python, Flask, React, PostgreSQL, Docker)'), { target: { value: 'Brass' } });
    fireEvent.change(screen.getByPlaceholderText('Short Description (for AI bullet generation)'), { target: { value: 'Computing' } });
    fireEvent.click(screen.getByText('Generate AI Bullet Points'));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await waitFor(() => expect(screen.getAllByPlaceholderText(/Project Detail/)[0]).toHaveValue('Generated bullet 1'));

    fireEvent.click(screen.getByText('Skills'));
    fireEvent.change(screen.getByPlaceholderText('Languages'), { target: { value: 'Math' } });

    fireEvent.click(screen.getByText('Preview Resume'));
    expect(screen.getByTestId('preview')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Close Preview'));

    fireEvent.click(screen.getByText('Logout'));
    expect(mockLogout).toHaveBeenCalled();
  });

  it('alerts when AI does not return bullets', async () => {
    mockCurrentUser = { email: 'user@example.com' };
    fetch.mockResolvedValue({ json: () => Promise.resolve({}) });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Projects'));
    fireEvent.change(screen.getByPlaceholderText('Project Name'), { target: { value: 'Sample' } });
    fireEvent.change(screen.getByPlaceholderText('Technologies (e.g., Python, Flask, React, PostgreSQL, Docker)'), { target: { value: 'Tech' } });
    fireEvent.change(screen.getByPlaceholderText('Short Description (for AI bullet generation)'), { target: { value: 'Desc' } });

    fireEvent.click(screen.getByText('Generate AI Bullet Points'));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(alert).toHaveBeenCalled();
  });
});
