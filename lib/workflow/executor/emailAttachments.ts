// Parses the Send email "Attachments" input into nodemailer attachments.
// Accepts either a JSON array of attachment objects, or a single base64
// string (plain, as from Download file's "File data", or a data URL, as from
// Take screenshot's "Screenshot").

export type EmailAttachment = {
  filename?: string;
  path?: string;
  content?: string;
  encoding?: string;
  contentType?: string;
};

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "application/json": "json",
  "application/zip": "zip",
  "text/plain": "txt",
  "text/csv": "csv",
  "text/html": "html",
};

function defaultFilename(contentType?: string): string {
  const ext = (contentType && EXTENSIONS[contentType.toLowerCase()]) || "bin";
  return `attachment.${ext}`;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

export function parseEmailAttachments(
  input: string
): { attachments: EmailAttachment[] } | { error: string } {
  const value = input.trim();
  if (!value) return { attachments: [] };

  // JSON array of attachment objects. Only try JSON when it looks like JSON:
  // a plain base64 string such as "1234" would otherwise parse as a number.
  if (value.startsWith("[") || value.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch (e) {
      return {
        error:
          "Invalid attachments format. Expected a JSON array of attachments or base64 file data",
      };
    }
    if (!Array.isArray(parsed)) {
      return {
        error: "Invalid attachments format. JSON attachments must be an array",
      };
    }
    const attachments: EmailAttachment[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { error: `Attachment ${i + 1} must be an object` };
      }
      const content = optionalString(item.content);
      // "path" is passed through as nodemailer allows it (e.g. data: URIs);
      // the transporter sets disableFileAccess/disableUrlAccess, so a local
      // file path or remote URL here is refused when sending
      const path = optionalString(item.path);
      if (!content && !path) {
        return { error: `Attachment ${i + 1} needs "content" or "path"` };
      }
      const contentType = optionalString(item.contentType);
      attachments.push({
        filename: optionalString(item.filename) || defaultFilename(contentType),
        ...(content !== undefined ? { content } : {}),
        ...(path !== undefined ? { path } : {}),
        ...(optionalString(item.encoding)
          ? { encoding: item.encoding as string }
          : {}),
        ...(contentType ? { contentType } : {}),
      });
    }
    return { attachments };
  }

  // Single base64 attachment, optionally as a data URL
  let contentType: string | undefined;
  let data = value;
  const dataUrl = value.match(/^data:([^;,]*)(?:;[^,]*)?;base64,/i);
  if (dataUrl) {
    contentType = dataUrl[1] || undefined;
    data = value.slice(dataUrl[0].length);
  }
  data = data.replace(/\s+/g, "");
  if (!data || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(data)) {
    return {
      error:
        "Invalid attachments format. Expected base64 file data, a data URL, or a JSON array of attachments",
    };
  }
  return {
    attachments: [
      {
        filename: defaultFilename(contentType),
        content: data,
        encoding: "base64",
        ...(contentType ? { contentType } : {}),
      },
    ],
  };
}
