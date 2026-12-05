import { jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const phone = String(payload?.user?.phone || '').replace(/\D/g, '');
    const otp = String(payload?.sms?.otp || '');

    if (!phone || !otp) {
      return jsonResponse({ error: 'Missing phone or otp in hook payload' }, 400);
    }

    const phoneNumberId = Deno.env.get('META_WA_PHONE_NUMBER_ID');
    const accessToken = Deno.env.get('META_WA_ACCESS_TOKEN');
    const templateName = Deno.env.get('META_WA_TEMPLATE_NAME') || 'bb_otp_auth';

    if (!phoneNumberId || !accessToken) {
      return jsonResponse({ error: 'Meta WhatsApp credentials not configured' }, 500);
    }

    const waRes = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phone,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: otp }],
              },
              {
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [{ type: 'text', text: otp }],
              },
            ],
          },
        }),
      }
    );

    const waData = await waRes.json();
    if (!waRes.ok) {
      console.error('Meta WhatsApp API error:', waData);
      return jsonResponse({ error: waData?.error?.message || 'WhatsApp send failed' }, 502);
    }

    return jsonResponse({ ok: true, messageId: waData?.messages?.[0]?.id });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
