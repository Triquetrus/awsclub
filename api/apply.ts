import type { IncomingMessage, ServerResponse } from 'node:http';
import { siteConfig, type RegistrationStatus } from '../src/config/siteConfig';
import { resolveApplyAction } from '../src/lib/applyRedirect';

function renderStatusHtml(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title} — AWS Student Builder Group at RIT</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #161d26; margin: 0; padding: 32px 16px; }
      .card { max-width: 560px; margin: 48px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 32px; }
      h1 { font-size: 24px; margin: 0 0 12px; }
      p { font-size: 16px; line-height: 1.6; color: #475569; margin: 0 0 24px; }
      a { display: inline-block; padding: 12px 20px; border-radius: 6px; background: #ff9900; color: #161d26; font-weight: 700; text-decoration: none; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>${title}</h1>
      <p>${message}</p>
      <a href="/">Back to event page</a>
    </main>
  </body>
</html>`;
}

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const envStatus = process.env.REGISTRATION_STATUS as RegistrationStatus | undefined;
  const envUrl = process.env.FORM_RESPONDER_URL;

  const resolution = resolveApplyAction(siteConfig, {
    status: envStatus || siteConfig.registrationStatus,
    url: envUrl !== undefined ? envUrl : siteConfig.formResponderUrl,
  });

  if (resolution.kind === 'redirect') {
    res.statusCode = 302;
    res.setHeader('Location', resolution.location);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  res.statusCode = resolution.statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(renderStatusHtml(resolution.headline, resolution.message));
}
