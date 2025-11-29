const test = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('stream');
const { createApp, startServer } = require('./server');

function buildApp(overrides = {}) {
  return createApp({
    aiClient: overrides.aiClient,
    latexEscape: overrides.latexEscape,
    generateLatexContent: overrides.generateLatexContent,
    createPdfStream: overrides.createPdfStream,
  });
}

function collectPort(server) {
  const address = server.address();
  return typeof address === 'string' ? address : address.port;
}

test('returns validation error when AI bullet inputs are missing', async () => {
  const app = buildApp({
    aiClient: {
      models: {
        generateContent: () => {
          throw new Error('should not be called');
        },
      },
    },
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/ai/generate-bullets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, 'Missing required fields.');

  await new Promise((resolve) => server.close(resolve));
});

test('returns bullet points from the AI client response', async () => {
  const prompts = [];
  const app = buildApp({
    aiClient: {
      models: {
        generateContent: async ({ contents }) => {
          prompts.push(contents);
          return { text: '- First bullet\n- Second bullet' };
        },
      },
    },
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/ai/generate-bullets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Project X',
      technologies: 'Node.js, Express',
      description: 'An example project',
    }),
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.bullets, ['First bullet', 'Second bullet']);
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /Project X/);

  await new Promise((resolve) => server.close(resolve));
});

test('handles AI client failures gracefully', async () => {
  const app = buildApp({
    aiClient: {
      models: {
        generateContent: async () => {
          throw new Error('API offline');
        },
      },
    },
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/ai/generate-bullets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Project X',
      technologies: 'Node.js',
      description: 'An example project',
    }),
  });

  assert.equal(response.status, 500);
  const body = await response.json();
  assert.equal(body.error, 'Failed to generate bullet points.');

  await new Promise((resolve) => server.close(resolve));
});

test('returns validation error when PDF data is missing', async () => {
  const app = buildApp({
    generateLatexContent: () => 'content',
    createPdfStream: () => new PassThrough(),
    latexEscape: (value) => value,
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/api/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, 'Missing required data');

  await new Promise((resolve) => server.close(resolve));
});

test('streams generated PDFs with escaped filenames', async () => {
  const latexCalls = [];
  const app = buildApp({
    generateLatexContent: (formData, sections) => {
      latexCalls.push({ formData, sections });
      return 'latex-body';
    },
    latexEscape: (value) => `${value}-safe`,
    createPdfStream: () => {
      const stream = new PassThrough();
      queueMicrotask(() => {
        stream.write('PDF binary');
        stream.end();
      });
      return stream;
    },
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/api/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      formData: { personal: { name: 'Jane Doe' } },
      visibleSections: ['personal'],
    }),
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="Jane Doe-safe.pdf"');
  assert.deepEqual(latexCalls[0], {
    formData: { personal: { name: 'Jane Doe' } },
    sections: ['personal'],
  });
  const body = await response.text();
  assert.equal(body, 'PDF binary');

  await new Promise((resolve) => server.close(resolve));
});

test('returns a 500 when the PDF stream emits an error', async () => {
  const app = buildApp({
    generateLatexContent: () => 'latex-body',
    latexEscape: (value) => value,
    createPdfStream: () => {
      const stream = new PassThrough();
      queueMicrotask(() => stream.emit('error', new Error('compile failed')));
      return stream;
    },
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/api/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      formData: { personal: { name: 'Jane Doe' } },
      visibleSections: ['personal'],
    }),
  });

  assert.equal(response.status, 500);
  const body = await response.json();
  assert.equal(body.error, 'Failed to compile LaTeX to PDF');

  await new Promise((resolve) => server.close(resolve));
});

test('captures synchronous PDF generation failures', async () => {
  const app = buildApp({
    generateLatexContent: () => {
      throw new Error('invalid latex');
    },
    latexEscape: (value) => value,
  });

  const server = app.listen(0);
  const port = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${port}/api/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      formData: { personal: { name: 'Jane Doe' } },
      visibleSections: ['personal'],
    }),
  });

  assert.equal(response.status, 500);
  const body = await response.json();
  assert.equal(body.error, 'Failed to generate PDF: invalid latex');

  await new Promise((resolve) => server.close(resolve));
});

test('startServer boots an application on the provided port', async () => {
  let listenedPort;
  // The server helper should return the live server instance.
  const server = startServer(0, {
    generateLatexContent: () => 'latex-body',
    latexEscape: (value) => value,
    createPdfStream: () => {
      const stream = new PassThrough();
      queueMicrotask(() => stream.end('pdf'));
      return stream;
    },
    aiClient: {
      models: {
        generateContent: async () => ({ text: '- bullet' }),
      },
    },
  });

  listenedPort = collectPort(server);

  const response = await fetch(`http://127.0.0.1:${listenedPort}/api/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      formData: { personal: { name: 'Jane Doe' } },
      visibleSections: ['personal'],
    }),
  });

  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'pdf');

  await new Promise((resolve) => server.close(resolve));
});
