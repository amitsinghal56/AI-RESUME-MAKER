import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext.jsx';

const mockSignOut = vi.fn(() => Promise.resolve());
const unsubscribe = vi.fn();

vi.mock('../firebase/config', () => ({ auth: {} }));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((auth, cb) => {
    cb({ email: 'user@example.com' });
    return unsubscribe;
  }),
  signOut: mockSignOut
}));

function Consumer() {
  const { currentUser, logout } = useAuth();
  return (
    <div>
      <span data-testid="user">{currentUser ? currentUser.email : 'none'}</span>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  it('provides the authenticated user and logout handler', async () => {
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('user@example.com'));

    fireEvent.click(screen.getByText('Logout'));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
