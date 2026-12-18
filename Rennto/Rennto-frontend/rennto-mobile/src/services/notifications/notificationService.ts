export const sendPushNotification = async (title: string, message: string) => {
  return { success: true, title, message };
};
