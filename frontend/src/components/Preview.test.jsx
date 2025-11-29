import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Preview from './Preview.jsx';
import { vi } from 'vitest';

const baseFormData = {
  personal: {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '555-0100',
    linkedIn: 'https://linkedin.com/in/ada',
    github: 'https://github.com/ada'
  },
  education: [{ school: 'Analytical Academy', location: 'London', degree: 'Mathematician', startDate: '2020-01', endDate: '2024-05' }],
  experience: [{ title: 'Engineer', company: 'Difference Engine', location: 'London', startDate: '2021-01', endDate: '2024-01', points: ['Invented algorithms'] }],
  projects: [{ name: 'Analytical Engine', technologies: 'Brass', date: '2023-02', startDate: '2023-01', endDate: '2023-12', points: ['Calculated numbers'], description: 'Build it' }],
  skills: { languages: 'Math', frameworks: 'Logic', developer_tools: 'Compass', libraries: 'Tables' }
};

const visibleSections = {
  personal: true,
  education: true,
  experience: true,
  projects: true,
  skills: true
};

describe('Preview', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('alert', vi.fn());
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() });
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows validation error when sections are incomplete', async () => {
    const minimalData = { ...baseFormData, personal: { ...baseFormData.personal, name: '' } };
    render(<Preview formData={minimalData} visibleSections={visibleSections} onClose={() => {}} />);

    fireEvent.click(screen.getByText('Generate PDF'));
    expect(await screen.findByText(/fill in all visible sections/i)).toBeInTheDocument();
  });

  it('requests a PDF when data is complete', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/pdf' },
      blob: () => Promise.resolve(blob)
    });

    const onClose = vi.fn();
    render(<Preview formData={baseFormData} visibleSections={visibleSections} onClose={onClose} />);

    fireEvent.click(screen.getByText('Generate PDF'));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/generate-pdf', expect.any(Object)));
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);

    fireEvent.click(screen.getByText('×'));
    expect(onClose).toHaveBeenCalled();
  });
});
