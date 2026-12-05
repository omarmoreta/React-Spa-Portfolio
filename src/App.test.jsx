import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

test("renders the portfolio navigation", async () => {
  render(<App />);
  expect(
    (await screen.findAllByRole("link", { name: /home/i })).length
  ).toBeGreaterThan(0);
});
