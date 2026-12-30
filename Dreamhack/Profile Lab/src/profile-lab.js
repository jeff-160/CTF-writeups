"use strict";

const ejs = require("ejs");

/*
 * Profile Lab
 * Shared server excerpts
 *
 * Account creation, preference updates, the preview worker launch,
 * preview responses, and error-handling paths are omitted.
 */

function profileApiKeyFromRequest(req) {
  const authorization = req.get("authorization") || "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  return match ? match[1] : undefined;
}

app.post("/api/profile-api-key", requireLogin, (req, res) => {
  const apiKey = issueProfileApiKey(currentUser(req));
  res.json({ apiKey });
});

app.get("/api/profile-sync", (req, res) => {
  const user = accountForProfileApiKey(profileApiKeyFromRequest(req));
  if (!user) {
    return res.status(401).json({ error: "A valid profile API key is required." });
  }

  res.json({
    username: user.username,
    profile: {
      theme: user.profile.theme,
      language: user.profile.language,
    },
    revision: profileSyncRevision(user),
  });
});

function canPreviewCampaign(user) {
  const revision = profileSyncRevision(user);

  return typeof revision === "string" && user.isAdmin === revision;
}

function renderSignatureForPreview(signature, recipientName) {
  const locals = {
    recipient: {
      name: recipientName,
      email: `${recipientName}@example.test`,
    },
    campaign: { name: "Profile Lab 소식" },
  };

  return ejs.render(signature, locals);
}
