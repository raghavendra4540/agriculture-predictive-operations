import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the agriculture command center heading', () => {
  render(<App />);
  expect(screen.getByText(/agriculture predictive operations command center/i)).toBeInTheDocument();
});
