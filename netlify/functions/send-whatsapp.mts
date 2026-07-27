import type { Config } from '@netlify/functions';

function normalizeJordanianPhone(phone: string): string {
  const rawDigits = phone.replace(/\D/g, '');
  if (rawDigits.startsWith('962')) return rawDigits;
  if (rawDigits.startsWith('0')) return '962' + rawDigits.slice(1);
  return '962' + rawDigits;
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return Response.json({ success: false, error: 'Method not allowed' }, { status: 405 });
  }

  const instanceId = Netlify.env.get('ULTRAMSG_INSTANCE_ID');
  const token = Netlify.env.get('ULTRAMSG_TOKEN');

  if (!instanceId || !token) {
    return Response.json({
      success: false,
      error: 'يرجى إعداد ULTRAMSG_INSTANCE_ID و ULTRAMSG_TOKEN في متغيرات البيئة لتفعيل الإرسال التلقائي عبر واتساب',
    });
  }

  let phone: unknown;
  let message: unknown;
  try {
    const body = await req.json();
    phone = body.phone;
    message = body.message;
  } catch {
    return Response.json({ success: false, error: 'طلب غير صالح' }, { status: 400 });
  }

  if (typeof phone !== 'string' || !phone.trim() || typeof message !== 'string' || !message.trim()) {
    return Response.json({ success: false, error: 'رقم الهاتف ونص الرسالة مطلوبان' }, { status: 400 });
  }

  try {
    const params = new URLSearchParams();
    params.append('token', token);
    params.append('to', normalizeJordanianPhone(phone));
    params.append('body', message);
    params.append('priority', '10');

    const response = await fetch(`https://api.ultramsg.com/${instanceId}/messages/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data: any = await response.json();

    if (data && (data.sent === 'true' || data.sent === true || data.id)) {
      return Response.json({ success: true, messageId: data.id ? String(data.id) : String(data.sent) });
    }

    return Response.json({
      success: false,
      error: data?.error || data?.message || (typeof data === 'string' ? data : 'تعذر إرسال الرسالة من الترا مسج'),
    });
  } catch (err: any) {
    console.error('UltraMsg API call error:', err);
    return Response.json({
      success: false,
      error: err?.message || 'حدث خطأ أثناء الاتصال بسيرفر UltraMsg',
    });
  }
};

export const config: Config = {
  path: '/api/send-whatsapp',
};
