import { render, screen } from '@testing-library/react';
import App from './App.jsx';
import { vi } from 'vitest';

vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }) => <div data-testid="auth-provider">{children}</div>
}));

vi.mock('./pages/Home.jsx', () => ({ default: () => <div>Home Page</div> }));
vi.mock('./pages/Login.jsx', () => ({ default: () => <div>Login Page</div> }));
vi.mock('./pages/Dashboard.jsx', () => ({ default: () => <div>Dashboard Page</div> }));
vi.mock('./pages/pagenotfound.jsx', () => ({ default: () => <div>Not Found Page</div> }));

describe('App routing', () => {
  it('renders the home route by default', () => {
    render(<App />);
    expect(screen.getByText('Home Page')).toBeInTheDocument();
    expect(screen.getByTestId('auth-provider')).toBeInTheDocument();
  });

  it('renders the login route when hash matches', () => {
    window.location.hash = '#/login';
    render(<App />);
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });
});
