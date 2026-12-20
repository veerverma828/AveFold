export const profile = {
  name: 'Veer Verma',
  role: 'AI Engineer Specialized in Full Stack',
  status: 'Open to opportunities',
  skills: ['React', 'JavaScript', 'Python'],
  portfolio: 'https://veerverma828.github.io/',
  email: 'veerverma828@gmail.com',
};

export function createVCard(person) {
  const escape = (value) => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  return [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${escape(person.name)}`,
    `N:${escape(person.name)};;;;`, `TITLE:${escape(person.role)}`,
    `EMAIL:${escape(person.email)}`, `URL:${escape(person.portfolio)}`, 'END:VCARD', '',
  ].join('\r\n');
}
