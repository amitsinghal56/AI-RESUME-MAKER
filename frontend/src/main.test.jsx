import { vi } from 'vitest';

const renderMock = vi.fn();
const rootMock = { render: renderMock };
const createRootMock = vi.fn(() => rootMock);

vi.mock('react-dom/client', () => ({
  createRoot: createRootMock
}));

vi.mock('./App.jsx', () => ({ default: () => <div>App Root</div> }));

describe('main entry point', () => {
  it('creates and renders the React application', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    await import('./main.jsx');

    expect(createRootMock).toHaveBeenCalledWith(document.getElementById('root'));
    expect(rootMock.render).toHaveBeenCalledTimes(1);
    expect(rootMock.render.mock.calls[0][0].type).toBe('div');
  });
});
