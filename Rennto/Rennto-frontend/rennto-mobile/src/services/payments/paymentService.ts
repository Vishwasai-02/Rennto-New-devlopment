export const initiatePayment = async (amount: number, description: string) => {
  return { transactionId: 'tx-' + Date.now(), amount, status: 'success' };
};
