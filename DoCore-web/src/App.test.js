import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('axios', () => {
  const instance = {
    interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } },
  };
  // On start the app asks /auth/refresh for a session; a 401 means signed out.
  const post = jest.fn(() => Promise.reject({ response: { status: 401 } }));
  return { __esModule: true, default: { create: () => instance, post } };
});

beforeEach(() => localStorage.clear());

test('a signed-out visitor at / sees the landing page, which leads to sign-up and log in', async () => {
  window.history.pushState({}, '', '/');
  render(<App />);
  expect(await screen.findByRole('heading', { level: 1, name: /turn what you know into/i })).toBeInTheDocument();
  const getStarted = screen.getAllByRole('link', { name: /get started/i });
  expect(getStarted.length).toBeGreaterThan(0);
  getStarted.forEach((link) => expect(link).toHaveAttribute('href', '/register'));
  screen.getAllByRole('link', { name: /^log in$/i }).forEach((link) => expect(link).toHaveAttribute('href', '/login'));
});

test('sign-up starts at step 1: name and specialty', async () => {
  window.history.pushState({}, '', '/register');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /let’s make your first posts/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /cardiology/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login');
});
