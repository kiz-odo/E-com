import { parseCsv } from '../../utils/csv';

describe('parseCsv', () => {
    it('parses a simple CSV with a header row', () => {
        const rows = parseCsv('name_en,basePrice,stock\nCarrot,350,100\nTomato,150,50');
        expect(rows).toHaveLength(2);
        expect(rows[0]).toEqual({ name_en: 'Carrot', basePrice: '350', stock: '100' });
        expect(rows[1]).toEqual({ name_en: 'Tomato', basePrice: '150', stock: '50' });
    });

    it('trims header and cell whitespace', () => {
        const rows = parseCsv(' name_en , stock \n  Carrot ,  100 ');
        expect(rows[0]).toEqual({ name_en: 'Carrot', stock: '100' });
    });

    it('handles quoted fields containing commas', () => {
        const rows = parseCsv('name_en,description_en\nCarrot,"Fresh, organic carrots"');
        expect(rows[0].description_en).toBe('Fresh, organic carrots');
    });

    it('handles escaped double-quotes inside quoted fields', () => {
        const rows = parseCsv('name_en,note\nCarrot,"He said ""fresh"""');
        expect(rows[0].note).toBe('He said "fresh"');
    });

    it('handles newlines inside quoted fields', () => {
        const rows = parseCsv('name_en,note\nCarrot,"line1\nline2"');
        expect(rows).toHaveLength(1);
        expect(rows[0].note).toBe('line1\nline2');
    });

    it('supports CRLF line endings', () => {
        const rows = parseCsv('name_en,stock\r\nCarrot,100\r\nTomato,50');
        expect(rows).toHaveLength(2);
        expect(rows[1]).toEqual({ name_en: 'Tomato', stock: '50' });
    });

    it('skips fully blank lines', () => {
        const rows = parseCsv('name_en,stock\nCarrot,100\n\nTomato,50\n');
        expect(rows).toHaveLength(2);
    });

    it('returns an empty array for empty input', () => {
        expect(parseCsv('')).toEqual([]);
    });

    it('fills missing trailing cells with empty strings', () => {
        const rows = parseCsv('name_en,name_si,stock\nCarrot,කැරට්');
        expect(rows[0]).toEqual({ name_en: 'Carrot', name_si: 'කැරට්', stock: '' });
    });
});
