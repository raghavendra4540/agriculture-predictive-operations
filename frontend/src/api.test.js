import { login } from './api';

describe('api client auth flow', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('surfaces backend failures instead of inventing a demo session', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(login('admin@coop.com', 'Password123!')).rejects.toThrow('Unable to reach the server');
  });
});
