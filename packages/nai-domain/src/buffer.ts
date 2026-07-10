import { DomainError } from "./errors.js";
import type {
  BufferCommitResult,
  RuntimeBufferedTag,
  PromptChannel,
  RuntimePromptTarget,
  RuntimeTagBuffer,
} from "./types.js";

export function createTagBuffer(channel: PromptChannel, target: RuntimePromptTarget): RuntimeTagBuffer {
  return { channel, capturedTarget: target, items: [] };
}

export function bufferedTag(
  tagId: string,
  _canonicalName: string,
  naiText: string,
  rendered = naiText,
): RuntimeBufferedTag {
  return {
    id: `buffer:${tagId}`,
    tagId,
    naiText,
    rendered,
  };
}

export function addBufferedTag(buffer: RuntimeTagBuffer, item: RuntimeBufferedTag): RuntimeTagBuffer {
  if (buffer.items.some((existing) => existing.tagId === item.tagId)) return buffer;
  return { ...buffer, items: [...buffer.items, item] };
}

export function removeBufferedTag(buffer: RuntimeTagBuffer, itemId: string): RuntimeTagBuffer {
  return { ...buffer, items: buffer.items.filter((item) => item.id !== itemId) };
}

export function reorderBufferedTag(buffer: RuntimeTagBuffer, itemId: string, toIndex: number): RuntimeTagBuffer {
  const fromIndex = buffer.items.findIndex((item) => item.id === itemId);
  if (fromIndex < 0) throw new DomainError("BUFFER_ITEM_NOT_FOUND", "Buffered tag does not exist.");
  const items = [...buffer.items];
  const [item] = items.splice(fromIndex, 1);
  if (!item) throw new DomainError("BUFFER_ITEM_NOT_FOUND", "Buffered tag does not exist.");
  const bounded = Math.min(items.length, Math.max(0, toIndex));
  items.splice(bounded, 0, item);
  return { ...buffer, items };
}

export function clearTagBuffer(buffer: RuntimeTagBuffer): RuntimeTagBuffer {
  return { ...buffer, items: [] };
}

function appendPrompt(prompt: string, renderedItems: string): string {
  if (!renderedItems) return prompt;
  if (!prompt.trim()) return renderedItems;
  const trailingWhitespace = prompt.match(/\s*$/u)?.[0] ?? "";
  const withoutWhitespace = prompt.slice(0, prompt.length - trailingWhitespace.length);
  const core = withoutWhitespace.replace(/,+$/u, "");
  if (/\r|\n/u.test(trailingWhitespace)) {
    return `${core},${trailingWhitespace}${renderedItems}`;
  }
  return `${core}, ${renderedItems}`;
}

function replacePromptRange(
  prompt: string,
  start: number,
  end: number,
  renderedItems: string,
): string {
  const left = prompt.slice(0, start).replace(/[,\s]+$/u, "");
  const right = prompt.slice(end).replace(/^[,\s]+/u, "");
  return [left, renderedItems, right].filter((part) => part.length > 0).join(", ");
}

export function commitTagBuffer(
  prompt: string,
  currentRevision: number,
  buffer: RuntimeTagBuffer,
): BufferCommitResult {
  if (currentRevision !== buffer.capturedTarget.revision) {
    throw new DomainError("STALE_TARGET", "The prompt changed after the tag target was captured.", {
      details: { currentRevision, capturedRevision: buffer.capturedTarget.revision },
    });
  }
  const renderedItems = buffer.items.map((item) => item.rendered).join(", ");
  if (!renderedItems) {
    return {
      prompt,
      revision: currentRevision,
      buffer: clearTagBuffer(buffer),
      undoUnits: 0,
      recentUseTagIds: [],
    };
  }
  const anchor = buffer.capturedTarget.anchor;
  let nextPrompt = prompt;
  if (anchor === "append") {
    nextPrompt = appendPrompt(prompt, renderedItems);
  } else {
    if (anchor.start < 0 || anchor.end < anchor.start || anchor.end > prompt.length) {
      throw new DomainError("INVALID_PROMPT_TARGET", "The prompt replacement range is invalid.");
    }
    nextPrompt = replacePromptRange(prompt, anchor.start, anchor.end, renderedItems);
  }
  return {
    prompt: nextPrompt,
    revision: currentRevision + (nextPrompt === prompt ? 0 : 1),
    buffer: clearTagBuffer(buffer),
    undoUnits: nextPrompt === prompt ? 0 : 1,
    recentUseTagIds: nextPrompt === prompt ? [] : buffer.items.map((item) => item.tagId),
  };
}

export function cancelTagBuffer(buffer: RuntimeTagBuffer): RuntimeTagBuffer {
  return clearTagBuffer(buffer);
}
