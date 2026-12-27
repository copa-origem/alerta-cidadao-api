import { Prisma, StatusType } from '@prisma/client';
import PDFDocument from 'pdfkit';

export type ReportProblem = Prisma.ProblemGetPayload<{
    include: { issueType: { include: { category: true } }; author: true };
}>;

const TIME_ZONE = 'America/Sao_Paulo';
const STATUS_LABELS: Record<StatusType, string> = {
    OPEN: 'Aberto',
    SOLVED: 'Resolvido',
};

const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { timeZone: TIME_ZONE });
const formatDateTime = (date: Date) => date.toLocaleString('pt-BR', { timeZone: TIME_ZONE });

export function renderReportPdf(problems: ReportProblem[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const chunks: Buffer[] = [];

        doc.on('data', (chunk: Buffer) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        writeHeader(doc);

        if (problems.length === 0) {
            doc.fontSize(14).text('Nenhum registro encontrado para os filtros selecionados.', { align: 'center' });
        }

        problems.forEach((problem, index) => writeProblem(doc, problem, index + 1));
        doc.end();
    });
}

function writeHeader(doc: PDFKit.PDFDocument) {
    doc.fontSize(20).text('Relatório de Problemas Urbanos', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Gerado em: ${formatDateTime(new Date())}`, { align: 'center' });
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
}

function writeProblem(doc: PDFKit.PDFDocument, problem: ReportProblem, position: number) {
    if (doc.y > 700) doc.addPage();

    doc.fontSize(14).font('Helvetica-Bold')
        .text(`#${position} - ${problem.issueType.title} (${problem.issueType.category.name})`);

    doc.fontSize(10).font('Helvetica').fillColor('black');
    doc.text(`Status: ${STATUS_LABELS[problem.status]}`);
    doc.text(`Data: ${formatDate(problem.createdAt)}`);
    doc.text(`Autor: ${problem.author.name || 'Anônimo'}`);

    doc.moveDown(0.5);
    doc.font('Helvetica-Oblique').text(`" ${problem.description} "`, { width: 400 });

    if (problem.imageUrl) {
        doc.fillColor('blue').text('Ver foto original', { link: problem.imageUrl, underline: true });
    }

    doc.fillColor('black');
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#cccccc').stroke();
    doc.moveDown();
}
