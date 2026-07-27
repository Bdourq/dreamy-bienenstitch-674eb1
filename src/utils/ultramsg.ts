export interface UltraMsgSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Sends a WhatsApp message via UltraMsg, proxied through a Netlify function so the
 * UltraMsg instance ID and token stay server-side and never reach the browser bundle.
 */
export async function sendUltraMsgWhatsApp(
  phone: string,
  message: string
): Promise<UltraMsgSendResult> {
  try {
    const response = await fetch('/api/send-whatsapp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone, message }),
    });

    const data = await response.json();

    if (data && data.success) {
      return { success: true, messageId: data.messageId };
    }

    return {
      success: false,
      error: data?.error || 'تعذر إرسال الرسالة من الترا مسج',
    };
  } catch (err: any) {
    console.error('UltraMsg send error:', err);
    return {
      success: false,
      error: err.message || 'حدث خطأ أثناء الاتصال بسيرفر UltraMsg',
    };
  }
}
