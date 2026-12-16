import { siteConfig } from '../src/config/siteConfig';
import { resolveApplyAction } from '../src/lib/applyRedirect';

export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  FORM_RESPONDER_URL?: string;
  REGISTRATION_STATUS?: 'open' | 'closed' | 'coming_soon';
}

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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/apply' || url.pathname === '/apply/') {
      const resolution = resolveApplyAction(siteConfig, {
        status: env.REGISTRATION_STATUS ?? siteConfig.registrationStatus,
        url: env.FORM_RESPONDER_URL ?? siteConfig.formResponderUrl,
      });

      if (resolution.kind === 'redirect') {
        return new Response(null, {
          status: 302,
          headers: {
            Location: resolution.location,
            'Cache-Control': 'no-store',
          },
        });
      }

      return new Response(renderStatusHtml(resolution.headline, resolution.message), {
        status: resolution.statusCode,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
