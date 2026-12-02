// Shared LinkedIn UGC Post publisher used by Vercel serverless function and local dev server

const DEFAULT_LINKEDIN_PROFILE = "https://www.linkedin.com/in/juber-quraishi-362215319";

export function buildLinkedInShareIntentUrl(title, text) {
  const combined = title ? `${title}\n\n${text}` : text;
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
    combined.slice(0, 2900)
  )}`;
}

async function resolvePersonUrn(accessToken) {
  if (process.env.LINKEDIN_PERSON_URN) {
    return process.env.LINKEDIN_PERSON_URN.trim();
  }
  const userRes = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) {
    throw new Error(`Could not resolve LinkedIn profile URN (${userRes.status}).`);
  }
  const info = await userRes.json();
  if (!info.sub) {
    throw new Error("LinkedIn userinfo missing member ID (sub).");
  }
  return `urn:li:person:${info.sub}`;
}

export async function postToLinkedInProfile({ title, text, url }) {
  const accessToken = (process.env.LINKEDIN_ACCESS_TOKEN || "").trim();
  if (!accessToken) {
    return {
      posted: false,
      reason: "LINKEDIN_ACCESS_TOKEN not configured",
      postUrl: url || DEFAULT_LINKEDIN_PROFILE,
      shareIntentUrl: buildLinkedInShareIntentUrl(title, text),
    };
  }

  const authorUrn = await resolvePersonUrn(accessToken);
  const commentary = title ? `${title}\n\n${text}` : text;

  const payload = {
    author: authorUrn,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text: commentary.slice(0, 2950) },
        shareMediaCategory: "NONE",
      },
    },
    visibility: {
      "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
    },
  };

  const postRes = await fetch("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify(payload),
  });

  if (!postRes.ok) {
    const errText = await postRes.text().catch(() => "");
    throw new Error(`LinkedIn post failed (${postRes.status}): ${errText || postRes.statusText}`);
  }

  const restliId = postRes.headers.get("x-restli-id");
  const json = await postRes.json().catch(() => ({}));
  const postUrn = restliId || json.id;
  const postUrl = postUrn
    ? `https://www.linkedin.com/feed/update/${postUrn}`
    : url || DEFAULT_LINKEDIN_PROFILE;

  return {
    posted: true,
    postUrl,
  };
}
