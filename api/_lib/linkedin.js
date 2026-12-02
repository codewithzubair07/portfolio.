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

async function resolveImageBytes(source) {
  if (typeof source !== "string" || !source.trim()) return null;
  const trimmed = source.trim();
  const dataMatch = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(trimmed);
  if (dataMatch) {
    return {
      contentType: dataMatch[1],
      buffer: Buffer.from(dataMatch[2], "base64"),
    };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    const res = await fetch(trimmed);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      contentType: res.headers.get("content-type") || "image/jpeg",
      buffer: buf,
    };
  }
  return null;
}

async function uploadImageAsset(accessToken, authorUrn, imageSource) {
  const imgData = await resolveImageBytes(imageSource);
  if (!imgData) return null;

  const regRes = await fetch("https://api.linkedin.com/v2/assets?action=registerUpload", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
        owner: authorUrn,
        serviceRelationships: [
          {
            relationshipType: "OWNER",
            identifier: "urn:li:userGeneratedContent",
          },
        ],
      },
    }),
  });

  if (!regRes.ok) {
    return null;
  }

  const regJson = await regRes.json();
  const uploadMechanism =
    regJson?.value?.uploadMechanism?.["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"];
  const uploadUrl = uploadMechanism?.uploadUrl;
  const assetUrn = regJson?.value?.asset;

  if (!uploadUrl || !assetUrn) return null;

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": imgData.contentType,
    },
    body: imgData.buffer,
  });

  if (!putRes.ok) return null;
  return assetUrn;
}

export async function postToLinkedInProfile({ title, text, url, images = [] }) {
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

  const uploadedAssets = [];
  if (Array.isArray(images)) {
    for (const imgSrc of images.slice(0, 4)) {
      const assetUrn = await uploadImageAsset(accessToken, authorUrn, imgSrc);
      if (assetUrn) uploadedAssets.push(assetUrn);
    }
  }

  const shareContent = {
    shareCommentary: { text: commentary.slice(0, 2950) },
    shareMediaCategory: uploadedAssets.length > 0 ? "IMAGE" : "NONE",
  };

  if (uploadedAssets.length > 0) {
    shareContent.media = uploadedAssets.map((assetUrn) => ({
      status: "READY",
      media: assetUrn,
    }));
  }

  const payload = {
    author: authorUrn,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": shareContent,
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
