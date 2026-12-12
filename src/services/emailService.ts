import dotenv from 'dotenv';
dotenv.config();

export interface EmailPayload {
  to: string;
  subject: string;
  templateId: 'TICKET_CREATED' | 'TICKET_ASSIGNED' | 'STATUS_RESOLVED' | 'INVOICE_GENERATED' | 'CRITICAL_ALERT';
  templateData: Record<string, any>;
  idempotencyKey?: string;
  recipientName?: string;
  organizationId?: string;
}

export interface EmailLogEntry {
  id: string;
  idempotencyKey?: string;
  to: string;
  subject: string;
  templateId: string;
  status: 'sent' | 'failed' | 'unconfigured' | 'duplicate_skipped';
  provider: 'resend' | 'sendgrid' | 'none';
  sentAt: string;
  error?: string;
  messageId?: string;
  recipientName?: string;
}

// In-memory + persistent delivery log
const deliveryLogs: EmailLogEntry[] = [];
const processedIdempotencyKeys = new Set<string>();

/**
 * Generate branded enterprise HTML templates for Dubai property operations
 */
function renderEmailTemplate(templateId: string, data: Record<string, any>): string {
  const brandHeader = `
    <div style="background-color: #101B2D; padding: 24px; text-align: left; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="display: inline-block; background-color: #16A6A0; color: #ffffff; font-weight: 800; font-size: 16px; width: 32px; height: 32px; line-height: 32px; text-align: center; border-radius: 6px;">P</div>
      <span style="color: #ffffff; font-size: 18px; font-weight: 700; margin-left: 10px; letter-spacing: -0.5px;">PropPilot</span>
      <span style="color: #94A3B8; font-size: 12px; margin-left: 8px;">Enterprise Facilities</span>
    </div>
  `;

  const footer = `
    <div style="background-color: #F8FAFC; padding: 20px 24px; font-family: sans-serif; font-size: 11px; color: #64748B; border-top: 1px solid #E2E8F0;">
      <p style="margin: 0 0 4px 0;">This notification was issued by PropPilot Enterprise Facilities Cloud for Apex Facilities LLC, Dubai, UAE.</p>
      <p style="margin: 0;">In accordance with UAE Federal Decree-Law No. 8 of 2017 on Value Added Tax (VAT 5%).</p>
    </div>
  `;

  let content = '';

  switch (templateId) {
    case 'TICKET_CREATED':
      content = `
        <div style="padding: 24px; font-family: sans-serif; color: #1E293B;">
          <h2 style="color: #0F172A; margin-top: 0;">Maintenance Work Order Logged</h2>
          <p>Dear ${data.tenantName || 'Resident'},</p>
          <p>Your service request has been received and prioritized by our property operations team.</p>
          <div style="background-color: #F1F5F9; border-left: 4px solid #16A6A0; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
            <p style="margin: 0 0 6px 0;"><strong>Work Order ID:</strong> ${data.ticketId}</p>
            <p style="margin: 0 0 6px 0;"><strong>Property Asset:</strong> ${data.propertyName} · ${data.unitNumber || 'Common Area'}</p>
            <p style="margin: 0 0 6px 0;"><strong>Category & Priority:</strong> ${data.category} (${data.priority} Priority)</p>
            <p style="margin: 0;"><strong>Target SLA:</strong> Within 4 Hours</p>
          </div>
          <p>Our facility technician will review the diagnostic briefing and schedule an inspection.</p>
        </div>
      `;
      break;

    case 'TICKET_ASSIGNED':
      content = `
        <div style="padding: 24px; font-family: sans-serif; color: #1E293B;">
          <h2 style="color: #0F172A; margin-top: 0;">Duty Job Dispatch Notice</h2>
          <p>Hello ${data.technicianName || 'Duty Technician'},</p>
          <p>You have been assigned to high-priority work order <strong>${data.ticketId}</strong>.</p>
          <div style="background-color: #FEF3C7; border-left: 4px solid #F59E0B; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
            <p style="margin: 0 0 6px 0;"><strong>Location:</strong> ${data.propertyName} - Unit ${data.unitNumber || 'Building Infrastructure'}</p>
            <p style="margin: 0 0 6px 0;"><strong>Issue Summary:</strong> ${data.title}</p>
            <p style="margin: 0;"><strong>Assigned Priority:</strong> <span style="color: #B45309; font-weight: 700;">${data.priority}</span></p>
          </div>
          <p>Please open the PropPilot Technician Workload portal to review site safety protocols and isolate utilities if required.</p>
        </div>
      `;
      break;

    case 'STATUS_RESOLVED':
      content = `
        <div style="padding: 24px; font-family: sans-serif; color: #1E293B;">
          <h2 style="color: #0F172A; margin-top: 0;">Incident Resolved & Verified</h2>
          <p>Dear ${data.tenantName || 'Resident'},</p>
          <p>Work order <strong>${data.ticketId}</strong> has been marked as <strong>Resolved</strong> by our engineering team.</p>
          <div style="background-color: #ECFDF5; border-left: 4px solid #10B981; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
            <p style="margin: 0 0 6px 0;"><strong>Resolution Notes:</strong> ${data.resolutionNotes || 'Field inspection complete and verified operational.'}</p>
            <p style="margin: 0;"><strong>Completion Date:</strong> ${new Date().toLocaleDateString('en-AE')}</p>
          </div>
          <p>If you experience further disruption, reply to this notification or reopen the ticket via your tenant portal.</p>
        </div>
      `;
      break;

    case 'INVOICE_GENERATED':
      content = `
        <div style="padding: 24px; font-family: sans-serif; color: #1E293B;">
          <h2 style="color: #0F172A; margin-top: 0;">Official UAE Tax Invoice Issued</h2>
          <p>Dear ${data.customerName || 'Tenant'},</p>
          <p>A corporate tenancy tax invoice has been generated for your record.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <tr style="border-bottom: 1px solid #E2E8F0;"><td style="padding: 8px 0; color: #64748B;">Invoice Number:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">${data.invoiceNumber}</td></tr>
            <tr style="border-bottom: 1px solid #E2E8F0;"><td style="padding: 8px 0; color: #64748B;">Subtotal Amount:</td><td style="padding: 8px 0; text-align: right;">${data.subtotal} AED</td></tr>
            <tr style="border-bottom: 1px solid #E2E8F0;"><td style="padding: 8px 0; color: #64748B;">UAE FTA VAT (5%):</td><td style="padding: 8px 0; text-align: right;">${data.taxAmount} AED</td></tr>
            <tr style="border-top: 2px solid #0F172A;"><td style="padding: 10px 0; font-weight: 700; font-size: 15px;">Total Payable:</td><td style="padding: 10px 0; font-weight: 700; font-size: 15px; color: #16A6A0; text-align: right;">${data.totalAmount} AED</td></tr>
          </table>
          <p style="font-size: 12px; color: #64748B;">Payment method on file: Direct Debit / Corporate Transfer.</p>
        </div>
      `;
      break;

    case 'CRITICAL_ALERT':
      content = `
        <div style="padding: 24px; font-family: sans-serif; color: #1E293B;">
          <h2 style="color: #DC2626; margin-top: 0;">CRITICAL FACILITY ALERT</h2>
          <p>URGENT: Emergency facility alert triggered at <strong>${data.propertyName}</strong>.</p>
          <div style="background-color: #FEF2F2; border-left: 4px solid #EF4444; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
            <p style="margin: 0 0 6px 0;"><strong>Incident:</strong> ${data.title}</p>
            <p style="margin: 0 0 6px 0;"><strong>Risk Assessment:</strong> ${data.reasoning || 'Severe water leakage or chiller system thermal breakdown'}</p>
            <p style="margin: 0;"><strong>Immediate Action Required:</strong> Dispatch duty supervisor immediately.</p>
          </div>
        </div>
      `;
      break;

    default:
      content = `<div style="padding: 24px;">${data.message || 'Notification from PropPilot'}</div>`;
  }

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${data.subject || 'PropPilot Notification'}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #F1F5F9;">
        <div style="max-width: 600px; margin: 20px auto; background-color: #FFFFFF; border-radius: 8px; overflow: hidden; border: 1px solid #E2E8F0;">
          ${brandHeader}
          ${content}
          ${footer}
        </div>
      </body>
    </html>
  `;
}

export const emailService = {
  /**
   * Check if an active email provider API key is present in environment
   */
  isConfigured(): boolean {
    return !!(process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY);
  },

  getProviderName(): 'resend' | 'sendgrid' | 'none' {
    if (process.env.RESEND_API_KEY) return 'resend';
    if (process.env.SENDGRID_API_KEY) return 'sendgrid';
    return 'none';
  },

  /**
   * Dispatch an email notification with idempotency, templating, and audit tracking
   */
  async sendEmail(payload: EmailPayload): Promise<EmailLogEntry> {
    const { to, subject, templateId, templateData, idempotencyKey, recipientName } = payload;
    const logId = `eml-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // 1. Duplicate Prevention (Idempotency Check)
    if (idempotencyKey && processedIdempotencyKeys.has(idempotencyKey)) {
      const existing = deliveryLogs.find(l => l.idempotencyKey === idempotencyKey);
      const skippedEntry: EmailLogEntry = {
        id: logId,
        idempotencyKey,
        to,
        subject,
        templateId,
        status: 'duplicate_skipped',
        provider: this.getProviderName(),
        sentAt: new Date().toISOString(),
        messageId: existing?.messageId,
        recipientName,
      };
      deliveryLogs.unshift(skippedEntry);
      return skippedEntry;
    }

    const htmlBody = renderEmailTemplate(templateId, { ...templateData, subject });
    const fromAddress = process.env.EMAIL_FROM || 'PropPilot Operations <notifications@proppilot.ae>';

    // 2. Case: Resend API Key Configured
    if (process.env.RESEND_API_KEY) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [to],
            subject,
            html: htmlBody,
          }),
        });

        const resData = await response.json();
        if (!response.ok) {
          throw new Error(resData.message || `Resend API failed with status ${response.status}`);
        }

        if (idempotencyKey) processedIdempotencyKeys.add(idempotencyKey);

        const logEntry: EmailLogEntry = {
          id: logId,
          idempotencyKey,
          to,
          subject,
          templateId,
          status: 'sent',
          provider: 'resend',
          sentAt: new Date().toISOString(),
          messageId: resData.id,
          recipientName,
        };
        deliveryLogs.unshift(logEntry);
        return logEntry;
      } catch (err: any) {
        console.error('[EmailService] Resend delivery error:', err.message);
        const failEntry: EmailLogEntry = {
          id: logId,
          idempotencyKey,
          to,
          subject,
          templateId,
          status: 'failed',
          provider: 'resend',
          sentAt: new Date().toISOString(),
          error: err.message,
          recipientName,
        };
        deliveryLogs.unshift(failEntry);
        return failEntry;
      }
    }

    // 3. Case: SendGrid API Key Configured
    if (process.env.SENDGRID_API_KEY) {
      try {
        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: to }] }],
            from: { email: fromAddress.includes('<') ? fromAddress.split('<')[1].replace('>', '') : fromAddress },
            subject,
            content: [{ type: 'text/html', value: htmlBody }],
          }),
        });

        if (!response.ok) {
          const resText = await response.text();
          throw new Error(`SendGrid API failed (${response.status}): ${resText}`);
        }

        if (idempotencyKey) processedIdempotencyKeys.add(idempotencyKey);

        const logEntry: EmailLogEntry = {
          id: logId,
          idempotencyKey,
          to,
          subject,
          templateId,
          status: 'sent',
          provider: 'sendgrid',
          sentAt: new Date().toISOString(),
          messageId: `sg-${Date.now()}`,
          recipientName,
        };
        deliveryLogs.unshift(logEntry);
        return logEntry;
      } catch (err: any) {
        console.error('[EmailService] SendGrid delivery error:', err.message);
        const failEntry: EmailLogEntry = {
          id: logId,
          idempotencyKey,
          to,
          subject,
          templateId,
          status: 'failed',
          provider: 'sendgrid',
          sentAt: new Date().toISOString(),
          error: err.message,
          recipientName,
        };
        deliveryLogs.unshift(failEntry);
        return failEntry;
      }
    }

    // 4. Case: Credentials NOT Configured (Do NOT claim delivery!)
    console.warn(`[EmailService] Unconfigured Provider: Neither RESEND_API_KEY nor SENDGRID_API_KEY is defined in environment. Notification logged as UNCONFIGURED.`);
    
    if (idempotencyKey) processedIdempotencyKeys.add(idempotencyKey);

    const unconfiguredEntry: EmailLogEntry = {
      id: logId,
      idempotencyKey,
      to,
      subject,
      templateId,
      status: 'unconfigured',
      provider: 'none',
      sentAt: new Date().toISOString(),
      error: 'External email provider credentials not configured (requires RESEND_API_KEY or SENDGRID_API_KEY).',
      recipientName,
    };
    deliveryLogs.unshift(unconfiguredEntry);
    return unconfiguredEntry;
  },

  /**
   * Retrieve notification delivery audit logs
   */
  getLogs(): EmailLogEntry[] {
    return [...deliveryLogs];
  },
};
