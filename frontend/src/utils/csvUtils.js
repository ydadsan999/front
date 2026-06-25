// CSV utility functions

export const escapeCsvValue = (value) => {
  const stringValue = value == null ? '' : String(value);
  return /[",\r\n]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
};

export const formatCsvRow = (row) => row.map(escapeCsvValue).join(',');

export const parseCsvLine = (line) => {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current);
  return values;
};

export const normalizeScanCsvColumns = (columns) => {
  if (columns.length <= 8) return columns;
  return [
    columns.slice(0, columns.length - 7).join(','),
    ...columns.slice(-7)
  ];
};

export const exportToExcel = (data, filename) => {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }
  const headers = Object.keys(data[0]);
  const csvContent = [
    formatCsvRow(headers),
    ...data.map(row => formatCsvRow(headers.map(header => row[header] ?? '')))
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
