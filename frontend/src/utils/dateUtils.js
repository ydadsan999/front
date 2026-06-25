// Date / timezone utility functions

export const BANGKOK_TIME_ZONE = 'Asia/Bangkok';

export const getBangkokDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BANGKOK_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date).reduce((acc, part) => {
    if (part.type !== 'literal') {
      acc[part.type] = part.value;
    }
    return acc;
  }, {});

  return `${parts.year}-${parts.month}-${parts.day}`;
};

export const getCsvDateFromFileName = (fileName) => {
  const match = (fileName || '').match(/_(\d{4}-\d{2}-\d{2})[ T]/);
  return match ? match[1] : getBangkokDateString();
};

export const getScannedAtFromCsvTime = (timeValue, fallbackDate) => {
  const trimmed = (timeValue || '').trim();
  if (!trimmed) return null;

  const fullDate = new Date(trimmed);
  if (!Number.isNaN(fullDate.getTime())) return fullDate.toISOString();

  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const seconds = match[3] || '00';
  const meridiem = match[4]?.toUpperCase();

  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  return `${fallbackDate}T${String(hours).padStart(2, '0')}:${minutes}:${seconds}+07:00`;
};

export const formatNumber = (value) => {
  const number = parseInt(value, 10);
  if (!Number.isFinite(number)) return value;
  return number.toLocaleString('en-US');
};
