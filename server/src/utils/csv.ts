/**
 * Minimal, dependency-free CSV parser.
 *
 * Handles quoted fields, escaped double-quotes ("") inside quotes, and
 * commas / newlines within quoted values. Returns an array of row objects
 * keyed by the header row.
 */
export function parseCsv(input: string): Record<string, string>[] {
    const rows = splitRows(input);
    if (rows.length === 0) return [];

    const headers = rows[0].map((h) => h.trim());
    const records: Record<string, string>[] = [];

    for (let i = 1; i < rows.length; i++) {
        const cells = rows[i];
        // Skip fully empty lines
        if (cells.length === 1 && cells[0].trim() === '') continue;

        const record: Record<string, string> = {};
        headers.forEach((header, idx) => {
            record[header] = (cells[idx] ?? '').trim();
        });
        records.push(record);
    }

    return records;
}

/**
 * Tokenise raw CSV text into an array of rows, each an array of cell strings.
 */
function splitRows(input: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;

    const text = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotes) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++; // skip escaped quote
                } else {
                    inQuotes = false;
                }
            } else {
                field += char;
            }
            continue;
        }

        if (char === '"') {
            inQuotes = true;
        } else if (char === ',') {
            row.push(field);
            field = '';
        } else if (char === '\n') {
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += char;
        }
    }

    // Flush the final field/row
    if (field !== '' || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}
