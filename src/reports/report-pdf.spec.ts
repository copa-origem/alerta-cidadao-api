import { renderReportPdf, type ReportProblem } from './report-pdf';

const problem = {
    status: 'OPEN',
    description: 'Deep pothole',
    imageUrl: 'https://example.com/photo.jpg',
    createdAt: new Date('2026-01-01T12:00:00Z'),
    issueType: { title: 'Buraco', category: { name: 'Infraestrutura Urbana' } },
    author: { name: null },
} as unknown as ReportProblem;

describe('renderReportPdf', () => {
    it.each([
        ['an empty list', []],
        ['many problems', Array.from({ length: 30 }, () => problem)],
    ])('should render %s', async (_name, problems) => {
        const pdf = await renderReportPdf(problems);

        expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
        expect(pdf.subarray(-6).toString()).toContain('%%EOF');
    });
});
