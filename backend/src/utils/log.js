// Error messages can contain emails, patient data or query arguments (Prisma puts
// them in the message), so only the type, the code and the code locations are logged.
export const logError = (context, err) => {
  const frames = String(err?.stack ?? '')
    .split('\n')
    .filter((line) => /^\s+at /.test(line))
    .slice(0, 6)
    .join('\n');
  const type = err?.name ?? 'Error';
  const code = err?.code ?? err?.type;
  console.error(`${context}: ${type}${code ? ` (${code})` : ''}\n${frames}`);
};
