import { buildReportWhere } from './report-filters';

describe('buildReportWhere', () => {
    it('should not filter when there are no filters', () => {
        expect(buildReportWhere()).toEqual({ hiddenAt: null });
    });

    it('should filter by status and category', () => {
        expect(buildReportWhere({ status: 'OPEN', categoryId: 'cat-1' })).toEqual({
            hiddenAt: null,
            status: 'OPEN',
            issueType: { categoryId: 'cat-1' },
        });
    });

    it('should accept only the start date', () => {
        expect(buildReportWhere({ startDate: '2026-01-01' })).toEqual({
            hiddenAt: null,
            createdAt: { gte: new Date('2026-01-01T03:00:00.000Z') },
        });
    });

    it('should include the whole end date', () => {
        expect(buildReportWhere({ endDate: '2026-01-31' })).toEqual({
            hiddenAt: null,
            createdAt: { lte: new Date('2026-02-01T02:59:59.999Z') },
        });
    });
});
