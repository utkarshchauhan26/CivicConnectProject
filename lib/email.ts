interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html: string;
}

export const sendEmail = async ({ to, subject, text, html }: EmailOptions) => {
  // Mock email sending for now
  console.log('--- MOCK EMAIL SEND ---');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Text: ${text || 'N/A'}`);
  console.log('--- END MOCK EMAIL ---');

  return { success: true, mocked: true };
};
