/**
 * Configurable Indian SMS OTP delivery module.
 * Supported SMS_PROVIDER values: msg91 | fast2sms | twilio | webhook
 *
 * Security invariants:
 * - Never returns or logs plaintext OTP codes in production.
 * - Never simulates/fakes SMS delivery when credentials are absent.
 */

export function normalizeIndianMobile(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  let ten = digits;
  if (digits.length === 12 && digits.startsWith('91')) ten = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) ten = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return ten;
}

export function maskMobile(tenDigit: string): string {
  if (tenDigit.length !== 10) return '**********';
  return `${tenDigit.slice(0, 2)}******${tenDigit.slice(8)}`;
}

export function getSmsProviderStatus(): {
  configured: boolean;
  provider: string;
} {
  const provider = (process.env.SMS_PROVIDER || '').trim().toLowerCase();
  if (provider === 'msg91') {
    return {
      provider,
      configured: Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID),
    };
  }
  if (provider === 'fast2sms') {
    return {
      provider,
      configured: Boolean(process.env.FAST2SMS_API_KEY),
    };
  }
  if (provider === 'twilio') {
    return {
      provider,
      configured: Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
          process.env.TWILIO_AUTH_TOKEN &&
          process.env.TWILIO_FROM_NUMBER
      ),
    };
  }
  if (provider === 'webhook') {
    return {
      provider,
      configured: Boolean(process.env.SMS_WEBHOOK_URL),
    };
  }
  return { provider: provider || 'unconfigured', configured: false };
}

export async function sendOtpSms(
  tenDigitMobile: string,
  otpCode: string,
  portal: 'student' | 'parent'
): Promise<{ sent: boolean; provider: string; error?: string }> {
  const status = getSmsProviderStatus();
  if (!status.configured) {
    return {
      sent: false,
      provider: status.provider,
      error:
        'SMS OTP gateway is not configured yet. Please contact Second School Classes administration to configure the SMS provider.',
    };
  }

  const label = portal === 'parent' ? 'Parent' : 'Student';
  const message = `Your Second School Classes ${label} Login OTP is ${otpCode}. Valid for 5 minutes. Do not share it with anyone.`;

  try {
    if (status.provider === 'msg91') {
      const res = await fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          authkey: process.env.MSG91_AUTH_KEY!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: process.env.MSG91_TEMPLATE_ID,
          mobile: `91${tenDigitMobile}`,
          otp: otpCode,
          otp_expiry: 5,
        }),
      });
      if (!res.ok) {
        return { sent: false, provider: 'msg91', error: 'SMS delivery failed via MSG91.' };
      }
      return { sent: true, provider: 'msg91' };
    }

    if (status.provider === 'fast2sms') {
      const route = process.env.FAST2SMS_ROUTE || 'otp';
      const body: Record<string, string> =
        route === 'dlt' && process.env.FAST2SMS_SENDER_ID && process.env.FAST2SMS_TEMPLATE_ID
          ? {
              route: 'dlt',
              sender_id: process.env.FAST2SMS_SENDER_ID,
              message: process.env.FAST2SMS_TEMPLATE_ID,
              variables_values: otpCode,
              numbers: tenDigitMobile,
            }
          : {
              route: 'otp',
              variables_values: otpCode,
              numbers: tenDigitMobile,
            };

      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: process.env.FAST2SMS_API_KEY!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        return { sent: false, provider: 'fast2sms', error: 'SMS delivery failed via Fast2SMS.' };
      }
      return { sent: true, provider: 'fast2sms' };
    }

    if (status.provider === 'twilio') {
      const sid = process.env.TWILIO_ACCOUNT_SID!;
      const token = process.env.TWILIO_AUTH_TOKEN!;
      const from = process.env.TWILIO_FROM_NUMBER!;
      const params = new URLSearchParams({
        To: `+91${tenDigitMobile}`,
        From: from,
        Body: message,
      });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      if (!res.ok) {
        return { sent: false, provider: 'twilio', error: 'SMS delivery failed via Twilio.' };
      }
      return { sent: true, provider: 'twilio' };
    }

    if (status.provider === 'webhook') {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (process.env.SMS_WEBHOOK_AUTH_TOKEN) {
        headers.Authorization = `Bearer ${process.env.SMS_WEBHOOK_AUTH_TOKEN}`;
      }
      const res = await fetch(process.env.SMS_WEBHOOK_URL!, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: `+91${tenDigitMobile}`,
          mobile: tenDigitMobile,
          portal,
          otp: otpCode,
          message,
        }),
      });
      if (!res.ok) {
        return { sent: false, provider: 'webhook', error: 'SMS delivery failed via webhook.' };
      }
      return { sent: true, provider: 'webhook' };
    }

    return { sent: false, provider: status.provider, error: 'Unsupported SMS provider.' };
  } catch {
    return { sent: false, provider: status.provider, error: 'Failed to reach SMS gateway.' };
  }
}
