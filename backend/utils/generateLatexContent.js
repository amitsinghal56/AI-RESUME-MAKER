const { Readable } = require('stream');
const latex = require('node-latex');
const { latexEscape } = require('./latexEscape');

function generateLatexContent(formData, visibleSections) {
    const formatMonth = (dateStr) => {
        if (!dateStr) return '';
        const [year, month] = dateStr.split('-');
        const monthNames = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
        ];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    };

    let latexContent = `\\documentclass[letterpaper,11pt]{article}
\\usepackage[left=0.75in,top=0.75in,right=0.75in,bottom=0.75in]{geometry}
\\usepackage{enumitem}
\\usepackage{times}
\\usepackage{hyperref}
\\usepackage{xcolor}

\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0pt}
\\renewcommand{\\baselinestretch}{1.0}

\\hypersetup{
    colorlinks=true,
    linkcolor=black,
    urlcolor=blue,
    pdfborder={0 0 0}
}

\\begin{document}

`;

    if (visibleSections.personal && formData.personal) {
        if (formData.personal.name) {
            latexContent += `{\\centering \\huge \\textbf{${latexEscape(formData.personal.name)}} \\\\[0.1cm]}

`;
        }

        const contactInfo = [];
        if (formData.personal.email) contactInfo.push(`\\href{mailto:${latexEscape(formData.personal.email)}}{${latexEscape(formData.personal.email)}}`);
        if (formData.personal.phone) contactInfo.push(latexEscape(formData.personal.phone));
        if (formData.personal.address) contactInfo.push(latexEscape(formData.personal.address));
        if (formData.personal.linkedIn) contactInfo.push(`\\href{${latexEscape(formData.personal.linkedIn)}}{${latexEscape(formData.personal.linkedIn)}}`);
        if (formData.personal.github) contactInfo.push(`\\href{${latexEscape(formData.personal.github)}}{${latexEscape(formData.personal.github)}}`);

        if (contactInfo.length > 0) {
            latexContent += `{\\centering ${contactInfo.join(' $\\mid$ ')} \\\\[0.3cm]}

`;
        }
    }

    if (visibleSections.education && formData.education && formData.education.length > 0) {
        const validEducation = formData.education.filter(edu => edu.school || edu.degree || edu.startDate || edu.endDate);
        if (validEducation.length > 0) {
            latexContent += `\\section*{\\textbf{EDUCATION}}
\\hrule
\\vspace{0.2cm}

`;
            validEducation.forEach(edu => {
                const startDate = formatMonth(edu.startDate);
                const endDate = formatMonth(edu.endDate);
                const dateRange = [startDate, endDate].filter(Boolean).join(' - ') || '';

                latexContent += `\\textbf{${latexEscape(edu.school || '')}}`;
                if (edu.location) latexContent += ` \\hfill ${latexEscape(edu.location)}`;
                latexContent += ` \\\n`;

                if (edu.degree) {
                    latexContent += `${latexEscape(edu.degree)}`;
                    if (dateRange) latexContent += ` \\hfill ${latexEscape(dateRange)}`;
                    latexContent += ` \\\\[0.3cm]
`;
                }
            });
        }
    }

    if (visibleSections.experience && formData.experience && formData.experience.length > 0) {
        const validExperience = formData.experience.filter(exp => exp.company || exp.title || exp.startDate || exp.endDate);
        if (validExperience.length > 0) {
            latexContent += `\\section*{\\textbf{EXPERIENCE}}
\\hrule
\\vspace{0.2cm}

`;
            validExperience.forEach(exp => {
                const startDate = formatMonth(exp.startDate);
                const endDate = formatMonth(exp.endDate);
                const dateRange = [startDate, endDate].filter(Boolean).join(' - ') || '';

                latexContent += `\\textbf{${latexEscape(exp.title || '')}}`;
                if (dateRange) latexContent += ` \\hfill ${latexEscape(dateRange)}`;
                latexContent += ` \\\n`;

                if (exp.company) {
                    latexContent += `\\textit{${latexEscape(exp.company)}}`;
                    if (exp.location) latexContent += ` \\hfill ${latexEscape(exp.location)}`;
                    latexContent += ` \\\n`;
                }

                if (exp.points && exp.points.length > 0) {
                    const validPoints = exp.points.filter(point => point.trim());
                    if (validPoints.length > 0) {
                        latexContent += `\\begin{itemize}[leftmargin=0.15in, topsep=0pt, partopsep=0pt, itemsep=2pt]
`;
                        validPoints.forEach(point => {
                            latexContent += `\\item ${latexEscape(point.trim())}
`;
                        });
                        latexContent += `\\end{itemize}
`;
                    }
                }
                latexContent += `\\vspace{0.2cm}
`;
            });
        }
    }

    if (visibleSections.projects && formData.projects && formData.projects.length > 0) {
        const validProjects = formData.projects.filter(proj => proj.name || proj.startDate || proj.endDate);
        if (validProjects.length > 0) {
            latexContent += `\\section*{\\textbf{PROJECTS}}
\\hrule
\\vspace{0.2cm}

`;
            validProjects.forEach(proj => {
                const startDate = formatMonth(proj.startDate);
                const endDate = formatMonth(proj.endDate);
                const dateRange = [startDate, endDate].filter(Boolean).join(' - ') || '';

                latexContent += `\\textbf{${latexEscape(proj.name || '')}}`;
                if (dateRange) latexContent += ` \\hfill ${latexEscape(dateRange)}`;
                latexContent += ` \\\n`;

                if (proj.technologies) {
                    latexContent += `\\textit{Technologies: ${latexEscape(proj.technologies)}} \\\n`;
                }

                if (proj.points && proj.points.length > 0) {
                    const validPoints = proj.points.filter(point => point.trim());
                    if (validPoints.length > 0) {
                        latexContent += `\\begin{itemize}[leftmargin=0.15in, topsep=0pt, partopsep=0pt, itemsep=2pt]
`;
                        validPoints.forEach(point => {
                            latexContent += `\\item ${latexEscape(point.trim())}
`;
                        });
                        latexContent += `\\end{itemize}
`;
                    }
                }
                latexContent += `\\vspace{0.2cm}
`;
            });
        }
    }

    if (visibleSections.skills && formData.skills) {
        const skillCategories = [];
        if (formData.skills.languages) skillCategories.push(`\\textbf{Programming Languages:} ${latexEscape(formData.skills.languages)}`);
        if (formData.skills.frameworks) skillCategories.push(`\\textbf{Frameworks:} ${latexEscape(formData.skills.frameworks)}`);
        if (formData.skills.developer_tools) skillCategories.push(`\\textbf{Developer Tools:} ${latexEscape(formData.skills.developer_tools)}`);
        if (formData.skills.libraries) skillCategories.push(`\\textbf{Libraries:} ${latexEscape(formData.skills.libraries)}`);

        if (skillCategories.length > 0) {
            latexContent += `\\section*{\\textbf{TECHNICAL SKILLS}}
\\hrule
\\vspace{0.2cm}

`;
            skillCategories.forEach(category => {
                latexContent += `${category} \\\n`;
            });
        }
    }

    latexContent += `\\end{document}`;

    return latexContent;
}

function createPdfStream(latexContent, latexRenderer = latex) {
    const inputStream = Readable.from([latexContent]);
    return latexRenderer(inputStream);
}

module.exports = { generateLatexContent, createPdfStream };
