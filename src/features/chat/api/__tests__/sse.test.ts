import { describe, expect, it } from "vitest";
import { parseSseStream, type SseEvent } from "../sse";

function createStreamFromChunks(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }
      controller.close();
    },
  });
}

async function collectEvents(chunks: Uint8Array[]): Promise<SseEvent[]> {
  const events: SseEvent[] = [];
  for await (const ev of parseSseStream(createStreamFromChunks(chunks))) {
    events.push(ev);
  }
  return events;
}

const enc = new TextEncoder();

describe("parseSseStream", () => {
  it("rearma eventos partidos entre dos pedazos", async () => {
    const events = await collectEvents([
      enc.encode('event:progress\ndata:{"stage":"analy'),
      enc.encode('zing","message":"Mirando tu foto…"}\n\n'),
    ]);

    expect(events).toEqual([
      {
        event: "progress",
        data: '{"stage":"analyzing","message":"Mirando tu foto…"}',
      },
    ]);
  });

  it("parsea varios eventos en un mismo pedazo", async () => {
    const payload =
      'event:progress\ndata:{"stage":"analyzing","message":"Uno"}\n\n' +
      'event:progress\ndata:{"stage":"ingredients","message":"Dos"}\n\n' +
      'event:result\ndata:{"conversationId":"1"}\n\n';

    const events = await collectEvents([enc.encode(payload)]);

    expect(events).toEqual([
      { event: "progress", data: '{"stage":"analyzing","message":"Uno"}' },
      { event: "progress", data: '{"stage":"ingredients","message":"Dos"}' },
      { event: "result", data: '{"conversationId":"1"}' },
    ]);
  });

  it("tolera saltos de línea CRLF (\\r\\n)", async () => {
    const payload =
      'event:progress\r\ndata:{"stage":"recipe","message":"Receta 1"}\r\n\r\n' +
      'event:result\r\ndata:{"ok":true}\r\n\r\n';

    const events = await collectEvents([enc.encode(payload)]);

    expect(events).toEqual([
      { event: "progress", data: '{"stage":"recipe","message":"Receta 1"}' },
      { event: "result", data: '{"ok":true}' },
    ]);
  });

  it("decodifica caracteres UTF-8 con tilde partidos al medio entre chunks", async () => {
    const fullBytes = enc.encode(
      'event:progress\ndata:{"message":"Preparación rápida con limón y ají"}\n\n'
    );
    // Find the multi-byte UTF-8 sequence for 'ó' (0xC3 0xB3) and split right between its two bytes
    const splitIndex = fullBytes.findIndex(
      (b, idx) => b === 0xc3 && fullBytes[idx + 1] === 0xb3
    );
    expect(splitIndex).toBeGreaterThan(0);

    const part1 = fullBytes.slice(0, splitIndex + 1);
    const part2 = fullBytes.slice(splitIndex + 1);

    const events = await collectEvents([part1, part2]);
    expect(events).toEqual([
      {
        event: "progress",
        data: '{"message":"Preparación rápida con limón y ají"}',
      },
    ]);
  });

  it("ignora comentarios : ping solos o mezclados con eventos", async () => {
    const payload =
      ": ping\n\n" +
      ': ping\nevent:progress\ndata:{"stage":"thinking","message":"Pensando…"}\n\n' +
      ": keep-alive\n: another comment\n\n" +
      'event:result\ndata:{"done":true}\n\n';

    const events = await collectEvents([enc.encode(payload)]);

    expect(events).toEqual([
      { event: "progress", data: '{"stage":"thinking","message":"Pensando…"}' },
      { event: "result", data: '{"done":true}' },
    ]);
  });
});
