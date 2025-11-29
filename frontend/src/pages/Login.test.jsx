import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Login from './Login.jsx';

const mockNavigate = vi.fn();
const mockPopup = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: vi.fn(() => ({ providerId: 'google' })),
  signInWithPopup: (...args) => mockPopup(...args)
}));

vi.mock('../firebase/config', () => ({ auth: { app: 'test' } }));

describe('Login page', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockPopup.mockReset();
  });

  it('navigates to dashboard after successful login', async () => {
    mockPopup.mockResolvedValue({ user: { email: 'user@example.com' } });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => expect(mockPopup).toHaveBeenCalled());
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });

  it('shows an error when login fails', async () => {
    mockPopup.mockRejectedValue(new Error('no auth'));

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(await screen.findByText('no auth')).toBeInTheDocument();
  });
});
