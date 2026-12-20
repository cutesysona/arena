// Optional Google account verification for signup. Never request access to YouTube accounts.
const states = new Map();
setInterval(() => {
  for (const [key, value] of states)
    if (value.until < Date.now()) states.delete(key);
}, 60000).unref();
function record(req) {
  const key = req.headers.cookie?.match(/(?:^|; )apgoogle=([a-f0-9]+)/)?.[1];
  const item = states.get(key);
  return item?.until > Date.now() ? item : null;
}
async function handle(req, res, root, id, check) {
  const url = new URL(req.url, root),
    path = url.pathname;
  const client_id = process.env.GOOGLE_CLIENT_ID,
    client_secret = process.env.GOOGLE_CLIENT_SECRET;
  const redirect_uri = root + "/google-callback",
    old = record(req);
  res.setHeader("Cache-Control", "no-store");
  if (path === "/google-email") {
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ email: old?.email || "" }));
  }
  check(client_id && client_secret, "Set Google credentials in .env");
  const redirect = (to) => {
    res.writeHead(302, { Location: to });
    res.end();
  };
  function store(data) {
    const key = id();
    states.set(key, { ...data, until: Date.now() + 600000 });
    res.setHeader(
      "Set-Cookie",
      "apgoogle=" + key + "; HttpOnly; SameSite=Lax; Max-Age=600; Path=/",
    );
  }
  if (path === "/google") {
    const state = id();
    store({ state });
    return redirect(
      "https://accounts.google.com/o/oauth2/v2/auth?" +
        new URLSearchParams({
          client_id,
          redirect_uri,
          response_type: "code",
          scope: "openid email",
          state,
          prompt: "select_account",
        }),
    );
  }
  const code = url.searchParams.get("code");
  check(
    code && old?.state && url.searchParams.get("state") === old.state,
    "Restart Google verification",
  );
  delete old.state;
  const token = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id,
      client_secret,
      redirect_uri,
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(10000),
  }).then((r) => r.json());
  check(token.access_token, "Check your Google callback URL and credentials");
  const profile = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: "Bearer " + token.access_token },
      signal: AbortSignal.timeout(10000),
    },
  ).then((r) => r.json());
  check(
    profile.email_verified === true && profile.email,
    "Google email not verified",
  );
  store({ email: profile.email.toLowerCase() });
  redirect("/app?verified=1");
}
module.exports = { handle, record };
