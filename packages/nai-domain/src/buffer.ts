import { DomainError } from "./errors.js";
import type {
  BufferCommitResult,
  BufferedTag,
  PromptChannel,
  PromptTarget,
  TagBuffer,
} from "./types.js";

export function createTagBuffer(channel: PromptChannel, target: PromptTarget): TagBuffer {
  return { channel, capturedTarget: target, items: [] };
}

export function bufferedTag(
  tagId: string,
  canonicalName: string,
  naiText: string,
  rendered = naiText,
): BufferedTag {
  return {
    id: `buffer:${tagId}`,
    tagId,
    canonicalName,
    naiText,
    rendered,
  };
}

export function addBufferedTag(buffer: TagBuffer, item: BufferedTag): TagBuffer {
  if (buffer.items.some((existing) => existing.tagId === item.tagId)) return buffer;
  return { ...buffer, items: [...buffer.items, item] };
}

export function removeBufferedTag(buffer: TagBuffer, itemId: string): TagBuffer {
  return { ...buffer, items: buffer.items.filter((item) => item.id !== itemId) };
}

export function reorderBufferedTag(buffer: TagBuffer, itemId: string, toIndex: number): TagBuffer {
  const fromIndex = buffer.items.findIndex((item) => item.id === itemId);
  if (fromIndex < 0) throw new DomainError("BUFFER_ITEM_NOT_FOUND", "Buffered tag does not exist.");
  const items = [...buffer.items];
  const [item] = items.splice(fromIndex, 1);
  if (!item) throw new DomainError("BUFFER_ITEM_NOT_FOUND", "Buffered tag does not exist.");
  const bounded = Math.min(items.length, Math.max(0, toIndex));
  items.splice(bounded, 0, item);
  return { ...buffer, items };
}

export function clearTagBuffer(buffer: TagBuffer): TagBuffer {
  return { ...buffer, items: [] };
}

function appendPrompt(prompt: string, renderedItems: string): string {
  if (!renderedItems) return prompt;
  if (!prompt.trim()) return renderedItems;
  if (/[,\s]$/u.test(prompt)) return `${prompt}${renderedItems}`;
  return `${prompt}, ${renderedItems}`;
}

export function commitTagBuffer(
  prompt: string,
  currentRevision: number,
  buffer: TagBuffer,
): BufferCommitResult {
  if (currentRevision !== buffer.capturedTarget.revision) {
    throw new DomainError("STALE_TARGET", "The prompt changed after the tag target was captured.", {
      details: { currentRevision, capturedRevision: buffer.capturedTarget.revision },
    });
  }
  const renderedItems = buffer.items.map((item) => item.rendered).join(", ");
  const anchor = buffer.capturedTarget.anchor;
  let nextPrompt = prompt;
  if (anchor === "append") {
    nextPrompt = appendPrompt(prompt, renderedItems);
  } else {
    if (anchor.start < 0 || anchor.end < anchor.start || anchor.end > prompt.length) {
      throw new DomainError("INVALID_PROMPT_TARGET", "The prompt replacement range is invalid.");
    }
    nextPrompt = `${prompt.slice(0, anchor.start)}${renderedItems}${prompt.slice(anchor.end)}`;
  }
  return {
    prompt: nextPrompt,
    revision: currentRevision + (nextPrompt === prompt ? 0 : 1),
    buffer: clearTagBuffer(buffer),
    undoUnits: nextPrompt === prompt ? 0 : 1,
    recentUseTagIds: nextPrompt === prompt ? [] : buffer.items.map((item) => item.tagId),
  };
}

export function cancelTagBuffer(buffer: TagBuffer): TagBuffer {
  return clearTagBuffer(buffer);
}
