export function formatCurrency(amount: number): string {
  return 'â‚¹' + amount.toLocaleString('en-IN');
}

export function formatDate(dateString: string): string {
  const d = new Date(dateString);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
