const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { generateLatexContent, createPdfStream } = require('./generateLatexContent');
const { latexEscape } = require('./latexEscape');

test('latexEscape returns empty string for non-string values', () => {
  assert.equal(latexEscape(null), '');
  assert.equal(latexEscape(42), '');
});

test('latexEscape escapes LaTeX special characters', () => {
  const input = "Escape \\ { } $ & % # ^ _ ~ \" ' characters";
  const escaped = latexEscape(input);

  assert.ok(escaped.includes('\\textbackslash\\{\\}'));
  assert.ok(escaped.includes('\\{'));
  assert.ok(escaped.includes('\\}'));
  assert.ok(escaped.includes('\\$'));
  assert.ok(escaped.includes('\\&'));
  assert.ok(escaped.includes('\\%'));
  assert.ok(escaped.includes('\\#'));
  assert.ok(escaped.includes('\\textasciicircum{}'));
  assert.ok(escaped.includes('\\_'));
  assert.ok(escaped.includes('\\textasciitilde{}'));
  assert.ok(escaped.includes("''"));
});

test('generateLatexContent builds LaTeX with all sections and escapes values', () => {
  const formData = {
    personal: {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+1 555-1234',
      address: '123 Main St',
      linkedIn: 'https://linkedin.com/in/jane',
      github: 'https://github.com/jane',
    },
    education: [
      {
        school: 'University X',
        degree: 'B.S. Computer Science',
        location: 'City',
        startDate: '2020-01',
        endDate: '2024-05',
      },
      {
        school: 'Community College',
      },
      {
        degree: 'Certificate in Testing',
      },
    ],
    experience: [
      {
        title: 'Engineer',
        company: 'Tech Co',
        location: 'Remote',
        startDate: '2024-06',
        endDate: '2025-01',
        points: ['Built features', '   Improved coverage  '],
      },
      {
        title: 'No Points Yet',
        company: 'Another Co',
        startDate: '2023-01',
        endDate: '2023-12',
      },
      {
        company: 'Advisory LLC',
        points: ['   '],
      },
    ],
    projects: [
      {
        name: 'Resume Builder',
        technologies: 'React, Node',
        startDate: '2023-02',
        endDate: '2023-06',
        points: ['Implemented exporter', ' '],
      },
      {
        name: 'Helper Tool',
        points: ['   '],
      },
      {
        startDate: '2024-01',
        endDate: '2024-02',
      },
    ],
    skills: {
      languages: 'JavaScript',
      frameworks: 'React',
      developer_tools: 'Git',
      libraries: 'Jest',
    },
  };

  const visibleSectionsAll = {
    personal: true,
    education: true,
    experience: true,
    projects: true,
    skills: true,
  };

  const latex = generateLatexContent(formData, visibleSectionsAll);

  assert.ok(latex.includes('Jane Doe'));
  assert.ok(latex.includes('jane@example.com'));
  assert.ok(latex.includes('University X'));
  assert.ok(latex.includes('\\section*{\\textbf{EXPERIENCE}'));
  assert.ok(latex.includes('Built features'));
  assert.ok(latex.includes('Resume Builder'));
  assert.ok(latex.includes('Programming Languages'));
  assert.ok(latex.includes('\\textit{Technologies: React, Node}'));
  assert.ok(!latex.includes('Improved coverage  '));
});

test('generateLatexContent skips invisible or empty fields', () => {
  const formData = {
    personal: {},
    education: [{}],
    experience: [{}],
    projects: [{}],
    skills: {},
  };

  const latex = generateLatexContent(formData, {
    personal: true,
    education: true,
    experience: true,
    projects: true,
    skills: true,
  });

  assert.ok(!latex.includes('centering \\huge'));
  assert.ok(!latex.includes('mailto'));
  assert.ok(!latex.includes('\\section*{\\textbf{EDUCATION}'));
  assert.ok(!latex.includes('EXPERIENCE'));
  assert.ok(!latex.includes('PROJECTS'));
  assert.ok(!latex.includes('Technologies:'));
  assert.ok(!latex.includes('TECHNICAL SKILLS'));
});

test('generateLatexContent omits all sections when toggled off', () => {
  const formData = { personal: { name: 'John' } };

  const latex = generateLatexContent(formData, {
    personal: false,
    education: false,
    experience: false,
    projects: false,
    skills: false,
  });

  assert.ok(!latex.includes('John'));
  assert.ok(!latex.includes('section*'));
});

test('createPdfStream creates a readable stream for LaTeX content', async () => {
  let passedInput;
  const mockLatex = (input) => {
    passedInput = input;
    return { mocked: true };
  };

  const stream = createPdfStream('sample latex', mockLatex);

  assert.deepEqual(stream, { mocked: true });
  assert.ok(passedInput instanceof Readable);

  let collected = '';
  for await (const chunk of passedInput) {
    collected += chunk.toString();
  }

  assert.equal(collected, 'sample latex');
});
