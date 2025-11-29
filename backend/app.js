require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require("@google/genai");
const { latexEscape } = require('./utils/latexEscape');
const { generateLatexContent, createPdfStream } = require('./utils/generateLatexContent');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

function createApp({
  aiClient = new GoogleGenAI({ apiKey: GEMINI_API_KEY }),
  latexEscape: latexEscapeImpl = latexEscape,
  generateLatexContent: generateLatexContentImpl = generateLatexContent,
  createPdfStream: createPdfStreamImpl = createPdfStream,
} = {}) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  }));
  app.options('*', cors());

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.post('/ai/generate-bullets', async (req, res) => {
    const { name, technologies, description } = req.body;
    if (!name || !technologies || !description) {
      return res.status(400).json({ error: 'Missing required fields.' });
    }

    try {
      const prompt = `You are an expert resume writer. Given the following project details, generate 3-5 concise, impactful resume bullet points (in plain text, no numbering, no markdown, no extra text):\n\nProject Name: ${name}\nTechnologies: ${technologies}\nDescription: ${description}\n\nBullet Points:`;

      const result = await aiClient.models.generateContent({
        model: 'gemini-2.0-flash-001',
        contents: prompt,
      });

      const text = result.text || '';
      const bullets = text.split(/\n|\r/)
        .map(line => line.replace(/^[-\u2022*\d.\s]+/, '').trim())
        .filter(Boolean);

      res.json({ bullets });
    } catch (err) {
      console.error('Gemini API error:', err);
      res.status(500).json({ error: 'Failed to generate bullet points.' });
    }
  });

  app.post('/api/generate-pdf', async (req, res) => {
    const { formData, visibleSections } = req.body;

    if (!formData || !visibleSections) {
      return res.status(400).json({ error: 'Missing required data' });
    }

    try {
      const latexContent = generateLatexContentImpl(formData, visibleSections);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${latexEscapeImpl(formData.personal.name || 'resume')}.pdf"`);

      const pdfStream = createPdfStreamImpl(latexContent);

      pdfStream.on('error', (err) => {
        console.error('LaTeX compile error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to compile LaTeX to PDF' });
        } else {
          res.end();
        }
      });

      res.on('close', () => {
        pdfStream.destroy();
      });

      pdfStream.pipe(res);
    } catch (error) {
      console.error('PDF generation error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to generate PDF: ' + error.message });
      }
    }
  });

  return app;
}

module.exports = { createApp };
