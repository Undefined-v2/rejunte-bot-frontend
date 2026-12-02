export interface SseEvent {
  event: string;
  data: string;
}

function parseSseBlock(block: string): SseEvent | null {
  const lines = block.split("\n");
  let eventName = "message";
  const dataLines: string[] = [];
  let hasField = false;

  for (const line of lines) {
    if (line === "" || line.startsWith(":")) {
      // Comment line (e.g. ": ping" heartbeat) — ignore per SSE spec
      continue;
    }

    const colonIndex = line.indexOf(":");
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
    let value = colonIndex === -1 ? "" : line.slice(colonIndex + 1);
    if (value.startsWith(" ")) {
      value = value.slice(1);
    }

    if (field === "event") {
      eventName = value || "message";
      hasField = true;
    } else if (field === "data") {
      dataLines.push(value);
      hasField = true;
    }
  }

  if (!hasField || dataLines.length === 0) {
    return null;
  }

  return {
    event: eventName,
    data: dataLines.join("\n"),
  };
}

/**
 * Parses a Server-Sent Events ReadableStream<Uint8Array> from fetch().
 * Handles arbitrary chunk boundaries, split multi-byte UTF-8 characters,
 * CRLF (\r\n) line endings, and comment heartbeats (": ping").
 */
export async function* parseSseStream(
  stream: ReadableStream<Uint8Array>
): AsyncGenerator<SseEvent, void, void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (value) {
        // Normalize CRLF and lone CR; handle \r split across chunk boundaries
        const decoded = decoder.decode(value, { stream: !done });
        buffer += decoded;
      }

      if (done) {
        buffer += decoder.decode();
      }

      // Normalize \r\n to \n; hold back a trailing \r if stream isn't done yet
      let normalized = buffer.replace(/\r\n/g, "\n");
      let trailingCarriageReturn = "";
      if (!done && normalized.endsWith("\r")) {
        trailingCarriageReturn = "\r";
        normalized = normalized.slice(0, -1);
      }
      normalized = normalized.replace(/\r/g, "\n");

      let separatorIndex = normalized.indexOf("\n\n");
      while (separatorIndex !== -1) {
        const rawBlock = normalized.slice(0, separatorIndex);
        normalized = normalized.slice(separatorIndex + 2);

        const parsed = parseSseBlock(rawBlock);
        if (parsed) {
          yield parsed;
        }
        separatorIndex = normalized.indexOf("\n\n");
      }

      buffer = normalized + trailingCarriageReturn;

      if (done) {
        if (buffer.trim().length > 0) {
          const parsed = parseSseBlock(buffer);
          if (parsed) {
            yield parsed;
          }
        }
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
